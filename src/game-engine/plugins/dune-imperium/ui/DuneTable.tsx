"use client";

import { useState } from "react";
import {
  MatchResultBar, PlayActionDock, PlayHorizontalRail, PlayLogChatPanel,
  PlayModal, PlayScrollableRegion, PlaySideSheet, PlayTableShell, useMediaQuery, type PluginTableProps,
} from "@/game-engine/ui";
import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";
import { board } from "../board";
import { text, type Text } from "../catalog";
import { cardById } from "../library";
import type { DuneView, Phase } from "../state";
import {
  CardArt, CardDetails, CardRow, ChoiceButton, ChoiceList, LeaderDraft, type Inspection, type TableControls,
} from "./DuneCards";
import { ConflictDetails, LocationDetails, LocationMap, Market, PlayerDetails, Seats, Supplies } from "./DuneBoard";

const phases: Record<Phase, Text> = {
  leaders: text("选择领袖", "Leaders"),
  actions: text("行动", "Actions"),
  combat: text("冲突", "Combat"),
  endgame: text("终局", "Endgame"),
  finished: text("结算", "Results"),
};

function Hand({ controls }: { controls: TableControls }) {
  const { view, language, inspect } = controls;
  const cards = [...view.hand, ...view.intrigues];
  if (!cards.length) return null;
  return (
    <PlayHorizontalRail data-testid="dune-hand" className="items-center lg:flex-nowrap! lg:justify-start! lg:overflow-x-auto!">
      {cards.map((id, index) => {
        const card = cardById(id);
        const playable = view.legal.some(choice => choice.card === id);
        const intrigue = index >= view.hand.length;
        return (
          <button
            type="button"
            key={`${id}-${index}`}
            data-testid={`dune-card-${id}`}
            aria-haspopup="dialog"
            onClick={() => inspect({ kind: "card", id })}
            className={`group relative flex w-16 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-lg border-2 p-0.5 text-xs sm:w-20 short-table:w-32 short-table:flex-row short-table:p-1 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 ${playable ? "border-accent bg-accent-light" : "border-border bg-surface"}`}
          >
            <CardArt card={card} language={language} className="aspect-[5/7] h-[clamp(3.25rem,9dvh,6.25rem)] short-table:h-9" />
            <span className="block w-full truncate font-semibold short-table:w-auto">
              {intrigue && <span className="mr-1 text-primary">{language === "zh" ? "阴谋" : "Intrigue"}</span>}
              {card.name[language]}
            </span>
          </button>
        );
      })}
    </PlayHorizontalRail>
  );
}

function Actions({ controls }: { controls: TableControls }) {
  const { view, language } = controls;
  const chinese = language === "zh";
  const cards = [...new Set(view.legal.flatMap(choice =>
    choice.type === "sendAgent" && choice.card ? [choice.card] : []
  ))];
  const other = view.legal.filter(choice => choice.type !== "sendAgent");
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">{view.prompt[language]}</p>
      <CardRow controls={controls} cards={cards} title={chinese ? "选牌派遣特工" : "Choose an agent card"} />
      <ChoiceList controls={controls} choices={other} inspectCards />
    </div>
  );
}

function InspectPanel({ controls, panel, back, close }: {
  controls: TableControls;
  panel: Inspection;
  back?: () => void;
  close: () => void;
}) {
  const { language, name } = controls;
  const chinese = language === "zh";
  function content() {
    switch (panel.kind) {
      case "player":
        return { title: name(panel.id), body: <PlayerDetails id={panel.id} controls={controls} /> };
      case "location":
        return { title: board[panel.id].name[language], body: <LocationDetails id={panel.id} controls={controls} /> };
      case "card":
        return { title: cardById(panel.id).name[language], body: <CardDetails id={panel.id} controls={controls} /> };
      case "market":
        return { title: chinese ? "公共牌列" : "Market", body: <Market controls={controls} /> };
      case "conflict":
        return { title: chinese ? "本轮冲突" : "Conflict", body: <ConflictDetails controls={controls} /> };
      case "actions":
        return { title: chinese ? "可用行动" : "Available actions", body: <Actions controls={controls} /> };
    }
  }
  const { title, body } = content();
  return (
    <PlayModal label={title} onDismiss={close} testId="dune-inspection">
      <div className="w-[min(38rem,calc(100vw-2rem))] bg-surface text-primary-dark">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-surface px-3 py-1">
          {back && <button type="button" className="shelf-link shrink-0" onClick={back}>{chinese ? "返回" : "Back"}</button>}
          <h2 className="min-w-0 flex-1 wrap-anywhere font-heading text-lg font-bold">{title}</h2>
          <button type="button" className="shelf-link min-w-11 shrink-0 justify-center" onClick={close}>{chinese ? "关闭" : "Close"}</button>
        </header>
        <div className="p-4">{body}</div>
      </div>
    </PlayModal>
  );
}

