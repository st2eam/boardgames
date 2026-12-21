import { TutorialReader } from "@/features/tutorial/TutorialReader";
import { routing } from "@/i18n/routing";
import { guide } from "@/features/rankings/guides";
import { GameRepository } from "@/lib/content/GameRepository";
import { buildPageMetadata, getCoverImageUrl } from "@/lib/seo";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ locale: (typeof routing.locales)[number]; slug: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = await GameRepository.getAllGameSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.filter((slug) => GameRepository.hasTutorial(slug, locale)).map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!GameRepository.hasTutorial(slug, locale)) notFound();

  const [meta, t] = await Promise.all([
    GameRepository.getGameMeta(slug),
    getTranslations({ locale, namespace: "game" }),
  ]);

  return buildPageMetadata({
    locale,
    title: `${meta.name[locale]} · ${t("advancedTutorial")}`,
    description: t("tutorialDescription"),
    path: `/games/${slug}/tutorial/`,
    ogImage: getCoverImageUrl(slug),
    type: "article",
  });
}

export default async function TutorialPage({ params }: Props) {
  const { locale, slug } = await params;
  const markdown = GameRepository.getTutorial(slug, locale);
  if (!markdown) notFound();

  const meta = await GameRepository.getGameMeta(slug);
  const games = meta.family ? await GameRepository.getFamilyGames(meta.family) : [meta];
  const cover = getCoverImageUrl(slug);

  return (
    <TutorialReader
      locale={locale}
      gameName={meta.name[locale]}
      markdown={markdown}
      rankingsTitle={guide(slug, locale).title}
      rankingsHref={GameRepository.hasRankings(slug) ? `/${locale}/games/${slug}/rankings/` : undefined}
      coverSrc={cover ? new URL(cover).pathname : undefined}
      games={games.map((game) => ({ slug: game.slug, name: game.name[locale] }))}
    />
  );
}
