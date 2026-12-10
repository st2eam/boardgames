import { rankingCopy } from "@/features/rankings/copy";
import type { RankingLocale } from "@/types/rankings";
import { MarkdownRenderer } from "@/features/rules/MarkdownRenderer";
import { RulesToc } from "@/features/rules/RulesToc";
import { stripRuleDocumentMarkers } from "@/lib/content/ruleMarkers";
import { extractToc } from "@/lib/markdown-toc";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { TutorialTabs, type TutorialGroup } from "./TutorialTabs";

interface Props {
  locale: RankingLocale;
  gameName: string;
  markdown: string;
  coverSrc?: string;
  rankingsHref?: string;
  games: { slug: string; name: string }[];
}

function splitTutorial(markdown: string, marker: "tab" | "level") {
  const pattern = new RegExp(`^<!-- tutorial-${marker}: ([a-z0-9-]+) \\| ([^\\r\\n]+?) -->[ \\t]*\\r?$`, "gm");
  const [intro, ...parts] = markdown.split(pattern);
  const entries = [];
  for (let index = 0; index < parts.length; index += 3) {
    entries.push({ id: parts[index], label: parts[index + 1], markdown: parts[index + 2].trim() });
  }
  return { intro: intro.trim(), entries };
}

function TutorialContent({ markdown, tabbed = false }: {
  markdown: string;
  tabbed?: boolean;
}) {
  return (
    <div className="gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem]">
      <div className="lg:hidden">
        <RulesToc content={markdown} variant="mobile" />
      </div>
      <article className={`min-w-0 max-w-[70ch] rounded-2xl border border-border bg-white px-5 py-6 sm:px-8 sm:py-8 [&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:border-t [&_h2]:border-border [&_h2]:pt-6 [&_h2]:text-2xl [&_h2:first-child]:mt-0 [&_h2:first-child]:border-0 [&_h2:first-child]:pt-0 [&_p]:mb-4 [&_p]:leading-[1.8] ${tabbed ? "[&_h2]:scroll-mt-32 [&_h3]:scroll-mt-32" : ""}`}>
        <MarkdownRenderer content={stripRuleDocumentMarkers(markdown)} tocContent={markdown} />
      </article>
      <div className={`hidden lg:block ${tabbed ? "[&_aside>div]:top-32 [&_aside>div]:max-h-[calc(100vh-9rem)]" : ""}`}>
        <RulesToc content={markdown} variant="desktop" />
      </div>
    </div>
  );
}