function FinalStandings({ controls }: { controls: TableControls }) {
  const { view, name, language } = controls;
  return (
    <section className="mx-auto mt-[5dvh] max-w-lg rounded-xl bg-surface p-5">
      <h2 className="mb-3 font-heading text-2xl font-bold">{language === "zh" ? "最终排名" : "Final standings"}</h2>
      <ol className="list-decimal divide-y divide-border pl-5">
        {view.ranking.map(id => (
          <li key={id} className="py-3 first:font-bold">
            <div className="flex items-center justify-between gap-3">
              <span className="wrap-anywhere">{name(id)}</span>
              <span className="shrink-0">{view.players.find(player => player.id === id)?.points} {language === "zh" ? "胜利点" : "VP"}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DuneSession({
  locale, myId, view: projection, disabled, thinkingId, onAction, onRematch, playLog, chat, onChat, nameOf,
}: PluginTableProps) {
  const view = projection as DuneView;
  const chinese = locale === "zh";
  const language = chinese ? "zh" : "en";
  const [logOpen, setLogOpen] = useState(false);
  const shortScreen = useMediaQuery("(orientation: landscape) and (max-height: 500px)");
  const [expandPreference, setExpandPreference] = useState<boolean>();
  const expanded = expandPreference ?? shortScreen;
  const sizeLabel = expanded
    ? (chinese ? "收起棋桌" : "Restore table")
    : (chinese ? "展开棋桌" : "Expand table");
  const [panels, setPanels] = useState<Inspection[]>([]);
  const panel = panels.at(-1);
  const name = (id: string) => nameOf?.(id) ?? view.players.find(player => player.id === id)?.name ?? id;
  const player = view.players.find(entry => entry.id === myId);
  const finished = view.phase === "finished";
  const drafting = view.legal.some(choice => choice.type === "chooseLeader");
  const myTurn = view.currentPlayerId === myId && !finished;
  const close = () => setPanels([]);
  const controls: TableControls = {
    view, language, myId, name, disabled: !!disabled || !myTurn,
    inspect: next => setPanels(current => [...current, next]),
    submit(choice) {
      const index = view.legal.indexOf(choice);
      if (index < 0 || disabled || !myTurn) return;
      close();
      onAction({ playerId: myId, type: choice.type, payload: { index, step: view.step } });
    },
  };
  const status = thinkingId
    ? (chinese ? `${name(thinkingId)} 正在思考` : `${name(thinkingId)} is thinking`)
    : !myTurn && view.currentPlayerId && !finished
      ? (chinese ? `等待 ${name(view.currentPlayerId)}` : `Waiting for ${name(view.currentPlayerId)}`)
      : view.prompt[language];
  const otherChoices = view.legal.filter(choice => choice.type !== "sendAgent" && choice.type !== "chooseLeader");
  const openActions = () => controls.inspect({ kind: "actions" });
  const toolbarButton = "min-h-11 min-w-11 shrink-0 cursor-pointer rounded-lg px-1 font-bold text-white hover:bg-white/15";
  return (
    <div data-testid="dune-table" className={`min-h-0 text-primary-dark [&_button:focus-visible]:outline-2 [&_button:focus-visible]:-outline-offset-2 [&_button:focus-visible]:outline-accent ${expanded
      ? "fixed inset-0 z-50 bg-surface pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
      : "h-full"}`}>
      <PlayTableShell
        locale={locale}
        title={view.phase === "leaders" ? phases.leaders[language] :
          `${chinese ? `第 ${view.round} 轮` : `Round ${view.round}`} · ${phases[view.phase][language]}`}
        onOpenLog={() => setLogOpen(true)}
        toolbarExtra={
          <>
            <button type="button" title={sizeLabel} aria-label={sizeLabel} className={toolbarButton}
              onClick={() => setExpandPreference(!expanded)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={expanded ? "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3" : "M9 3H3v6m18 0V3h-6M3 15v6h6m6 0h6v-6"} />
              </svg>
            </button>
            <button type="button" aria-haspopup="dialog" className={toolbarButton} onClick={() => controls.inspect({ kind: "market" })}>
              {chinese ? "牌列" : "Market"}
            </button>
            <button type="button" aria-haspopup="dialog" className={toolbarButton} onClick={() => controls.inspect({ kind: "conflict" })}>
              {chinese ? "冲突" : "Combat"}
            </button>
          </>
        }
      >
        <Seats controls={controls} />
        <div className="flex min-h-0 min-w-0 flex-1 gap-3">
          <PlayScrollableRegion
            key={finished ? "results" : drafting ? "leaders" : "map"}
            data-testid="dune-board" tabIndex={0} role="region" aria-label={chinese ? "厄拉科斯" : "Arrakis"}
            className="rounded-xl bg-table-rail bg-cover bg-center"
            style={{ backgroundImage: `url("${gameImageUrl("dune-imperium", "desert.webp")}")` }}
          >
            {finished ? <FinalStandings controls={controls} /> : drafting ? (
              <LeaderDraft controls={controls} />
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 p-2 sm:p-3">
                  <button type="button" aria-haspopup="dialog" onClick={() => controls.inspect({ kind: "conflict" })}
                    className="min-h-11 cursor-pointer rounded-xl bg-primary-dark/95 px-3 py-2 text-left font-heading text-sm font-bold text-white hover:bg-primary">
                    {view.conflict.symbol} {view.conflict.name[language]}
                  </button>
                  {view.phase === "combat" && <span className="rounded-lg bg-surface px-3 py-2 text-sm font-bold">{chinese ? "战力 " : "Power "}{player?.strength}</span>}
                </div>
                <LocationMap controls={controls} />
              </>
            )}
          </PlayScrollableRegion>
          <aside className="hidden w-[19rem] min-w-0 shrink-0 flex-col rounded-xl border border-border bg-surface p-3 lg:flex">
            <PlayScrollableRegion>
              {otherChoices.length > 0 && view.legal.length > 1 && (
                <section className="mb-4 space-y-2">
                  <h2 className="font-heading text-sm font-bold">{chinese ? "可用行动" : "Available actions"}</h2>
                  <ChoiceList controls={controls} choices={otherChoices} inspectCards />
                </section>
              )}
              <CardRow compact controls={controls} cards={view.market} title={chinese ? "帝国牌列" : "Imperium row"} />
              <ConflictDetails controls={controls} />
            </PlayScrollableRegion>
          </aside>
        </div>
        <PlayActionDock data-testid="dune-action-dock" className="flex flex-col gap-1 rounded-xl short-table:flex-row short-table:items-center short-table:gap-3 short-table:py-1">
          {player && !finished && view.phase !== "leaders" && (
            <div className="flex min-w-0 flex-col gap-1 lg:flex-row lg:items-center lg:gap-4 short-table:flex-1 short-table:flex-row short-table:items-center">
              <div className="shrink-0 lg:w-60 short-table:w-[min(27vw,15rem)]"><Supplies language={language} player={player} /></div>
              <Hand controls={controls} />
            </div>
          )}
          <div className="flex min-h-11 min-w-0 items-center gap-2 short-table:max-w-[44%] short-table:grow">
            <p role="status" className="line-clamp-2 min-w-0 flex-1 wrap-anywhere font-heading text-sm font-bold">{status}</p>
            {finished ? <MatchResultBar locale={locale} onRematch={onRematch} /> : myTurn && (
              view.legal.length === 1 && !drafting
                ? <div className="max-w-[56%]"><ChoiceButton controls={controls} choice={view.legal[0]} primary /></div>
                : <button type="button" disabled={controls.disabled} aria-haspopup="dialog" className="shelf-button shelf-button-primary shrink-0" onClick={openActions}>
                    {chinese ? "行动" : "Actions"} · {view.legal.length}
                  </button>
            )}
          </div>
        </PlayActionDock>
      </PlayTableShell>
      <PlaySideSheet locale={locale} open={logOpen} onClose={() => setLogOpen(false)} title={chinese ? "战报 / 聊天" : "Log / Chat"}>
        <PlayLogChatPanel locale={locale} playLog={playLog} chat={chat} onChat={onChat} nameOf={nameOf} />
      </PlaySideSheet>
      {panel && (
        <InspectPanel
          key={panels.length} controls={controls} panel={panel} close={close}
          back={panels.length > 1 ? () => setPanels(previous => previous.slice(0, -1)) : undefined}
        />
      )}
    </div>
  );
}

/** Close all private inspection panels when a local seat changes hands. */
export function DuneTable(props: PluginTableProps) {
  return <DuneSession key={props.myId} {...props} />;
}
