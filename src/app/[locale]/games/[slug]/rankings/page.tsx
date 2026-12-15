import { guide } from "@/features/rankings/guides";
import { rankingCopy } from "@/features/rankings/copy";
import { RankingsTable } from "@/features/rankings/RankingsTable";
import { routing } from "@/i18n/routing";
import { GameRepository } from "@/lib/content/GameRepository";
import { BASE_PATH, buildPageMetadata, getCoverImageUrl } from "@/lib/seo";
import type { RankingLocale } from "@/types/rankings";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ locale: RankingLocale; slug: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = (await GameRepository.getAllGameSlugs()).filter(GameRepository.hasRankings);
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!GameRepository.hasRankings(slug)) notFound();
  const copy = guide(slug, locale);

  return buildPageMetadata({
    locale,
    title: `${copy.title} · ${copy.edition}`,
    description: copy.description,
    path: `/games/${slug}/rankings/`,
    ogImage: getCoverImageUrl(slug),
  });
}

export default async function RankingsPage({ params }: Props) {
  const { locale, slug } = await params;
  const rankings = GameRepository.getRankings(slug);
  if (!rankings) notFound();
  const copy = guide(slug, locale);

  return (
    <div lang={locale} className="shelf-page max-w-7xl">
      <Link
        href={`/${locale}/games/${slug}/tutorial/`}
        className="shelf-link"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
          <path d="M19 12H5m6-6-6 6 6 6" />
        </svg>
        {copy.tutorial}
      </Link>
      <header className="mb-6 mt-3 border-b border-border pb-5 sm:mb-7 sm:pb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-primary-dark sm:text-5xl">{copy.title}</h1>
        <p className="mt-2 text-sm font-semibold text-primary">{copy.edition}</p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-700">{copy.description}</p>
      </header>
      <RankingsTable slug={slug} rankings={rankings} locale={locale} imageBase={`${BASE_PATH}/images/tier-lists/${slug}`} />
      <footer className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs leading-relaxed text-stone-700">
        {copy.sources.length ? (
          <>
            <p className="w-full max-w-3xl">{copy.method}</p>
            {copy.sources.map(([title, url]) => <a key={url} href={url} className="underline underline-offset-2">{title}</a>)}
          </>
        ) : (
          <>
            {locale === "zh" && <span>{rankingCopy.zh.translatedNames}</span>}
            <span>
              {copy.credit} <a href="https://dunecardshub.com/legal" className="underline underline-offset-2">Dune Cards Hub</a>
            </span>
            <a href="https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_BLOODLINES_Rulebook.pdf" className="underline underline-offset-2">
              {copy.rules}
            </a>
          </>
        )}
      </footer>
    </div>
  );
}
