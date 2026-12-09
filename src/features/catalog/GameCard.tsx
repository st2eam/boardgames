"use client";

import Link from "next/link";
import type { GameSummary } from "@/types/game";
import { useTranslations, useLocale } from "next-intl";
import { GameCover } from "./GameCover";
import type { CatalogCover } from "@/lib/content/catalogCovers";
import { categoryGradients, difficultyColors } from "@/lib/constants";
import type { SortMode } from "./useCatalogFilters";

interface Props {
  game: GameSummary;
  sortMode: SortMode;
  cover?: CatalogCover;
  priorityCover?: boolean;
}

const difficultyColor: Record<string, string> = difficultyColors;

function useTags(game: GameSummary, t: ReturnType<typeof useTranslations<"game">>) {
  const playNow = t("playNow");
  const descriptive = game.tags.filter((tag) => tag !== playNow);
  const functional: string[] = [];
  if (game.hasPlay) functional.push(playNow);
  if (game.hasScore) functional.push(t("scoreTracker"));
  if (game.hasTrainer) {
    const label = game.trainerType === "blackjack-basic-strategy"
      ? t("strategyTrainer")
      : game.trainerType === "texas-holdem-preflop"
        ? t("preflopTrainer")
        : game.trainerType === "go-tsumego"
          ? t("tsumegoTrainer")
          : t("tenpaiTrainer");
    functional.push(label);
  }
  if (game.hasCalculator) functional.push(t("scoreCalculator"));
  return { descriptive, functional };
}

export function GameCard({ game, sortMode, cover, priorityCover }: Props) {
  const locale = useLocale();
  const t = useTranslations("game");
  const categoryNames = useTranslations("home.categoryNames");
  const tc = useTranslations("common");

  const gradient =
    categoryGradients[game.category] ?? "from-stone-400 to-stone-500";
  const name = game.name[locale as "en" | "zh"] ?? game.name.en;
  const { descriptive, functional } = useTags(game, t);

  const difficultyKey =
    `difficulty${game.difficulty.charAt(0).toUpperCase() + game.difficulty.slice(1)}` as const;

  const showRank = sortMode === "bggRank" && game.bggRank != null;
  const rankBadge = showRank ? (
    <span className="absolute top-3 right-3 z-10 rounded-full bg-accent-light px-2 py-0.5 text-[10px] font-bold text-primary-dark transition-opacity duration-300">
      #{game.bggRank}
    </span>
  ) : null;

  // ── card games: Tall portrait card ──
  if (game.category === "card") {
    return (
      <Link
        href={`/${locale}/games/${game.slug}/`}
        className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-300 motion-safe:hover:-translate-y-1 hover:shadow-card-hover hover:border-amber-300/60 active:translate-y-0"
      >
        {/* Cover area */}
        <GameCover cover={cover} priority={priorityCover} sizes="(min-width: 1024px) 240px, (min-width: 640px) 50vw, 100vw" gradient={gradient} className="h-64">
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent p-4 pt-20">
            <h3 className="min-w-0 wrap-anywhere font-heading text-lg font-bold leading-tight text-white">
              {name}
            </h3>
            <p className="mt-1 text-xs text-white">
              {game.players} &middot; {game.duration}
            </p>
          </div>
          <span className="absolute top-3 left-3 rounded-full bg-primary-dark px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
            {categoryNames(game.category)}
          </span>
          {rankBadge}
        </GameCover>

        {/* Footer */}
        <div className="flex items-center gap-2 px-4 py-2.5 min-h-[36px]">
          <div className="min-w-0 flex-1 flex flex-wrap gap-1 wrap-anywhere" title={[...functional, ...descriptive].join(", ")}>
            {functional.map((tag) => (
              <span key={tag} className="rounded-md bg-accent-light px-1.5 py-0.5 text-[10px] font-medium text-accent-dark">
                {tag}
              </span>
            ))}
            {descriptive.map((tag) => (
              <span key={tag} className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500">
                {tag}
              </span>
            ))}
          </div>
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${difficultyColor[game.difficulty]}`}
            aria-label={`${t("difficulty")}: ${tc(difficultyKey)}`}
          />
        </div>
      </Link>
    );
  }

  // ── board games: Wide horizontal card ──
  if (game.category === "board") {
    return (
      <Link
        href={`/${locale}/games/${game.slug}/`}
        className="group relative flex overflow-hidden rounded-2xl border border-border bg-white shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-300 motion-safe:hover:-translate-y-1 hover:shadow-card-hover hover:border-amber-300/60 active:translate-y-0"
      >
        {/* Cover — left side */}
        <GameCover cover={cover} priority={priorityCover} sizes="(min-width: 640px) 224px, 160px" gradient={gradient} className="w-[42%] shrink-0 lg:w-[49%]">
          <span className="absolute bottom-3 left-3 rounded-full bg-primary-dark px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
            {categoryNames(game.category)}
          </span>
          {rankBadge}
        </GameCover>

        {/* Content — right side */}
        <div className="flex flex-1 flex-col justify-center min-w-0 p-3 lg:p-5">
          <div className="flex items-start gap-3">
            <h3 className="min-w-0 wrap-anywhere font-heading text-lg font-semibold leading-snug text-primary-dark sm:text-xl">
              {name}
            </h3>
            <span
              className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${difficultyColor[game.difficulty]}`}
              aria-label={`${t("difficulty")}: ${tc(difficultyKey)}`}
            />
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <svg className="h-4 w-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
              {game.players}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg className="h-4 w-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              {game.duration}
            </span>
          </p>
          <div className="mt-2.5 min-h-[24px] flex flex-wrap gap-1 wrap-anywhere" title={[...functional, ...descriptive].join(", ")}>
            {functional.map((tag) => (
              <span key={tag} className="rounded-lg bg-accent-light px-2 py-0.5 text-[11px] font-medium text-accent-dark">
                {tag}
              </span>
            ))}
            {descriptive.map((tag) => (
              <span key={tag} className="rounded-lg bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </Link>
    );
  }

  // ── other games: standard vertical card ──
  return (
    <Link
      href={`/${locale}/games/${game.slug}/`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-all duration-300 motion-safe:hover:-translate-y-1 hover:shadow-card-hover hover:border-amber-300/60 active:translate-y-0"
    >
      {/* Cover image area */}
      <GameCover cover={cover} priority={priorityCover} sizes="(min-width: 1024px) 240px, (min-width: 640px) 50vw, 100vw" gradient={gradient} className="h-28 sm:h-32">
        <span className="absolute bottom-2 left-3 rounded-full bg-primary-dark px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
          {categoryNames(game.category)}
        </span>
        {rankBadge}
      </GameCover>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <h3 className="min-w-0 wrap-anywhere font-heading text-base font-semibold leading-snug text-primary-dark group-hover:text-primary transition-colors">
            {name}
          </h3>
          <span
            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${difficultyColor[game.difficulty]}`}
            aria-label={`${t("difficulty")}: ${tc(difficultyKey)}`}
          />
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1">
            <svg className="h-3.5 w-3.5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
            </svg>
            {game.players}
          </span>
          <span className="inline-flex items-center gap-1">
            <svg className="h-3.5 w-3.5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
            {game.duration}
          </span>
        </div>
        <div className="mt-auto min-h-[22px] flex flex-wrap gap-1 wrap-anywhere" title={[...functional, ...descriptive].join(", ")}>
          {functional.map((tag) => (
            <span key={tag} className="rounded-md bg-accent-light px-1.5 py-0.5 text-[10px] font-medium text-accent-dark">
              {tag}
            </span>
          ))}
          {descriptive.map((tag) => (
            <span key={tag} className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
