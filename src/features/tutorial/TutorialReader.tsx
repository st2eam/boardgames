import { rankingCopy } from "@/features/rankings/copy";
import type { RankingLocale } from "@/types/rankings";
import { MarkdownRenderer } from "@/features/rules/MarkdownRenderer";
import { RulesToc } from "@/features/rules/RulesToc";
import { stripRuleDocumentMarkers } from "@/lib/content/ruleMarkers";
import { extractToc } from "@/lib/markdown-toc";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

interface Props {
  locale: RankingLocale;
  gameName: string;
  markdown: string;
  coverSrc?: string;
  rankingsHref?: string;
  games: { slug: string; name: string }[];
}

export async function TutorialReader({ locale, gameName, markdown, coverSrc, rankingsHref, games }: Props) {
  const t = await getTranslations({ locale, namespace: "game" });
  const [firstLesson] = extractToc(markdown);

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
          <div className="mt-5 flex flex-wrap gap-2.5">
            {firstLesson && (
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
          </div>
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

      <div className="gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="lg:hidden">
          <RulesToc content={markdown} variant="mobile" />
        </div>
        <article className="min-w-0 max-w-[70ch] rounded-2xl border border-border bg-white px-5 py-6 sm:px-8 sm:py-8 [&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:border-t [&_h2]:border-border [&_h2]:pt-6 [&_h2]:text-2xl [&_h2:first-child]:mt-0 [&_h2:first-child]:border-0 [&_h2:first-child]:pt-0 [&_p]:mb-4 [&_p]:leading-[1.8]">
          <MarkdownRenderer content={stripRuleDocumentMarkers(markdown)} tocContent={markdown} />
        </article>
        <div className="hidden lg:block">
          <RulesToc content={markdown} variant="desktop" />
        </div>
      </div>
    </div>
  );
}
