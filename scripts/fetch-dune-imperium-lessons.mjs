#!/usr/bin/env node
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { load } from "cheerio";

const courseUrl = "https://theludarium.com/academy/dune-imperium/";
const outputDir = fileURLToPath(new URL("../.tmp/dune-imperium-lessons/", import.meta.url));
const usage = "Usage: node scripts/fetch-dune-imperium-lessons.mjs [--lesson 1-22]";
const levels = [
  ["Recruit", [
    "how-to-play-dune-imperium",
    "how-to-teach-dune-imperium",
    "dune-imperium-board-spaces-and-icons",
  ]],
  ["Envoy", [
    "dune-imperium-beginner-mistakes",
    "dune-imperium-hand-planning",
    "dune-imperium-spice-solari-water",
    "dune-imperium-strategy-openings",
  ]],
  ["Smuggler", [
    "dune-imperium-deck-building",
    "dune-imperium-midgame-strategy",
    "dune-imperium-conflict-strategy",
    "dune-imperium-influence-alliances",
    "dune-imperium-endgame-scoring",
  ]],
  ["Advisor", [
    "dune-imperium-intrigue-cards",
    "dune-imperium-uprising-and-expansions",
    "dune-imperium-uprising-strategy",
    "dune-imperium-probability",
    "two-player-dune-imperium",
  ]],
  ["Warlord", [
    "dune-imperium-four-player-table",
    "dune-imperium-rise-of-ix-epic-mode",
    "dune-imperium-tournament-rules",
  ]],
  ["Sovereign", [
    "dune-imperium-tournaments",
    "dune-imperium-tournament-practice",
  ]],
];
const lessons = levels
  .flatMap(([levelName, slugs], level) => slugs.map((slug) => ({ level, levelName, slug })))
  .map((lesson, index) => ({ ...lesson, number: index + 1, url: `${courseUrl}${lesson.slug}/` }));

class CrawlPausedError extends Error {}

function lessonId(number) {
  return String(number).padStart(2, "0");
}

function isValidRecord(record, lesson) {
  return record?.number === lesson.number
    && record.level === lesson.level
    && record.levelName === lesson.levelName
    && record.slug === lesson.slug
    && record.url === lesson.url
    && [record.title, record.summary, record.bodyHtml].every((value) =>
      typeof value === "string" && value.trim().length > 0)
    && (record.ideaHtml === null || typeof record.ideaHtml === "string")
    && (record.exerciseHtml === null || typeof record.exerciseHtml === "string");
}

async function hasSavedLesson(file, lesson) {
  try {
    return isValidRecord(JSON.parse(await readFile(file, "utf8")), lesson);
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return false;
    throw error;
  }
}

function retryDelay(value, fallback) {
  const header = value?.trim();
  if (!header) return fallback;
  const milliseconds = /^\d+$/.test(header)
    ? Number(header) * 1000
    : Date.parse(header) - Date.now();
  return Number.isFinite(milliseconds) ? Math.max(0, milliseconds) : fallback;
}

async function fetchHtml(url) {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    await delay(400);
    let response;
    try {
      response = await fetch(url, {
        headers: { Accept: "text/html", "User-Agent": "TheGameShelfCourseArchive/1.0" },
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
      if (response.ok) return await response.text();
    } catch (error) {
      if (attempt === maxAttempts) {
        throw new Error(`Request failed after ${maxAttempts} attempts: ${error.message}`, { cause: error });
      }
      await delay(attempt * 1000);
      continue;
    }

    await response.body?.cancel();
    const retryable = [429, 500, 502, 503, 504].includes(response.status);
    const wait = retryDelay(response.headers.get("retry-after"), attempt * 1000);
    if ((retryable && wait > 30_000) || (response.status === 429 && attempt === maxAttempts)) {
      throw new CrawlPausedError(`HTTP ${response.status}: server asked the crawl to back off. Rerun later.`);
    }
    if (!retryable || attempt === maxAttempts) throw new Error(`HTTP ${response.status}`);
    await delay(wait);
  }
}

function parseLesson(html, lesson) {
  const $ = load(html);
  const article = $("article.lesson");
  const numberLabel = article.find(".lesson__badge span").last().text().trim();
  const levelLabel = article.find(".lesson__level").text().trim();
  if (article.length !== 1 || numberLabel !== `Lesson ${lesson.number} of ${lessons.length}`
    || levelLabel !== `Level ${lesson.level} · ${lesson.levelName}`) {
    throw new Error("Lesson number or level did not match the course manifest");
  }

  const body = article.find(".prose-article");
  if (body.length !== 1 || !body.find("h2, h3").length || !body.find("p, li").length) {
    throw new Error("Lesson body is missing or incomplete");
  }

  function extractHtml(section) {
    section.find("script, style, form, nav, .affiliate-notice, .article__signup, .lesson__next").remove();
    for (const [selector, attribute] of [["a[href]", "href"], ["img[src]", "src"]]) {
      section.find(selector).each((_, element) => {
        const link = $(element);
        const value = link.attr(attribute);
        if (!value) return;
        try {
          const absolute = new URL(value, lesson.url);
          if (["https:", "http:"].includes(absolute.protocol)) link.attr(attribute, absolute.href);
        } catch {
          // Keep malformed source references available for editorial review.
        }
      });
    }
    return section.html()?.trim() || null;
  }

  const record = {
    ...lesson,
    title: article.find("h1").text().trim(),
    summary: article.find(".article__lede").text().trim(),
    ideaHtml: extractHtml(article.find(".lesson__idea")),
    bodyHtml: extractHtml(body),
    exerciseHtml: extractHtml(article.find(".lesson__try")),
  };
  if (!body.text().trim() || !isValidRecord(record, lesson)) {
    throw new Error("Lesson title, summary, or body is empty");
  }
  return record;
}

async function saveLesson(file, record) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(record, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function main(args) {
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
    return;
  }

  const number = args.length === 2 && args[0] === "--lesson" && /^\d{1,2}$/.test(args[1])
    ? Number(args[1])
    : undefined;
  const selected = args.length === 0 ? lessons : lessons.filter((lesson) => lesson.number === number);
  if (selected.length === 0) throw new Error(usage);

  await mkdir(outputDir, { recursive: true });
  const fetched = [];
  const skipped = [];
  const failed = [];
  let paused;
  for (const lesson of selected) {
    const id = lessonId(lesson.number);
    const filename = path.join(outputDir, `${id}-${lesson.slug}.json`);
    try {
      if (await hasSavedLesson(filename, lesson)) {
        skipped.push(id);
        continue;
      }

      if (paused) throw paused;
      const record = parseLesson(await fetchHtml(lesson.url), lesson);
      await saveLesson(filename, record);
      fetched.push(id);
      console.log(`Saved ${id} ${lesson.slug}`);
    } catch (error) {
      if (error instanceof CrawlPausedError) paused = error;
      console.error(`Failed ${id} ${lesson.slug}: ${error.message}`);
      failed.push(id);
    }
  }
  console.log(`Fetched: ${fetched.join(", ") || "none"}`);
  console.log(`Skipped: ${skipped.join(", ") || "none"}`);
  console.log(`Failed: ${failed.join(", ") || "none"}`);
  if (failed.length > 0) process.exitCode = 1;
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
