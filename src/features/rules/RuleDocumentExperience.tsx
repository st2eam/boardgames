"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ShelfSelectionIndicator } from "@/shared/ui/ShelfSelectionIndicator";
import type { RuleDocument, RuleSection, RuleSidebar } from "@/types/game";
import { stripRuleDocumentMarkers } from "@/lib/content/ruleMarkers";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { RuleImageSizes } from "./RuleIllustration";

type Lang = "en" | "zh";

const labels = {
  en: {
    guide: "Interactive guide",
    full: "Full rules",
    guideHint: "Learn step by step or jump to any topic.",
    fullHint: "Read the complete rules continuously.",
    back: "Back",
    startOver: "Start over",
    previous: "Previous",
    next: "Next",
    showDetails: "Show details",
    hideDetails: "Hide details",
    chooseNext: "Choose next",
    invalid: "This rule link no longer points to an available section.",
    returnToGuide: "Return to interactive guide",
  },
  zh: {
    guide: "交互指南",
    full: "完整规则",
    guideHint: "按步骤学习，也可以直接跳到任意主题。",
    fullHint: "按标题连续阅读完整规则。",
    back: "返回上一步",
    startOver: "重新开始",
    previous: "上一项",
    next: "下一项",
    showDetails: "查看详细规则",
    hideDetails: "收起详细规则",
    chooseNext: "选择下一步",
    invalid: "这个规则链接已经不再指向可用的规则条目。",
    returnToGuide: "返回交互指南",
  },
} as const;

function canonicalHashId(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.slice(1);
  if (hash.startsWith("rule-")) return hash.slice(5);
  if (hash.startsWith("guide-")) {
    const parts = hash.slice(6).split("--");
    return parts[parts.length - 1] || null;
  }
  return null;
}

const controlFocus = "outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary";
const currentControl = "bg-primary-dark font-semibold text-white";
const idleControl = "text-primary-dark hover:bg-primary-light";

function revealInRail(rail: HTMLElement, item: HTMLElement) {
  const railBounds = rail.getBoundingClientRect();
  const itemBounds = item.getBoundingClientRect();
  if (itemBounds.left < railBounds.left) rail.scrollLeft += itemBounds.left - railBounds.left;
  if (itemBounds.right > railBounds.right) rail.scrollLeft += itemBounds.right - railBounds.right;
}

function setRuleHash(id: string) {
  window.history.replaceState(null, "", `#rule-${id}`);
}