export async function TutorialReader({ locale, gameName, markdown, coverSrc, rankingsHref, games }: Props) {
  const t = await getTranslations({ locale, namespace: "game" });
  const [firstLesson] = extractToc(markdown);
  const { entries } = splitTutorial(markdown, "tab");
  const aliases = Object.fromEntries(
    Array.from(markdown.matchAll(/^<!-- tutorial-alias: ([a-z0-9-]+) -> ([a-z0-9-]+) -->\r?$/gm),
      ([, from, to]) => [from, to]),
  );
  const groups: TutorialGroup[] = entries.map((entry) => {
    const { intro, entries: levels } = splitTutorial(entry.markdown, "level");
    return {
      id: entry.id,
      label: entry.label,
      anchors: extractToc(intro).map(({ id }) => id),
      body: levels.length > 0 ? (
        <div className="mb-5 max-w-[70ch] [&_h2]:mt-0 [&_h2]:scroll-mt-36 [&_h2]:text-2xl">
          <MarkdownRenderer content={stripRuleDocumentMarkers(intro)} tocContent={intro} />
        </div>
      ) : <TutorialContent markdown={intro} tabbed />,
      levels: levels.map(({ id, label, markdown }) => {
        const [levelIntro, ...lessonContent] = markdown.split(/(?=^<!-- rule-section: course-lesson-\d+ -->[ \t]*\r?$)/m);
        return {
          id,
          label,
          anchors: extractToc(markdown).map((heading) => heading.id),
          body: lessonContent.length > 0 ? (
            <div className="mb-4 max-w-[70ch] border-t border-border pt-2 [&_h3]:mt-0 [&_h3]:scroll-mt-24 lg:[&_h3]:scroll-mt-36">
              <MarkdownRenderer content={stripRuleDocumentMarkers(levelIntro)} tocContent={levelIntro} />
            </div>
          ) : <TutorialContent markdown={markdown} tabbed />,
          lessons: lessonContent.map((content) => {
            const [heading] = extractToc(content);
            return {
              id: heading.id,
              title: heading.text,
              body: (
                <div className="
                  [&>h4]:mt-0 [&>h4]:mb-4 [&>h4]:scroll-mt-36 [&>h4]:text-3xl/tight [&>h4]:font-bold [&>h4]:text-balance [&>h4]:text-primary-dark
                  sm:[&>h4]:text-4xl/tight lg:[&>h4]:scroll-mt-40
                  [&>h5]:mt-8 [&>h5]:mb-2 [&>h5]:text-xl/snug [&>h5]:font-bold [&>h5]:text-balance [&>h5]:text-primary-dark
                  sm:[&>h5]:mt-10 sm:[&>h5]:text-2xl/snug [&>h5_strong]:[font-weight:inherit] [&>h5_strong]:text-inherit
                  [&_p]:mb-4 [&_p]:leading-[1.8]
                ">
                  <MarkdownRenderer content={stripRuleDocumentMarkers(content)} tocContent={content} />
                </div>
              ),
            };
          }),
        };
      }),
    };
  });

  return (
    <div lang={locale} className="mx-auto w-full max-w-5xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <nav aria-label={t("tutorialGameRules")} className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-0.5">
        {games.map((game) => (
          <Link
            key={game.slug}
            href={`/${locale}/games/${game.slug}/`}
            className="inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-primary underline decoration-primary/35 underline-offset-4 hover:decoration-current"
          >
            {game.name}
          </Link>
        ))}
      </nav>

      <header className="relative mb-7 overflow-hidden rounded-2xl bg-primary-dark px-5 py-7 text-white sm:mb-10 sm:px-9 sm:py-9">
        <div className="relative z-10 max-w-xl">
          <h1 className="text-pretty text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            {t("advancedTutorial")}
            <span className="mt-1 block text-lg font-medium tracking-normal text-accent-light sm:mt-2 sm:text-2xl">{gameName}</span>
          </h1>
          <p className="mt-4 max-w-prose text-pretty text-base leading-relaxed text-primary-light sm:pr-14">{t("tutorialDescription")}</p>
          {(rankingsHref || (firstLesson && groups.length === 0)) && <div className="mt-5 flex flex-wrap gap-2.5">
            {firstLesson && groups.length === 0 && (
              <a href={`#${firstLesson.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-light px-4 text-sm font-bold text-primary-dark hover:bg-white">
                {t("tutorialStart")}
                <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14m-5-5 5 5 5-5" />
                </svg>
              </a>
            )}
            {rankingsHref && (
              <Link href={rankingsHref} className="inline-flex min-h-11 items-center rounded-lg border border-primary-light/55 px-4 text-sm font-semibold text-white hover:bg-white/10">
                {rankingCopy[locale].title}
              </Link>
            )}
          </div>}
        </div>
        {coverSrc && (
          <Image
            src={coverSrc}
            alt=""
            width={216}
            height={216}
            unoptimized
            className="absolute right-9 top-1/2 hidden size-40 -translate-y-1/2 rounded-xl object-cover lg:block xl:size-48"
          />
        )}
      </header>

      {groups.length > 0 ? (
        <TutorialTabs
          locale={locale}
          groups={groups}
          aliases={aliases}
          groupLabel={locale === "zh" ? "进阶教程分组" : "Tutorial sections"}
          levelLabel={locale === "zh" ? "课程级别" : "Course levels"}
        />
      ) : <TutorialContent markdown={markdown} />}
    </div>
  );
}
