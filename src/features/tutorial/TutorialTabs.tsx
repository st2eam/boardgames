"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import type { RankingLocale } from "@/types/rankings";
import { ShelfSelectionIndicator } from "@/shared/ui/ShelfSelectionIndicator";
import { TutorialLessonReader, type TutorialLesson } from "./TutorialLessonReader";

interface TutorialPanel {
  id: string;
  label: string;
  anchors: string[];
  body: ReactNode;
}

export interface TutorialGroup extends TutorialPanel {
  levels: (TutorialPanel & { lessons: TutorialLesson[] })[];
}

const tabId = (id: string) => `tutorial-tab-${id}`;
const panelId = (id: string) => `tutorial-panel-${id}`;
const tabHash = (id: string) => `tutorial-${id}`;

function subscribeToHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function currentHash() {
  return window.location.hash.slice(1);
}

function matchesHash(panel: TutorialPanel, hash: string | null) {
  return hash !== null && (hash === tabHash(panel.id) || panel.anchors.includes(hash));
}

function revealTab(tab: HTMLElement) {
  const rail = tab.parentElement;
  if (!rail) return;
  const { left, right } = tab.getBoundingClientRect();
  const bounds = rail.getBoundingClientRect();
  if (left < bounds.left) rail.scrollLeft += left - bounds.left;
  else if (right > bounds.right) rail.scrollLeft += right - bounds.right;
}

function TabBar({ entries, label, activeId, onSelect, compact = false }: {
  entries: TutorialPanel[];
  label: string;
  activeId: string;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const indicatorId = useId();

  useEffect(() => {
    const selected = document.getElementById(tabId(activeId));
    if (selected) revealTab(selected);
  }, [activeId]);

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = entries.length - 1;
    const destinations: Partial<Record<string, number>> = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    const next = destinations[event.key];
    if (next === undefined) return;

    event.preventDefault();
    document.getElementById(tabId(entries[next].id))?.focus({ preventScroll: true });
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusedId(null);
      }}
      className={compact
        ? "shelf-segments mt-2 flex overflow-x-auto overscroll-x-contain [scrollbar-width:thin]"
        : "grid auto-cols-fr grid-flow-col border-b border-border sm:flex sm:gap-5"}
    >
      {entries.map((entry, index) => {
        const selected = activeId === entry.id;
        return (
          <button
            key={entry.id}
            id={tabId(entry.id)}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={panelId(entry.id)}
            tabIndex={(focusedId ?? activeId) === entry.id ? 0 : -1}
            onClick={() => onSelect(entry.id)}
            onFocus={(event) => {
              setFocusedId(entry.id);
              if (compact) revealTab(event.currentTarget);
            }}
            onKeyDown={(event) => moveFocus(event, index)}
            className={`min-h-11 cursor-pointer py-2 text-sm font-semibold leading-5 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none ${compact
              ? "shelf-segment min-w-11 shrink-0 whitespace-nowrap px-2 sm:px-4"
              : "border-b-2 border-transparent px-2 text-primary hover:border-border hover:bg-primary-light aria-selected:border-accent-dark aria-selected:text-primary-dark sm:px-4"}`}
          >
            {compact && selected && <ShelfSelectionIndicator id={indicatorId} />}
            {entry.label}
          </button>
        );
      })}
    </div>
  );
}

export function TutorialTabs({ locale, groups, aliases, groupLabel, levelLabel }: {
  locale: RankingLocale;
  groups: TutorialGroup[];
  aliases: Record<string, string>;
  groupLabel: string;
  levelLabel: string;
}) {
  const fragment = useSyncExternalStore<string | null>(subscribeToHash, currentHash, () => null);
  const hash = fragment && Object.hasOwn(aliases, fragment) ? aliases[fragment] : fragment;
  const ready = hash !== null;
  const hasGroupTabs = groups.length > 1;
  const top = useRef<HTMLDivElement>(null);
  const lessonToFocus = useRef<string | null>(null);
  const group = groups.find((item) => matchesHash(item, hash)
    || item.levels.some((level) => matchesHash(level, hash))) ?? groups[0];
  const level = group.levels.find((item) => matchesHash(item, hash)) ?? group.levels[0];
  const lesson = level?.lessons.find((item) => item.id === hash) ?? level?.lessons[0];
  const course = group.levels.flatMap((item) => item.lessons);
  const lessonIndex = lesson ? course.indexOf(lesson) : -1;

  useEffect(() => {
    if (!hash?.startsWith("rule-")) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(hash);
      if (lessonToFocus.current === hash) {
        lessonToFocus.current = null;
        target?.closest("article")?.focus({ preventScroll: true });
      }
      target?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  function followLesson(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.currentTarget.hash.slice(1);
    event.currentTarget.closest("details")?.removeAttribute("open");
    if (hash === target) document.getElementById(target)?.closest("article")?.focus({ preventScroll: true });
    else lessonToFocus.current = target;
  }

  function select(id: string) {
    if (id === group.id || id === level?.id) return;
    const url = `#${tabHash(id)}`;
    window.history.pushState(null, "", url);
    window.dispatchEvent(new Event("hashchange"));
    if (top.current && top.current.getBoundingClientRect().top < 64) {
      top.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  return (
    <>
      <div ref={top} className="scroll-mt-16" />
      {(hasGroupTabs || level) && <div hidden={!ready} className={`top-16 z-20 mb-5 border-b border-border bg-surface print:hidden ${lesson ? "lg:sticky" : "sticky"}`}>
        {hasGroupTabs && <TabBar entries={groups} label={groupLabel} activeId={group.id} onSelect={select} />}
        {level && <TabBar entries={group.levels} label={levelLabel} activeId={level.id} onSelect={select} compact />}
      </div>}
      {groups.map((item) => {
        const showGroup = !ready || item.id === group.id;
        return (
          <section
            key={item.id}
            id={panelId(item.id)}
            role={ready && hasGroupTabs ? "tabpanel" : undefined}
            aria-labelledby={ready && hasGroupTabs ? tabId(item.id) : undefined}
            hidden={!showGroup}
            tabIndex={ready && hasGroupTabs && item.levels.length === 0 ? 0 : undefined}
            className="min-w-0 focus-visible:outline-2 focus-visible:outline-primary"
          >
            {showGroup && item.body}
            {item.levels.map((entry) => {
              const showLevel = !ready || (showGroup && entry.id === level?.id);
              return (
                <section
                  key={entry.id}
                  id={panelId(entry.id)}
                  role={ready ? "tabpanel" : undefined}
                  aria-labelledby={ready ? tabId(entry.id) : undefined}
                  hidden={!showLevel}
                  tabIndex={ready ? 0 : undefined}
                  className="min-w-0 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {showLevel && entry.body}
                  {showLevel && !ready && entry.lessons.map((item) => (
                    <article key={item.id} className="mb-4 max-w-[70ch] rounded-2xl border border-border bg-white p-5">
                      {item.body}
                    </article>
                  ))}
                  {showLevel && ready && lesson && level?.id === entry.id && (
                    <TutorialLessonReader
                      locale={locale}
                      lesson={lesson}
                      levelLessons={entry.lessons}
                      index={lessonIndex}
                      total={course.length}
                      previous={course[lessonIndex - 1]}
                      next={course[lessonIndex + 1]}
                      onFollow={followLesson}
                    />
                  )}
                </section>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
