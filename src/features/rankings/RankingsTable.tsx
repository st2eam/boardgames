"use client";

import { AnimatePresence } from "motion/react";
import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { RankingEntry, RankingLocale, Rankings, RankingTier } from "@/types/rankings";
import { rankingCopy } from "./copy";
import { RankingsPreview } from "./RankingsPreview";

const tiers: RankingTier[] = ["S", "A", "B", "C"];
const tierColors = {
  S: "bg-accent-light text-primary-dark",
  A: "bg-[#eee0cc] text-primary-dark",
  B: "bg-primary-light text-primary",
  C: "bg-stone-100 text-stone-700",
};

interface Detail {
  entry: RankingEntry;
  anchor: HTMLButtonElement;
  pinned: boolean;
  keyboard?: boolean;
  showEffects?: boolean;
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function selectedList(): keyof Rankings {
  return window.location.hash === "#leaders" ? "leaders" : "cards";
}

export function RankingsTable({ rankings, locale, imageBase }: {
  rankings: Rankings;
  locale: RankingLocale;
  imageBase: string;
}) {
  const copy = rankingCopy[locale];
  const category = useSyncExternalStore(subscribeToHash, selectedList, (): keyof Rankings => "cards");
  const detailId = useId();
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const skipFocus = useRef(false);
  const mousePosition = useRef<{ x: number; y: number }>(undefined);
  const hoverDismissedAt = useRef<typeof mousePosition.current>(undefined);
  const needle = query.trim().toLocaleLowerCase();
  const entries = rankings[category].filter((entry) => {
    return entry.zh.name.toLocaleLowerCase().includes(needle) || entry.en.name.toLocaleLowerCase().includes(needle);
  });
  const portrait = category === "cards";

  function cancelClose() {
    clearTimeout(closeTimer.current);
    clearTimeout(previewTimer.current);
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      setDetail((current) => current?.pinned ? current : null);
    }, 150);
  }

  function preview(entry: RankingEntry, anchor: HTMLButtonElement, delay = 0) {
    cancelClose();
    const show = () => setDetail((current) => current?.pinned ? current : { entry, anchor, pinned: false });
    if (delay) {
      previewTimer.current = setTimeout(show, delay);
    } else {
      show();
    }
  }

  useEffect(() => {
    function resetPreview() {
      clearTimeout(closeTimer.current);
      clearTimeout(previewTimer.current);
      setDetail(null);
    }

    window.addEventListener("hashchange", resetPreview);
    return () => {
      clearTimeout(closeTimer.current);
      clearTimeout(previewTimer.current);
      window.removeEventListener("hashchange", resetPreview);
    };
  }, []);

  useLayoutEffect(() => {
    if (!detail || !panel.current) return;
    const popover = panel.current;
    const anchor = detail.anchor;

    function position() {
      const box = (anchor.closest("li") ?? anchor).getBoundingClientRect();
      const margin = 12;
      const { offsetWidth: width, offsetHeight: height } = popover;
      const opensRight = box.right + width + margin <= window.innerWidth;
      const left = opensRight ? box.right : Math.max(margin, box.left - width);
      popover.style.setProperty("--detail-origin", opensRight ? "top left" : "top right");
      popover.style.setProperty("--detail-x", `${left}px`);
      popover.style.setProperty("--detail-y", `${Math.max(margin, Math.min(box.top, window.innerHeight - height - margin))}px`);
    }

    function dismiss(restoreFocus: boolean) {
      cancelClose();
      if (restoreFocus) {
        skipFocus.current = true;
        anchor.focus({ preventScroll: true });
        skipFocus.current = false;
      }
      setDetail(null);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      hoverDismissedAt.current = mousePosition.current;
      dismiss(popover.contains(document.activeElement));
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "mouse") mousePosition.current = { x: event.clientX, y: event.clientY };
    }

    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !anchor.contains(event.target) && !popover.contains(event.target)) {
        dismiss(false);
      }
    }

    function onScroll() {
      if (!detail?.pinned) {
        dismiss(false);
        return;
      }
      position();
    }

    function onFocusOut(event: FocusEvent) {
      if (event.relatedTarget instanceof Node && (popover.contains(event.relatedTarget) || anchor.contains(event.relatedTarget))) return;
      dismiss(false);
    }

    position();
    if (detail.keyboard) closeButton.current?.focus({ preventScroll: true });
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    popover.addEventListener("focusout", onFocusOut);
    const observer = new ResizeObserver(position);
    observer.observe(popover);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointermove", onPointerMove);
      popover.removeEventListener("focusout", onFocusOut);
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", onScroll);
    };
  }, [detail]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={copy.title} className="flex gap-1 rounded-lg border border-border bg-white p-1 text-sm">
          {(["cards", "leaders"] as const).map((kind) => (
            <a
              key={kind}
              href={`#${kind}`}
              aria-current={kind === category ? "true" : undefined}
              className={`inline-flex min-h-9 items-center gap-2 rounded-md px-3 font-semibold ${kind === category ? "bg-primary-dark text-white" : "text-primary hover:bg-primary-light"}`}
              onClick={() => { cancelClose(); setDetail(null); setQuery(""); }}
            >
              {copy[kind]} <span className="font-normal tabular-nums opacity-85">{rankings[kind].length}</span>
            </a>
          ))}
        </nav>
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">{copy.search}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary">
            <circle cx="10.8" cy="10.8" r="6.3" />
            <path d="m15.4 15.4 4.1 4.1" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => { setQuery(event.target.value); cancelClose(); setDetail(null); }}
            placeholder={copy.search}
            className="min-h-11 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-base text-primary-dark placeholder:text-stone-500 sm:text-sm"
          />
        </label>
      </div>
      <p className="mb-3 text-sm text-stone-700">{copy.hint}</p>

      <div className="rounded-xl border border-border bg-white">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">{copy[category]}</caption>
          <thead className="border-b border-border text-xs font-semibold text-stone-700">
            <tr>
              <th scope="col" className="w-15 px-1 py-3 text-center sm:w-26">{copy.tier}</th>
              <th scope="col" className="px-3 py-3 sm:px-5">{copy[category]}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tiers.map((tier) => {
              const row = entries.filter((entry) => entry.tier === tier);
              if (!row.length) return null;
              return (
                <tr key={tier}>
                  <th scope="row" className={`border-r border-border px-1 pb-6 pt-4 text-center align-top sm:pt-5 ${tierColors[tier]}`}>
                    <span className="block text-3xl font-semibold leading-none sm:text-4xl">{tier}</span>
                    <span className="mt-1.5 block text-[0.6875rem] font-medium sm:text-xs">{copy.tiers[tier]}</span>
                  </th>
                  <td className="px-2 py-3 sm:px-5 sm:py-4">
                    <ul className={`grid min-w-0 gap-x-2.5 gap-y-4 sm:gap-x-3.5 ${portrait ? "grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-9" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"}`}>
                      {row.map((entry) => {
                        const name = entry[locale].name.split("（")[0];
                        const active = detail?.entry.id === entry.id;
                        const showEffects = active && detail?.showEffects === true;
                        return (
                          <li key={entry.id} className="min-w-0">
                            <button
                              type="button"
                              className="group flex w-full flex-col gap-1.5 rounded-md text-left text-primary-dark focus-visible:outline-offset-4"
                              aria-expanded={active && !showEffects}
                              aria-controls={active ? detailId : undefined}
                              aria-describedby={active && !showEffects ? `${detailId}-text` : undefined}
                              onPointerEnter={(event) => {
                                if (event.pointerType !== "mouse") return;
                                const dismissedAt = hoverDismissedAt.current;
                                if (dismissedAt?.x === event.clientX && dismissedAt.y === event.clientY) return;
                                hoverDismissedAt.current = undefined;
                                mousePosition.current = { x: event.clientX, y: event.clientY };
                                preview(entry, event.currentTarget, 90);
                              }}
                              onPointerLeave={(event) => {
                                if (event.pointerType === "mouse" && !event.currentTarget.matches(":focus-visible")) scheduleClose();
                              }}
                              onFocus={(event) => {
                                if (!skipFocus.current && event.currentTarget.matches(":focus-visible")) preview(entry, event.currentTarget);
                              }}
                              onBlur={(event) => {
                                if (!panel.current?.contains(event.relatedTarget)) scheduleClose();
                              }}
                              onClick={(event) => {
                                cancelClose();
                                const anchor = event.currentTarget;
                                const keyboard = event.detail === 0;
                                setDetail((current) => current?.pinned && current.entry.id === entry.id
                                  ? null
                                  : { entry, anchor, pinned: true, keyboard });
                              }}
                            >
                              <span className={`block w-full overflow-hidden rounded-[5px] bg-primary-light ring-offset-2 transition-shadow group-hover:ring-2 group-hover:ring-accent ${portrait ? "aspect-[5/7]" : "aspect-[10/7]"} ${active ? "ring-2 ring-accent" : ""}`}>
                                <Image
                                  src={`${imageBase}/${entry.id}.webp`}
                                  alt=""
                                  width={portrait ? 193 : 330}
                                  height={portrait ? 272 : 231}
                                  unoptimized
                                  className="h-full w-full object-contain"
                                />
                              </span>
                              <span className="block w-full break-words text-xs font-semibold leading-tight">{name}</span>
                            </button>
                            {entry.details && (
                              <button
                                type="button"
                                aria-expanded={showEffects}
                                aria-controls={showEffects ? detailId : undefined}
                                aria-label={`${copy.details} · ${name}`}
                                className="flex min-h-8 items-center gap-0.5 rounded px-0.5 text-[0.6875rem] font-semibold text-primary underline-offset-2 hover:underline aria-expanded:text-accent-dark pointer-coarse:min-h-11"
                                onClick={(event) => {
                                  cancelClose();
                                  const anchor = event.currentTarget;
                                  const keyboard = event.detail === 0;
                                  setDetail((current) => current?.showEffects && current.entry.id === entry.id
                                    ? null
                                    : { entry, anchor, pinned: true, showEffects: true, keyboard });
                                }}
                              >
                                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="size-3 shrink-0">
                                  <path d="M3.5 8h9" />
                                  {!showEffects && <path d="M8 3.5v9" />}
                                </svg>
                                {copy.details}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                </tr>
              );
            })}
            {entries.length === 0 && (
              <tr><td colSpan={2} className="px-5 py-8 text-center text-sm text-stone-700">{copy.empty}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {detail && (
          <RankingsPreview
            id={detailId}
            entry={detail.entry}
            locale={locale}
            showEffects={detail.showEffects === true}
            showFace={detail.pinned && !detail.showEffects}
            imageSrc={`${imageBase}/${detail.entry.id}.webp`}
            panel={panel}
            closeButton={closeButton}
            onPointerEnter={cancelClose}
            onPointerLeave={scheduleClose}
            onToggle={() => {
              cancelClose();
              setDetail({ ...detail, pinned: true, showEffects: !detail.showEffects, keyboard: false });
            }}
            onClose={() => {
              cancelClose();
              hoverDismissedAt.current = mousePosition.current;
              skipFocus.current = true;
              detail.anchor.focus({ preventScroll: true });
              skipFocus.current = false;
              setDetail(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