function inlineLabel(markdown: string): string {
  return markdown.replace(/[*_`]/g, "").trim();
}

function withoutH1(markdown: string): string {
  return markdown.replace(/^\s*#\s+.+(?:\r?\n|$)/, "").trim();
}

function RuleHeading({ section }: { section: RuleSection }) {
  const Tag = section.level === 2 ? "h2" : section.level === 3 ? "h3" : "h4";
  const className = section.level === 2
    ? "mb-3 mt-8 scroll-mt-24 font-heading text-2xl font-bold tracking-tight text-primary-dark first:mt-0"
    : section.level === 3
      ? "mb-2 mt-5 scroll-mt-24 font-heading text-xl font-bold text-primary-dark"
      : "mb-2 mt-4 scroll-mt-24 font-heading text-lg font-semibold text-stone-800";
  return <Tag id={`rule-${section.id}`} className={className}>{section.heading}</Tag>;
}

function RuleMarkdown({ content, lang }: { content: string; lang: Lang }) {
  const details = useMemo(() => {
    const match = /([\s\S]*?)\s*<!--\s*rule-details\s*-->\s*([\s\S]*)/i.exec(content);
    return match ? { summary: match[1].trim(), detail: match[2].trim() } : null;
  }, [content]);
  const [open, setOpen] = useState(false);
  if (!content.trim()) return null;
  if (!details) return <MarkdownRenderer content={content} />;
  const t = labels[lang];
  return (
    <div>
      <MarkdownRenderer content={details.summary} />
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`mb-3 min-h-11 rounded-lg border border-primary bg-white px-3 py-2 text-sm font-semibold ${controlFocus} ${idleControl}`}
      >
        {open ? t.hideDetails : t.showDetails}
      </button>
      {open ? <MarkdownRenderer content={details.detail} /> : null}
    </div>
  );
}

function SidebarView({ sidebar, sectionId, sectionLabel, lang }: { sidebar: RuleSidebar; sectionId: string; sectionLabel: string; lang: Lang }) {
  const t = labels[lang];
  const ids = useMemo(() => sidebar.items.map((item) => item.id), [sidebar.items]);
  const railRef = useRef<HTMLUListElement>(null);
  const [activeId, setActiveId] = useState(sidebar.defaultId ?? ids[0]);

  useEffect(() => {
    const onHashChange = () => {
      const next = canonicalHashId() ?? window.location.hash.slice(1);
      if (ids.includes(next)) setActiveId(next);
    };
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [ids]);

  const select = (id: string) => {
    setActiveId(id);
    setRuleHash(id);
  };
  const activeIndex = Math.max(0, ids.indexOf(activeId));
  const active = sidebar.items[activeIndex];

  useEffect(() => {
    const rail = railRef.current;
    const selected = document.getElementById(`rule-${active.id}`);
    if (sidebar.ordered && rail && selected) revealInRail(rail, selected);
  }, [active.id, sidebar.ordered]);

  const panelId = `rule-sidebar-${sectionId}`;
  return (
    <div className="mt-5 grid min-w-0 gap-4 lg:grid-cols-[minmax(11rem,14rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <nav aria-label={sectionLabel} className="min-w-0 lg:sticky lg:top-24">
        <ul ref={railRef} className={sidebar.ordered
          ? "flex gap-2 overflow-x-auto px-1 py-2 lg:max-h-[55vh] lg:flex-col lg:overflow-y-auto"
          : "grid gap-1.5 min-[480px]:grid-cols-2 lg:max-h-[55vh] lg:grid-cols-1 lg:overflow-y-auto lg:p-1"}>
          {sidebar.items.map((item, index) => {
            const activeItem = item.id === active.id;
            return (
              <li key={item.id} className={sidebar.ordered ? "w-40 shrink-0 lg:w-auto" : "min-w-0"}>
                <button
                  type="button"
                  id={`rule-${item.id}`}
                  aria-current={activeItem ? (sidebar.ordered ? "step" : "location") : undefined}
                  aria-controls={panelId}
                  onClick={() => select(item.id)}
                  className={`flex min-h-11 w-full items-start gap-2 rounded-lg px-3 py-2.5 text-left text-sm leading-5 ${controlFocus} ${activeItem ? currentControl : idleControl}`}
                >
                  {sidebar.ordered && <span className="shrink-0 tabular-nums" aria-hidden="true">{index + 1}.</span>}
                  <span className="min-w-0 wrap-break-word">{inlineLabel(item.labelMd)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <section id={panelId} aria-labelledby={`${panelId}-heading`} className="min-w-0 rounded-2xl border border-border bg-white p-4 sm:p-6">
        <h3 id={`${panelId}-heading`} className="mb-3 scroll-mt-24 text-lg font-semibold text-primary-dark" aria-live="polite">
          {inlineLabel(active.labelMd)}
        </h3>
        {sidebar.ordered && (
          <p className="mb-3 text-sm tabular-nums text-primary">
            {lang === "zh" ? `第 ${activeIndex + 1} 步，共 ${ids.length} 步` : `Step ${activeIndex + 1} of ${ids.length}`}
          </p>
        )}
        <RuleMarkdown key={active.id} content={active.contentMd} lang={lang} />
        {sidebar.ordered && (
          <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-border pt-3">
            <button type="button" disabled={activeIndex === 0} onClick={() => select(ids[activeIndex - 1])} className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${controlFocus} ${idleControl} disabled:opacity-45`}>{t.previous}</button>
            <button type="button" disabled={activeIndex === ids.length - 1} onClick={() => select(ids[activeIndex + 1])} className={`min-h-11 rounded-lg px-3 text-sm ${controlFocus} ${currentControl} disabled:opacity-45`}>{t.next}</button>
          </div>
        )}
      </section>
    </div>
  );
}

