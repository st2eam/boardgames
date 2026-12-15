import Image from "next/image";
import { motion, useIsPresent, useReducedMotion } from "motion/react";
import { Fragment, type RefObject } from "react";
import type { RankingEntry, RankingLocale, Rankings } from "@/types/rankings";
import { label } from "./guides";
import { rankingCopy } from "./copy";
import { RankingCardEffects } from "./RankingCardEffects";

export type PreviewMode = "preview" | "pinned" | "details" | "mobile";

interface Props {
  id: string;
  category: keyof Rankings;
  entry: RankingEntry;
  locale: RankingLocale;
  mode: PreviewMode;
  imageSrc: string;
  reverseSrc?: string;
  panel: RefObject<HTMLElement | null>;
  closeButton: RefObject<HTMLButtonElement | null>;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onToggle: () => void;
  onClose: () => void;
}

export function RankingsPreview({
  id, category, entry, locale, mode, imageSrc, reverseSrc, panel, closeButton, onPointerEnter, onPointerLeave, onToggle, onClose,
}: Props) {
  const copy = rankingCopy[locale];
  const isPresent = useIsPresent();
  const reduceMotion = useReducedMotion();
  const tier = entry.tier === "unrated" ? copy.tiers.unrated : entry.tier;
  const zh = locale === "zh";
  const text = entry[locale];
  const editorial = !!entry.boxes;
  const box = entry.boxes?.map((value) => label(value, locale)).join(" / ");
  const metadata = [tier, box, entry.module && copy.modules[entry.module]].filter(Boolean).join(" · ");
  const mobile = mode === "mobile";
  const expanded = mobile || mode === "details";
  const portrait = (editorial && category !== "maps") || category === "cards" || category === "intrigues";
  const [width, height] = category === "maps" ? [2048, 1080]
    : category === "birds" ? [428, 535]
    : category === "bonus" ? [388, 596]
    : editorial ? [450, 626] : portrait ? [193, 272] : [330, 231];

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
      className={`fixed inset-x-3 bottom-3 z-50 origin-bottom overflow-y-auto overscroll-contain rounded-xl border border-border bg-white text-primary-dark shadow-dialog ${mobile
        ? "mx-auto max-h-[90dvh] max-w-md landscape:max-w-2xl"
        : "max-h-[75dvh] sm:inset-auto sm:left-[var(--detail-x)] sm:top-[var(--detail-y)] sm:w-[21rem] sm:origin-[var(--detail-origin)]"}`}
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
          className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-md hover:bg-primary-light"
          onClick={onClose}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="size-4">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div id={`${id}-content`} className={`px-4 py-3 ${mobile ? "landscape:grid landscape:grid-cols-[2fr_3fr] landscape:items-start landscape:gap-x-4" : ""}`}>
        {expanded && reverseSrc ? (
          <div className="mb-3 grid grid-cols-2 gap-2">
            {[imageSrc, reverseSrc].map((src, index) => (
              <Image
                key={src}
                src={src}
                alt={`${text.name} ${index ? "II" : "I"}`}
                width={295}
                height={410}
                unoptimized
                className="h-auto w-full rounded-md"
              />
            ))}
          </div>
        ) : expanded && (
          <Image
            src={imageSrc}
            alt={entry[locale].name}
            width={width}
            height={height}
            unoptimized
            className={`mx-auto h-auto rounded-md object-contain ${mobile
              ? "mb-3 max-h-[40dvh] w-auto landscape:mb-0 landscape:max-h-[60dvh]"
              : editorial && portrait ? "mb-3 max-h-[40dvh] w-auto" : portrait ? "mb-3 w-40" : "mb-3 w-full"}`}
          />
        )}
        <div id={`${id}-text`} className="text-sm leading-relaxed">
          {editorial && (
            <p className="mb-2 font-semibold">
              {entry[zh ? "en" : "zh"].name} · #{entry.id}
              <span className="block font-normal">{text.stats} · {text.ability}</span>
            </p>
          )}
          <p className="text-stone-700">
            <span className="mr-2 font-bold text-primary-dark">{copy.strength}</span>
            {entry[locale].note.split("**").map((part, index) =>
              index % 2 === 1 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>,
            )}
          </p>
          {editorial && (
            <div className="mt-2 space-y-1.5 text-stone-700">
              <p><strong className="mr-2">{zh ? "依据" : "Basis"}</strong>{text.basis}</p>
              <p><strong className="mr-2">{zh ? "版本" : "Edition"}</strong>{text.base}</p>
            </div>
          )}
          {entry.style && <p className="mt-2"><span className="mr-2 font-bold">{copy.strategy}</span>{copy.styles[entry.style]}</p>}
        </div>
        {expanded && entry.details && (
          <div className="col-span-full">
            <RankingCardEffects entry={entry} locale={locale} />
          </div>
        )}
      </div>
      <div className={`flex items-center border-t border-border/70 bg-white px-4 ${mobile ? "justify-end" : "sticky bottom-0 justify-between"}`}>
        {!mobile && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={`${id}-content`}
            className="-ml-2 min-h-11 rounded-md px-2 text-xs font-bold text-primary hover:bg-primary-light"
          >
            {expanded ? copy.hideDetails : copy.details}
          </button>
        )}
        <a href={entry.source} className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold underline underline-offset-2">
          {editorial ? zh ? "参考资料" : "Reference" : copy.source}
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
            <path d="M7 17 17 7M8 7h9v9" />
          </svg>
        </a>
      </div>
    </motion.aside>
  );
}
