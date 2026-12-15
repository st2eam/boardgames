import Image from "next/image";
import { motion, useIsPresent, useReducedMotion } from "motion/react";
import { Fragment, type RefObject } from "react";
import type { RankingEntry, RankingLocale, Rankings } from "@/types/rankings";
import { rankingCopy } from "./copy";
import { RankingCardEffects } from "./RankingCardEffects";
import { reviewVideo } from "./video";

interface Props {
  id: string;
  category: keyof Rankings;
  entry: RankingEntry;
  locale: RankingLocale;
  showEffects: boolean;
  imageSrc: string;
  panel: RefObject<HTMLElement | null>;
  closeButton: RefObject<HTMLButtonElement | null>;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onToggle: () => void;
  onClose: () => void;
}

export function RankingsPreview({
  id, category, entry, locale, showEffects, imageSrc, panel, closeButton, onPointerEnter, onPointerLeave, onToggle, onClose,
}: Props) {
  const copy = rankingCopy[locale];
  const isPresent = useIsPresent();
  const reduceMotion = useReducedMotion();
  const tier = entry.tier === "unrated" ? copy.tiers.unrated : entry.tier;
  const metadata = [tier, entry.module && copy.modules[entry.module]].filter(Boolean).join(" · ");
  const video = entry.videoAt === undefined ? null : reviewVideo(category, entry.videoAt);
  const portrait = category === "cards" || category === "intrigues";

  return (
    <motion.aside
      initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.985, y: reduceMotion ? 0 : 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.99, y: reduceMotion ? 0 : 2 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.13 } }}
      id={id}
      ref={panel}
      inert={!isPresent}
      aria-labelledby={`${id}-title`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className="fixed inset-x-3 bottom-3 z-50 max-h-[75dvh] origin-bottom overflow-y-auto overscroll-contain rounded-xl border border-border bg-white text-primary-dark shadow-dialog sm:inset-auto sm:left-[var(--detail-x)] sm:top-[var(--detail-y)] sm:w-[21rem] sm:origin-[var(--detail-origin)]"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-border/70 bg-white px-4 pb-2.5 pt-3.5">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="break-words text-base font-bold leading-snug">{entry[locale].name}</h2>
          <p className="mt-0.5 text-xs font-semibold text-primary">{metadata}</p>
        </div>
        <button
          ref={closeButton}
          type="button"
          aria-label={copy.close}
          className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-md hover:bg-primary-light"
          onClick={onClose}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="size-4">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="px-4 py-3">
        <div id={`${id}-effects`} hidden={!showEffects}>
          {showEffects && (
            <>
              <Image
                src={imageSrc}
                alt={entry[locale].name}
                width={portrait ? 193 : 330}
                height={portrait ? 272 : 231}
                unoptimized
                className={`mx-auto h-auto rounded-md ${portrait ? "w-40" : "w-full"}`}
              />
              <RankingCardEffects entry={entry} locale={locale} />
            </>
          )}
        </div>
        <div
          id={`${id}-text`}
          className={`text-sm leading-relaxed ${showEffects ? "mt-3 border-t border-border/70 pt-3" : ""}`}
        >
          {entry.style && <p className="mb-2"><span className="mr-2 font-bold">{copy.strategy}</span>{copy.styles[entry.style]}</p>}
          <p className="text-stone-700">
            <span className="mr-2 font-bold text-primary-dark">{copy.strength}</span>
            {entry[locale].note.split("**").map((part, index) =>
              index % 2 === 1 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>,
            )}
          </p>
        </div>
      </div>
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-x-3 border-t border-border/70 bg-white px-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={showEffects}
          aria-controls={`${id}-effects`}
          className="-ml-2 min-h-11 rounded-md px-2 text-xs font-bold text-primary hover:bg-primary-light"
        >
          {showEffects ? copy.hideDetails : copy.details}
        </button>
        {video && (
          <a href={video.href} aria-label={`${copy.video} ${video.label}`} className="inline-flex min-h-11 items-center text-xs font-bold tabular-nums text-primary underline underline-offset-2">
            {video.label}
          </a>
        )}
        <a href={entry.source} className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold underline underline-offset-2">
          {copy.source}
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
            <path d="M7 17 17 7M8 7h9v9" />
          </svg>
        </a>
      </div>
    </motion.aside>
  );
}
