"use client";

import { cardById } from "../library";
import { CardArt, ChoiceButton, type TableControls } from "./DuneCards";

export function CourseActions({ controls }: { controls: TableControls }) {
  const { language, view } = controls;
  const chinese = language === "zh";
  const { course } = view.navigation!;
  const undo = view.legal.find(choice => choice.type === "undoCourse");
  const confirm = view.legal.find(choice => choice.type === "confirmCourse");
  return (
    <div className="mx-auto flex max-w-5xl flex-1 items-center justify-end gap-2">
      <span className="mr-auto text-xs" role="status">{chinese ? "仅自己可见" : "Private"} · {course.length} / 4</span>
      {undo && <div><ChoiceButton choice={undo} controls={controls} /></div>}
      {confirm && <div><ChoiceButton choice={confirm} controls={controls} primary /></div>}
    </div>
  );
}

export function PlotCourse({ controls }: { controls: TableControls }) {
  const { language, view, submit } = controls;
  const { candidates, course } = view.navigation!;
  const chinese = language === "zh";
  return (
    <section data-testid="navigation-plan" className="mx-auto w-full max-w-5xl p-2 text-table-cream sm:p-5 short-table:p-2">
      <div className="rounded-xl bg-table-rail/95 p-2 shadow-card sm:p-5 short-table:p-2">
        <header className="flex items-center gap-3">
          <CardArt card={cardById("186")} language={language} className="hidden aspect-[3/2] w-32 sm:block short-table:hidden!" />
          <div>
            <h2 className="font-heading text-lg font-bold text-accent-light">
              {chinese ? "亚孔 · 规划航线" : "Y’rkoon · Plot course"}
            </h2>
            <p className="text-sm">
              {chinese ? "按结算顺序选择4张导航牌。每当你在任一阵营的影响力升至2，翻开最左边未使用的导航牌。" :
                "Choose 4 Navigation cards in order. Each time you reach 2 influence with a faction, reveal the leftmost unused card."}
            </p>
          </div>
        </header>
        <ol aria-live="polite" className="my-1.5 grid grid-cols-4 sm:my-3 gap-1 text-center text-xs sm:gap-3 short-table:my-1">
          {[0, 1, 2, 3].map(index => (
            <li key={index} className={`grid min-h-14 content-center rounded-lg border p-1 sm:text-sm short-table:min-h-9 ${course[index]
              ? "border-accent bg-accent-light text-primary-dark" : index === course.length ? "border-accent" : "border-dashed border-table-cream/40"}`}>
              <b>{chinese ? "第" + (index + 1) + "格" : "Slot " + (index + 1)}</b>
              {course[index] && <span>{cardById(course[index]).name[language]}</span>}
            </li>
          ))}
        </ol>
        <div className="grid gap-1.5 sm:grid-cols-5 sm:gap-2">
          {candidates.map(id => {
            const card = cardById(id);
            const move = view.legal.find(action => action.type === "plotCourse" && action.card === id);
            const slot = course.indexOf(id);
            return <button key={id} type="button" data-testid="navigation-candidate" data-action="plotCourse" aria-pressed={slot >= 0}
              disabled={!move || controls.disabled} onClick={() => move && submit(move)}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-accent bg-surface aria-pressed:bg-accent-light aria-pressed:opacity-100! p-2 text-left text-xs leading-snug text-primary-dark enabled:hover:bg-accent-light sm:flex-col sm:items-start sm:text-sm lg:min-h-40 short-table:min-h-11! short-table:text-xs!">
              <b className="w-20 shrink-0 text-primary sm:w-auto">{card.name[language]}</b>
              <span>{card.rules![language]}</span>
              {slot >= 0 && <span className="sr-only sm:not-sr-only sm:mt-auto sm:font-bold sm:text-accent-dark short-table:sr-only!">{chinese ? "第" + (slot + 1) + "格" : "Slot " + (slot + 1)}</span>}
            </button>;
          })}
        </div>
      </div>
    </section>
  );
}

export function NavigationHistory({ controls, id }: { controls: TableControls; id: string }) {
  const { language, view, myId } = controls;
  const played = view.players.find(player => player.id === id)?.navigationPlayed ?? [];
  const remaining = id === myId ? view.navigation?.course ?? [] : [];
  const chinese = language === "zh";
  return (
    <section className="space-y-1">
      <h3 className="font-bold">{chinese ? "已翻开导航牌" : "Revealed Navigation cards"} · {played.length} / 4</h3>
      {[...played, ...remaining].map((card, index) => (
        <button type="button" className="shelf-button w-full" key={card} onClick={() => controls.inspect({ kind: "card", id: card })}>
          {index + 1} · {index < played.length ? (chinese ? "已翻开" : "Revealed") : (chinese ? "仅自己可见" : "Private")} · {cardById(card).name[language]}
        </button>
      ))}
    </section>
  );
}