function TabsView({ section, lang }: { section: RuleSection; lang: Lang }) {
  const ids = useMemo(() => section.children.map((child) => child.id), [section.children]);
  const railRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState(section.ui?.type === "tabs" ? section.ui.defaultId ?? ids[0] : ids[0]);
  const activeIndex = Math.max(0, ids.indexOf(activeId));
  const active = section.children[activeIndex];

  useEffect(() => {
    const onHashChange = () => {
      const next = canonicalHashId();
      if (next && ids.includes(next)) setActiveId(next);
    };
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [ids]);

  useEffect(() => {
    const rail = railRef.current;
    const selected = document.getElementById(`rule-tab-${active.id}`);
    if (rail && selected) revealInRail(rail, selected);
  }, [active.id]);

  const select = useCallback((id: string, focus = false) => {
    setActiveId(id);
    setRuleHash(id);
    if (focus) document.getElementById(`rule-tab-${id}`)?.focus({ preventScroll: true });
  }, [setActiveId]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const current = ids.indexOf(activeId);
    let next = current;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (current + 1) % ids.length;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (current - 1 + ids.length) % ids.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = ids.length - 1;
    if (next !== current) {
      event.preventDefault();
      select(ids[next], true);
    }
  };

  return (
    <div className="mt-4">
      <div ref={railRef} role="tablist" aria-label={section.heading} className="flex min-w-0 items-stretch gap-2 overflow-x-auto border-b border-border px-2 py-2 print:hidden">
        {section.children.map((child) => (
          <button
            key={child.id}
            id={`rule-tab-${child.id}`}
            type="button"
            role="tab"
            aria-selected={child.id === active.id}
            aria-controls={`rule-panel-${child.id}`}
            tabIndex={child.id === active.id ? 0 : -1}
            onClick={() => select(child.id)}
            onKeyDown={onKeyDown}
            className={`min-h-11 max-w-[min(14rem,75vw)] shrink-0 wrap-break-word rounded-lg px-3 py-2 text-left text-sm leading-5 ${controlFocus} ${child.id === active.id ? currentControl : idleControl}`}
          >
            {child.heading}
          </button>
        ))}
      </div>
      {section.children.map((child) => (
        <div
          key={child.id}
          id={`rule-panel-${child.id}`}
          role="tabpanel"
          aria-labelledby={`rule-tab-${child.id}`}
          hidden={child.id !== active.id}
          tabIndex={0}
          className={`mt-3 min-w-0 rounded-xl bg-white p-4 sm:p-6 ${controlFocus}`}
        >
          {child.id === active.id && <><RuleHeading section={active} /><SectionBody section={active} lang={lang} /></>}
        </div>
      ))}
    </div>
  );
}

function DecisionView({ section, lang }: { section: RuleSection; lang: Lang }) {
  const t = labels[lang];
  const nodes = useMemo(() => new Map(section.children.map((child) => [child.id, child])), [section.children]);
  const startId = section.ui?.type === "decision" ? section.ui.startId : section.children[0]?.id;
  const [currentId, setCurrentId] = useState(startId);
  const [history, setHistory] = useState<string[]>([]);
  const conditionRef = useRef<HTMLDivElement>(null);
  const focusCondition = useRef(false);

  const syncHash = useCallback(() => {
    const initial = canonicalHashId();
    if (initial && nodes.has(initial)) setCurrentId(initial);
  }, [nodes]);

  useEffect(() => {
    window.addEventListener("hashchange", syncHash);
    window.dispatchEvent(new Event("hashchange"));
    return () => window.removeEventListener("hashchange", syncHash);
  }, [syncHash]);

  useEffect(() => {
    if (!focusCondition.current) return;
    focusCondition.current = false;
    conditionRef.current?.focus();
  }, [currentId]);

  const node = nodes.get(currentId);
  if (!node) return null;

  const navigate = (id: string) => {
    focusCondition.current = id !== currentId;
    setHistory((items) => [...items, currentId]);
    setCurrentId(id);
    setRuleHash(id);
  };
  const back = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    focusCondition.current = previous !== currentId;
    setHistory((items) => items.slice(0, -1));
    setCurrentId(previous);
    setRuleHash(previous);
  };
  const restart = () => {
    focusCondition.current = startId !== currentId;
    setHistory([]);
    setCurrentId(startId);
    setRuleHash(startId);
  };

  return (
    <section aria-labelledby={`rule-${node.id}`} className="mt-5 min-w-0 rounded-2xl border border-border bg-white">
      <div ref={conditionRef} tabIndex={-1} className={`scroll-mt-24 rounded-t-2xl px-4 pb-2 pt-3 sm:px-6 ${controlFocus}`}>
        <RuleHeading section={node} />
        <SectionBody section={node} lang={lang} />
      </div>
      {node.choices?.length ? (
        <fieldset className="min-w-0 px-4 pb-5 sm:px-6">
          <legend className="mb-2 text-sm font-semibold text-primary-dark">{t.chooseNext}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {node.choices.map((choice) => (
              <button key={choice.targetId} type="button" onClick={() => navigate(choice.targetId)} className={`min-h-11 min-w-0 wrap-break-word rounded-lg border border-primary bg-primary-light px-3 py-2 text-left text-sm font-semibold ${controlFocus} ${idleControl} hover:bg-white`}>{choice.labelMd}</button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-2 sm:px-6">
        {history.length > 0 && <button type="button" onClick={back} className={`min-h-11 rounded-lg bg-primary-light px-3 text-sm font-semibold ${controlFocus} ${idleControl}`}>{t.back}</button>}
        <button type="button" onClick={restart} className={`min-h-11 rounded-lg px-3 text-sm font-medium ${controlFocus} ${idleControl}`}>{t.startOver}</button>
      </div>
    </section>
  );
}

function SectionBody({ section, lang }: { section: RuleSection; lang: Lang }) {
  return (
    <>
      <RuleMarkdown content={section.contentMd} lang={lang} />
      {section.sidebar ? <SidebarView sidebar={section.sidebar} sectionId={section.id} sectionLabel={section.heading} lang={lang} /> : null}
      {section.ui?.type === "tabs" ? <TabsView section={section} lang={lang} /> : null}
      {section.ui?.type === "decision" ? <DecisionView section={section} lang={lang} /> : null}
      {!section.ui ? section.children.map((child) => <SectionView key={child.id} section={child} lang={lang} />) : null}
    </>
  );
}

function SectionView({ section, lang }: { section: RuleSection; lang: Lang }) {
  return (
    <section id={`rule-section-${section.id}`} className="scroll-mt-24">
      <RuleHeading section={section} />
      <SectionBody section={section} lang={lang} />
    </section>
  );
}

export function RuleDocumentExperience({ locale, rulesMd, document }: { locale: string; rulesMd: string; document: RuleDocument }) {
  const lang = locale === "zh" ? "zh" : "en";
  const t = labels[lang];
  const [mode, setMode] = useState<"guide" | "full">("guide");
  const modeIndicatorId = useId();
  const [invalidHash, setInvalidHash] = useState(false);
  const knownIds = useMemo(() => {
    const ids = new Set<string>();
    const visit = (section: RuleSection) => {
      ids.add(section.id);
      section.sidebar?.items.forEach((item) => ids.add(item.id));
      section.children.forEach(visit);
    };
    document.sections.forEach(visit);
    return ids;
  }, [document]);

  useEffect(() => {
    const inspect = () => {
      const hash = window.location.hash.slice(1);
      if (hash === "rules-full") setMode("full");
      const id = canonicalHashId();
      setInvalidHash(Boolean(id && !knownIds.has(id)));
    };
    inspect();
    window.addEventListener("hashchange", inspect);
    return () => window.removeEventListener("hashchange", inspect);
  }, [knownIds]);

  const changeMode = (next: "guide" | "full") => {
    setMode(next);
    setInvalidHash(false);
    window.history.replaceState(null, "", next === "full" ? "#rules-full" : `#rule-${document.sections[0]?.id ?? "rules"}`);
  };

  return (
    <RuleImageSizes.Provider value={document.imageSizes}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 print:hidden">
        <div className="shelf-segments" role="group" aria-label={lang === "zh" ? "规则阅读模式" : "Rules reading mode"}>
          {(["guide", "full"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={mode === option}
              onClick={() => changeMode(option)}
              className={`shelf-segment text-sm font-semibold ${controlFocus}`}
            >
              {mode === option && <ShelfSelectionIndicator id={modeIndicatorId} />}
              {t[option]}
            </button>
          ))}
        </div>
        <p className="text-sm text-stone-600">{mode === "guide" ? t.guideHint : t.fullHint}</p>
      </div>
      {invalidHash ? <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-primary-dark"><span>{t.invalid}</span><button type="button" onClick={() => changeMode("guide")} className="min-h-11 rounded-lg border border-amber-300 bg-white px-3 py-2 font-semibold hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-accent/40">{t.returnToGuide}</button></div> : null}
      {mode === "full" ? (
        <article id="rules-full" className="shelf-panel p-5 sm:p-8"><MarkdownRenderer content={stripRuleDocumentMarkers(rulesMd)} tocContent={rulesMd} /></article>
      ) : (
        <div className="rules-guide-experience max-w-3xl space-y-10">
          {document.introMd ? <div><MarkdownRenderer content={withoutH1(document.introMd)} /></div> : null}
          {document.sections.map((section) => <SectionView key={section.id} section={section} lang={lang} />)}
        </div>
      )}
      <noscript><article className="mt-10 rounded-xl border border-border bg-white p-6 sm:p-8"><MarkdownRenderer content={stripRuleDocumentMarkers(rulesMd)} tocContent={rulesMd} /></article></noscript>
    </RuleImageSizes.Provider>
  );
}
