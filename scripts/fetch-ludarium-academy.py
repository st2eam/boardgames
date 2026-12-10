#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#   "beautifulsoup4>=4.14,<5",
#   "markdownify>=1.2,<2",
#   "pypdf>=6,<7",
#   "truststore>=0.10,<1",
# ]
# ///
"""Archive the public Ludarium Academy catalogue, lessons and course materials.

With no filters, exports to .tmp/ludarium-academy and caches original responses
there for the next run. Use --course SLUG for a subset or --refresh for a new
snapshot. Course and lesson pages retain links to their original sources.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from email.utils import parsedate_to_datetime
from http.client import HTTPException
from io import BytesIO
import math
import os
from pathlib import Path
import re
import ssl
import sys
from threading import Event, Lock
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, HTTPSHandler, Request, build_opener
from urllib.robotparser import RobotFileParser
from uuid import uuid4

from bs4 import BeautifulSoup
from markdownify import MarkdownConverter
from pypdf import PdfReader
from pypdf.errors import PdfReadError
import truststore


ORIGIN = "https://theludarium.com"
ACADEMY = f"{ORIGIN}/academy/"
USER_AGENT = "GameShelfAcademyArchive/1.0"
COURSE_PATH = re.compile(r"/academy/[a-z0-9-]+/")
IMAGE_SUFFIXES = {".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"}
DOCUMENT_PATH = re.compile(r"/(?:[a-zA-Z0-9_-]+/)+(?:[a-zA-Z0-9_-]+\.[a-zA-Z]+)?$")
DEFAULT_OUTPUT = Path(__file__).resolve().parent.parent / ".tmp" / "ludarium-academy"
CLEANUP = (
    "script, style, nav, button, dialog, [hidden]:not(.level-check__answer), "
    ".article__signup, .lesson__next, .article__next, .article__related, .related, "
    ".article__tags, .article__gift-note, .affiliate-notice, .course-related, "
    ".hub-signup, .guild-final, .tool-after"
)


class CrawlPaused(Exception):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def same_site(url):
    parsed = urlsplit(url)
    return parsed.scheme == "https" and parsed.netloc == "theludarium.com"


def document_url(url, base):
    absolute = urlsplit(urljoin(base, url))
    if same_site(absolute.geturl()) and DOCUMENT_PATH.fullmatch(absolute.path):
        return ORIGIN + absolute.path
    return None


def slug(url):
    return urlsplit(url).path.rstrip("/").rsplit("/", 1)[-1]


def write_atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.{uuid4().hex}.tmp")
    try:
        temporary.write_bytes(data)
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def write_markdown(path, text):
    write_atomic(path, (text.strip() + "\n").encode("utf-8"))


def retry_seconds(value, fallback):
    if value:
        try:
            return max(0, int(value))
        except ValueError:
            try:
                return max(0, parsedate_to_datetime(value).timestamp() - time.time())
            except (ValueError, TypeError, OverflowError):
                pass
    return fallback


class Client:
    def __init__(self, cache, interval, refresh):
        self.cache = cache
        self.interval = interval
        self.refresh = refresh
        self.lock = Lock()
        self.paused = Event()
        self.next_request = 0
        self.tls = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        self.robots = RobotFileParser()
        self.robots.set_url(f"{ORIGIN}/robots.txt")
        try:
            data = self.request(self.robots.url, check_robots=False)
        except HTTPError as error:
            if error.code not in (404, 410):
                raise
            data = b""
        self.robots.parse(data.decode("utf-8").splitlines())
        robots_delay = self.robots.crawl_delay(USER_AGENT)
        robots_rate = self.robots.request_rate(USER_AGENT)
        if robots_delay is not None:
            self.interval = max(self.interval, robots_delay)
        if robots_rate and robots_rate.requests:
            self.interval = max(self.interval, robots_rate.seconds / robots_rate.requests)

    def request(self, url, check_robots=True):
        if not same_site(url) or (check_robots and not self.robots.can_fetch(USER_AGENT, url)):
            raise ValueError(f"URL outside allowed crawl scope: {url}")
        opener = build_opener(NoRedirect(), HTTPSHandler(context=self.tls))
        for attempt in range(1, 4):
            while True:
                with self.lock:
                    wait = self.next_request - time.monotonic()
                    if wait <= 0 and not self.paused.is_set():
                        self.next_request = time.monotonic() + self.interval
                        break
                if self.paused.wait(max(0, wait)):
                    raise CrawlPaused("Crawl paused by the server. Run again later to resume.")
            try:
                request = Request(url, headers={"User-Agent": USER_AGENT})
                with opener.open(request, timeout=25) as response:
                    return response.read()
            except HTTPError as error:
                error.close()
                if error.code not in (429, 500, 502, 503, 504):
                    raise
                wait = retry_seconds(error.headers.get("Retry-After"), 2 ** attempt)
                if wait > 60 or (error.code in (429, 503) and attempt == 3):
                    self.paused.set()
                    raise CrawlPaused(f"HTTP {error.code} for {url}. Run again later to resume.") from error
                with self.lock:
                    self.next_request = max(self.next_request, time.monotonic() + wait)
                if attempt == 3:
                    raise
            except (URLError, TimeoutError, HTTPException) as error:
                if attempt == 3:
                    raise OSError(f"Request failed after three attempts: {url}") from error
                if self.paused.wait(2 ** attempt):
                    raise CrawlPaused("Crawl paused by the server.")

    def fetch(self, url):
        if document_url(url, url) != url:
            raise ValueError(f"Unexpected document URL: {url}")
        relative = urlsplit(url).path.lstrip("/")
        cached = self.cache / (f"{relative}index.html" if url.endswith("/") else relative)
        if not self.refresh:
            try:
                return cached.read_bytes()
            except FileNotFoundError:
                pass
        payload = self.request(url)
        if not payload:
            raise ValueError(f"Empty response: {url}")
        if url.endswith(".pdf") and not payload.startswith(b"%PDF-"):
            raise ValueError(f"Expected a PDF: {url}")
        write_atomic(cached, payload)
        return payload


@dataclass(frozen=True)
class Course:
    url: str
    title: str
    group: str
    subject: str


def page_main(payload):
    main = BeautifulSoup(payload, "html.parser").select_one("main")
    if main is None or main.select_one("h1") is None:
        raise ValueError("Page is missing main content or its title")
    return main


def discover_courses(main):
    courses = {}
    for group in main.select(".academy-group"):
        group_name = group.select_one(".academy-group__title").get_text(" ", strip=True)
        for card in group.select(".academy-course"):
            link = card.select_one("h3 a[href]")
            if link is None:
                continue
            url = document_url(link["href"], ACADEMY)
            if url and COURSE_PATH.fullmatch(urlsplit(url).path):
                subject = card.select_one(".eyebrow").get_text(" ", strip=True).split(" · ")[0]
                courses[url] = Course(url, link.get_text(" ", strip=True), group_name, subject)
    guild = main.select_one(".academy-guild h2 a[href]")
    if guild:
        url = document_url(guild["href"], ACADEMY)
        if url:
            courses[url] = Course(url, guild.get_text(" ", strip=True), "Teacher training", "Teaching games")
    if not courses:
        raise ValueError("No courses found in the Academy catalogue")
    return courses.values()


def discover_lessons(main, course):
    path = urlsplit(course.url).path
    if path == "/academy/game-shelf/":
        rows = main.select(".series__articles > li")
        lesson_path = re.compile(r"/articles/[a-z0-9-]+/")
    else:
        rows = main.select(
            ".course-level__lessons > li, .course-lessons__list > li, .guild-module__lessons > li"
        )
        if not rows:
            rows = main.select(".course-levels ol ol > li, .course-lessons ol ol > li, .guild-modules ol ol > li")
        lesson_path = re.compile(rf"{re.escape(path)}[a-z0-9-]+/")
    lessons = {}
    upcoming = set()
    for number, row in enumerate(rows, 1):
        link = row.select_one("a[href]")
        if link is None:
            upcoming.add(row.get_text(" ", strip=True))
            continue
        url = document_url(link["href"], course.url)
        if not url or not lesson_path.fullmatch(urlsplit(url).path):
            continue
        name = link.get_text(" ", strip=True)
        lessons.setdefault(url, (name, number))
    if not lessons:
        raise ValueError("No published lesson links found on the course page")
    return lessons, upcoming


def discover_materials(main, source, course):
    materials = {}
    for link in main.select("a[href]"):
        url = document_url(link["href"], source)
        if not url or url == source:
            continue
        name = slug(url)
        is_course_file = url.startswith(course.url) and url.endswith(".pdf")
        is_teach_sheet = url.startswith(course.url) and "teach-sheet" in name
        is_guild_tool = course.url == f"{ACADEMY}guild/" and (
            url.startswith(f"{course.url}toolkit/") or url == f"{course.url}capstone/"
        )
        if is_course_file or is_teach_sheet or is_guild_tool:
            materials.setdefault(url, link.get_text(" ", strip=True) or name)
    return materials


def clean(node):
    for element in node.select(f"{CLEANUP}, input, select, textarea"):
        if element.parent is not None:
            element.decompose()
    for form in node.select("form"):
        if form.find_parent(class_="tool-sheet") or form.find_parent(class_="capstone"):
            form.unwrap()
        else:
            form.decompose()
    for diagram in node.select('svg[role="img"]'):
        title = diagram.find("title") or diagram.find("desc")
        label = title.get_text(" ", strip=True) if title else diagram.get("aria-label", "")
        diagram.replace_with(label)


def render(document, source, current, local_paths):
    for tag in document.select("a[href], img[src]"):
        attr = "href" if tag.name == "a" else "src"
        original = tag[attr]
        absolute = urljoin(source, original)
        if urlsplit(absolute).scheme not in ("http", "https", "mailto"):
            del tag[attr]
            continue
        if original.startswith("#") and tag.name == "a":
            continue
        local = local_paths.get(document_url(absolute, source))
        if local is not None:
            fragment = urlsplit(absolute).fragment
            relative = Path(os.path.relpath(local, current.parent)).as_posix()
            tag[attr] = f"{relative}#{fragment}" if fragment else relative
        else:
            tag[attr] = absolute
    converter = MarkdownConverter(heading_style="ATX", bullets="-", keep_inline_images_in=["p", "a"])
    return converter.convert_soup(document).strip()


def page_body(main, is_lesson):
    if not is_lesson:
        return main
    article = main.select_one("article")
    if article is None or article.select_one(".prose-article") is None:
        raise ValueError("Lesson or article body is missing")
    header = article.select_one(".article__header")
    body = article.select_one(".article__body")
    if header is None or body is None:
        raise ValueError("Lesson or article header is missing")
    fragment = BeautifulSoup("", "html.parser")
    fragment.append(header)
    fragment.append(body)
    return fragment


def export_pdf(payload, title, source):
    pages = []
    reader = PdfReader(BytesIO(payload))
    filename = slug(source)
    for number, page in enumerate(reader.pages, 1):
        content = page.extract_text().strip()
        if not content:
            pages.append(
                f"## Page {number}\n\n"
                f"[View this page in the PDF]({filename}#page={number}). No text was extracted."
            )
            continue
        # Keep extracted line breaks without turning the sheet's markers into Markdown lists.
        runs = re.findall(r"`+", content)
        fence = "`" * max(3, max(map(len, runs), default=0) + 1)
        pages.append(f"## Page {number}\n\n{fence}text\n{content}\n{fence}")
    if not pages:
        raise ValueError("PDF has no pages")
    return "\n\n".join(
        [f"# {title}\n\n[Local PDF]({filename}) · [Original PDF]({source})", *pages]
    )


@dataclass
class CourseResult:
    lessons: int
    materials: int
    images: int
    upcoming: int
    errors: list


def archive_images(document, source, course, client, folder, paths, errors):
    for tag in document.select("img[src], a[href]"):
        attr = "href" if tag.name == "a" else "src"
        url = document_url(tag[attr], source)
        if not url or not url.startswith(course.url) or url in paths:
            continue
        relative = url.removeprefix(course.url)
        if Path(relative).suffix.lower() not in IMAGE_SUFFIXES:
            continue
        destination = folder / "images" / relative
        try:
            write_atomic(destination, client.fetch(url))
            paths[url] = destination
        except (OSError, ValueError) as error:
            errors.append((url, str(error)))
            print(f"  Failed {url}  {error}", file=sys.stderr, flush=True)


def archive_course(course, client, output, catalog_only):
    folder = output / slug(course.url)
    overview_path = folder / "index.md"
    main = page_main(client.fetch(course.url))
    lessons, upcoming = discover_lessons(main, course)
    materials = discover_materials(main, course.url, course)
    paths = {course.url: overview_path}
    errors = []
    saved = set()
    saved_materials = {}
    if not catalog_only:
        archive_images(main, course.url, course, client, folder, paths, errors)
        pending = dict(lessons)
        pending.update((url, (name, None)) for url, name in materials.items() if url not in pending)
        while pending:
            url = next(iter(pending))
            title, number = pending.pop(url)
            if url in saved:
                continue
            if number is None:
                relative = url.removeprefix(course.url).rstrip("/")
                destination = folder / "materials" / f"{relative}.md"
            else:
                destination = folder / "lessons" / f"{number:02d}-{slug(url)}.md"
            try:
                payload = client.fetch(url)
                if url.endswith(".pdf"):
                    text = export_pdf(payload, title if title != "PDF" else slug(url), url)
                    write_atomic(destination.with_suffix(""), payload)
                else:
                    document = page_main(payload)
                    for material, name in discover_materials(document, url, course).items():
                        if material not in lessons and material not in saved:
                            pending.setdefault(material, (name, None))
                    document = page_body(document, number is not None)
                    clean(document)
                    archive_images(document, url, course, client, folder, paths, errors)
                    text = render(document, url, destination, paths)
                    if not text:
                        raise ValueError("Converted document is empty")
                    text += f"\n\n[Source]({url})"
                write_markdown(destination, text)
                paths[url] = destination
                saved.add(url)
                if number is None:
                    label = title if title != "PDF" else slug(url)
                    saved_materials[destination.relative_to(folder).as_posix()] = label
            except CrawlPaused:
                raise
            except (OSError, ValueError, RuntimeError, PdfReadError) as error:
                errors.append((url, str(error)))
                print(f"  Failed {url}  {error}", file=sys.stderr, flush=True)
    clean(main)
    text = render(main, course.url, overview_path, paths)
    if saved_materials:
        text += "\n\n## Exported course materials\n\n" + "\n".join(
            f"- [{title}]({path})" for path, title in saved_materials.items()
        )
    text += f"\n\n[Course on The Ludarium]({course.url})"
    if errors:
        text += "\n\n## Export errors\n\n" + "\n".join(f"- {url} ({error})" for url, error in errors)
    write_markdown(overview_path, text)
    return CourseResult(
        len(lessons) if catalog_only else len(saved.intersection(lessons)),
        len(materials) if catalog_only else len(saved.difference(lessons)),
        sum((folder / "images") in file.parents for file in paths.values()),
        len(upcoming),
        errors,
    )


def write_catalog(output, courses, results, catalog_only):
    sections = {}
    for course in courses:
        key = slug(course.url)
        result = results.get(course.url)
        link = f"{key}/index.md" if result else course.url
        description = f" · {course.subject}" if course.subject != course.title else ""
        if result:
            label = "listed" if catalog_only else "exported"
            description += f" · {result.lessons} lessons/articles {label}"
            if result.materials:
                description += f" · {result.materials} materials"
            if result.images:
                description += f" · {result.images} images"
            if result.upcoming:
                description += f" · {result.upcoming} upcoming"
            if result.errors:
                description += f" · {len(result.errors)} export errors"
        sections.setdefault(course.group, []).append(
            f"- [{course.title}]({link}){description} · [Official page]({course.url})"
        )
    parts = ["# The Ludarium Academy", f"[Official catalogue]({ACADEMY})"]
    parts.extend(f"## {group}\n\n" + "\n".join(rows) for group, rows in sections.items())
    write_markdown(output / "index.md", "\n\n".join(parts))


def main():
    parser = argparse.ArgumentParser(
        description=__doc__,
        epilog="Run with uv run scripts/fetch-ludarium-academy.py",
    )
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="archive output directory")
    parser.add_argument("--course", action="append", metavar="SLUG", help="select a course; repeatable")
    parser.add_argument("--catalog-only", action="store_true", help="export course overviews without fetching lessons")
    parser.add_argument("--refresh", action="store_true", help="fetch source files again instead of using cached copies")
    parser.add_argument("--interval", type=float, default=0.4, help="minimum seconds between HTTP request starts")
    args = parser.parse_args()
    if not math.isfinite(args.interval) or args.interval < 0.25:
        parser.error("--interval must be at least 0.25 seconds")
    output = args.output.resolve()
    client = Client(output / ".source-cache", args.interval, args.refresh)
    courses = list(discover_courses(page_main(client.fetch(ACADEMY))))
    if args.course:
        by_slug = {slug(course.url): course for course in courses}
        unknown = sorted(set(args.course) - by_slug.keys())
        if unknown:
            parser.error(f"unknown course slug(s): {', '.join(unknown)}")
        courses = [by_slug[key] for key in dict.fromkeys(args.course)]
    print(f"Found {len(courses)} courses; output is {output}", flush=True)
    results = {}
    write_catalog(output, courses, results, args.catalog_only)
    failed = 0
    with ThreadPoolExecutor(max_workers=3) as executor:
        jobs = {
            executor.submit(archive_course, course, client, output, args.catalog_only): course
            for course in courses
        }
        try:
            for job in as_completed(jobs):
                course = jobs[job]
                try:
                    result = job.result()
                    results[course.url] = result
                    failed += len(result.errors)
                    print(
                        f"  {slug(course.url)}  {result.lessons} lessons/articles, "
                        f"{result.materials} materials, {result.images} images, "
                        f"{result.upcoming} upcoming, {len(result.errors)} errors",
                        flush=True,
                    )
                except (CrawlPaused, OSError, ValueError, RuntimeError) as error:
                    failed += 1
                    print(f"  Failed {course.url}  {error}", file=sys.stderr, flush=True)
                write_catalog(output, courses, results, args.catalog_only)
        except KeyboardInterrupt:
            client.paused.set()
            executor.shutdown(wait=False, cancel_futures=True)
            return 130
    print(
        f"{len(results)}/{len(courses)} course overviews, "
        f"{sum(r.lessons for r in results.values())} lessons/articles, "
        f"{sum(r.materials for r in results.values())} materials, "
        f"{sum(r.images for r in results.values())} images, "
        f"{sum(r.upcoming for r in results.values())} upcoming, {failed} errors.",
        flush=True,
    )
    return int(failed != 0)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (CrawlPaused, OSError, ValueError, RuntimeError) as error:
        sys.exit(str(error))
