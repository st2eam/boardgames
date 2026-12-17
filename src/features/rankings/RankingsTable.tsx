"use client";

import { AnimatePresence } from "motion/react";
import Image from "next/image";
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { RankingEntry, RankingLocale, Rankings, RankingTier } from "@/types/rankings";
import { guide, label } from "./guides";
import { RankingsPreview, type PreviewMode } from "./RankingsPreview";

const tiers: RankingTier[] = ["S", "A", "B", "C", "D", "unrated"];
const tierColors = {
  S: "bg-accent-light text-primary-dark",
  A: "bg-inset text-primary-dark",
  B: "bg-primary-light text-primary",
  C: "bg-surface text-primary",
  D: "bg-stone-100 text-stone-700",
  unrated: "text-muted-foreground",
};

interface Detail {
  entry: RankingEntry;
  anchor: HTMLButtonElement;
  mode: PreviewMode;
  keyboard?: boolean;
}

function subscribeToLocation(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  window.addEventListener("rankingboxchange", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("rankingboxchange", onChange);
  };
}

export function RankingsTable({ rankings, locale, imageBase, slug }: {
  slug: string;
  rankings: Rankings;
  locale: RankingLocale;
  imageBase: string;
}) {
  const copy = guide(slug, locale);
  const categories = Object.keys(rankings);
  const hash = useSyncExternalStore(subscribeToLocation, () => location.hash, () => "");
  const category = categories.find((key) => hash === `#${key}`) ?? categories[0];
  const initialBox = useSyncExternalStore(subscribeToLocation, () => new URLSearchParams(location.search).get("box"), () => null);
  const box = copy.boxes.find((value: string) => value === initialBox) ?? "";
  const [filters, setFilters] = useState<Record<string, string>>({});
  const filterKeys: string[] = (copy.filters as Record<string, string[]>)[category] ?? [];
  const editorial = copy.boxes.length > 0;
  const detailId = useId();
  const searchId = useId();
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
    if (box && !entry.boxes?.includes(box)) return false;
    if (filterKeys.some((key) => filters[key] && !entry.tags?.[key]?.includes(filters[key]))) return false;
    return [entry.zh.name, entry.en.name, entry.alias, entry.id, entry.zh.ability, entry.en.ability]
      .some((field) => field?.toLocaleLowerCase().includes(needle));
  });
  const portrait = (editorial && category !== "maps") || category === "cards" || category === "intrigues";
  const aspect = category === "maps" ? "aspect-[256/135]"
    : category === "birds" ? "aspect-[4/5]"
    : category === "bonus" ? "aspect-[13/20]"
    : portrait ? "aspect-[5/7]" : category === "leaders" ? "aspect-[10/7]" : "aspect-[11/7]";

  function cardImage(id: string, thumbnail = false) {
    const base = thumbnail && editorial ? `${imageBase}/thumb` : imageBase;
    if (category === "actions") return `${base}/${id}-I.webp`;
    if (slug !== "ark-nova" || category === "maps") return `${base}/${id}.webp`;
    // The Marine Worlds projects are only available in English.
    const language = Number(id) >= 133 && Number(id) <= 139 ? "en" : locale;
    return `${base}/${language}/${id}.webp`;
  }

  function cancelClose() {
    clearTimeout(closeTimer.current);
    clearTimeout(previewTimer.current);
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      setDetail((current) => current?.mode === "preview" ? null : current);
    }, 150);
  }

  function preview(entry: RankingEntry, anchor: HTMLButtonElement, delay = 0) {
    cancelClose();
    const show = () => setDetail((current) => current && current.mode !== "preview" ? current : { entry, anchor, mode: "preview" });
    if (delay) {
      previewTimer.current = setTimeout(show, delay);
    } else {
      show();
    }
  }

  // Navigation can publish the new category before hashchange. Reset with
  // the category so that a late event cannot erase the first search input.
  const [previousCategory, setPreviousCategory] = useState(category);
  if (previousCategory !== category) {
    setPreviousCategory(category);
    setDetail(null);
    setQuery("");
    setFilters({});
  }

  useLayoutEffect(() => () => {
    clearTimeout(closeTimer.current);
    clearTimeout(previewTimer.current);
  }, [category]);

  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [detail?.entry.id]);

  useLayoutEffect(() => {
    if (!detail || !panel.current) return;
    const popover = panel.current;
    const anchor = detail.anchor;

    function position() {
      if (detail?.mode === "mobile") return;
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
      if (detail?.mode === "preview") {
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
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={copy.title} className="flex w-full flex-wrap gap-1 rounded-lg border border-border bg-white p-1 text-sm sm:w-auto">
          {categories.map((kind) => (
            <a
              key={kind}
              href={`#${kind}`}
              aria-current={kind === category ? "true" : undefined}
              className={`inline-flex min-h-11 items-center justify-center rounded-md font-semibold sm:min-h-10 sm:flex-auto sm:flex-row sm:gap-1.5 sm:px-3 ${editorial ? "grow basis-[22%] flex-col px-1 sm:basis-auto" : locale === "zh" ? "flex-1 flex-col" : "grow basis-[30%] gap-1 text-[0.8125rem] sm:text-sm"} ${kind === category ? "bg-primary-dark text-white" : "text-primary hover:bg-primary-light"}`}
              onClick={() => { cancelClose(); setDetail(null); setQuery(""); }}
            >
              {copy.category(kind)} <span className="font-normal tabular-nums opacity-85">{rankings[kind].filter((entry) => entry.tier !== "unrated").length}</span>
            </a>
          ))}
        </nav>
        <label htmlFor={searchId} className="relative block w-full lg:w-64">
          <span className="sr-only">{copy.search}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary">
            <circle cx="10.8" cy="10.8" r="6.3" />
            <path d="m15.4 15.4 4.1 4.1" strokeLinecap="round" />
          </svg>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => { setQuery(event.target.value); cancelClose(); setDetail(null); }}
            placeholder={copy.search}
            className="shelf-field w-full pl-9 pr-3 text-base sm:text-sm"
          />
        </label>
      </div>
      {editorial && (
        <div className="mb-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {["box", ...filterKeys].map((key) => {
            const options = key === "box" ? copy.boxes :
              Array.from(new Set(rankings[category].flatMap((entry) => entry.tags?.[key] ?? [])));
            return (
              <select
                key={key}
                style={{ minHeight: "2.75rem" }}
                aria-label={label(key, locale)}
                value={key === "box" ? box : filters[key] ?? ""}
                className="shelf-field min-h-11 min-w-0 px-3 py-2 text-base sm:text-sm"
                onChange={(event) => {
                  const value = event.target.value;
                  cancelClose();
                  setDetail(null);
                  if (key === "box") {
                    const url = new URL(location.href);
                    if (value) url.searchParams.set("box", value);
                    else url.searchParams.delete("box");
                    history.replaceState(null, "", url);
                    window.dispatchEvent(new Event("rankingboxchange"));
                  } else {
                    setFilters({ ...filters, [key]: value });
                  }
                }}
              >
                <option value="">{label(key, locale)}</option>
                {options.map((option) => <option key={option} value={option}>{label(option, locale)}</option>)}
              </select>
            );
          })}
          <span role="status" className="self-center text-sm text-stone-700">{entries.length} {locale === "zh" ? "项" : "entries"}</span>
        </div>
      )}
      <p className="mb-3 text-sm leading-relaxed text-stone-700">{copy.contextFor(category)}</p>

      <div className="shelf-panel shelf-table-scroll">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">{copy.category(category)}</caption>
          <thead className="border-b border-border text-xs font-semibold text-stone-700">
            <tr>
              <th scope="col" className="w-17 px-1 py-3 text-center sm:w-26">{copy.tier}</th>
              <th scope="col" className="px-3 py-3 sm:px-5">
                {copy.category(category)}
                <span className="ml-3 hidden font-normal sm:inline">{copy.hint}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tiers.map((tier) => {
              const row = entries.filter((entry) => entry.tier === tier);
              if (!row.length) return null;
              return (
                <tr key={tier}>
                  <th scope="row" className={`border-r border-border px-1 pb-6 pt-4 text-center align-top sm:pt-5 ${tierColors[tier]}`}>
                    {tier !== "unrated" && <span className="mb-1.5 block text-3xl font-semibold leading-none sm:text-4xl">{tier}</span>}
                    <span className="block text-[0.6875rem] font-medium sm:text-xs">{copy.tiers[tier]}</span>
                    <span className="mt-1 block text-xs tabular-nums">{row.length}</span>
                  </th>
                  <td className="px-2 py-3 sm:px-5 sm:py-4">
                    <ul className={`grid min-w-0 gap-x-2.5 gap-y-4 sm:gap-x-3.5 ${category === "maps" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : editorial ? "grid-cols-2 min-[430px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8" : portrait ? "grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-9" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"}`}>
                      {row.map((entry) => {
                        const name = entry[locale].name.split("（")[0];
                        const active = detail?.entry.id === entry.id;
                        return (
                          <li key={entry.id} className="min-w-0">
                            <button
                              type="button"
                              className="group flex w-full flex-col gap-1.5 rounded-md text-left text-primary-dark focus-visible:outline-offset-4"
                              aria-expanded={active}
                              aria-controls={active ? detailId : undefined}
                              aria-describedby={active ? `${detailId}-text` : undefined}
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
                                const mobile = window.matchMedia("(width < 40rem), (pointer: coarse)").matches;
                                setDetail((current) => current?.entry.id === entry.id && current.mode !== "preview"
                                  ? null
                                  : { entry, anchor, mode: mobile ? "mobile" : "pinned", keyboard });
                              }}
                            >
                              <span className={`relative block w-full overflow-hidden rounded-[5px] bg-primary-light ring-offset-2 transition-shadow group-hover:ring-2 group-hover:ring-accent ${aspect} ${active ? "ring-2 ring-accent" : ""}`}>
                                <Image
                                  src={cardImage(entry.id, true)}
                                  alt=""
                                  fill
                                  unoptimized
                                  className="object-contain"
                                />
                              </span>
                              <span className="block w-full text-balance break-words text-xs font-semibold leading-tight">{name}</span>
                            </button>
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
            category={category}
            entry={detail.entry}
            locale={locale}
            mode={detail.mode}
            imageSrc={cardImage(detail.entry.id)}
            reverseSrc={category === "actions" ? `${imageBase}/${detail.entry.id}-II.webp` : undefined}
            panel={panel}
            closeButton={closeButton}
            onPointerEnter={cancelClose}
            onPointerLeave={scheduleClose}
            onToggle={() => {
              cancelClose();
              setDetail({ ...detail, mode: detail.mode === "details" ? "pinned" : "details", keyboard: false });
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
