"use client";

import { useEffect, useState, useRef } from "react";
import {
  MatchResultBar, PlayActionDock, PlayHorizontalRail, PlayLogChatPanel,
  PlayModal, PlayScrollableRegion, PlaySideSheet, PlayTableShell, type PluginTableProps,
} from "@/game-engine/ui";
import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";
import { CourseActions, PlotCourse } from "./Navigation";
import { Confirmation, Decision, LastConflict, Orders, ResolutionOrder } from "./ActionDialog";
import { ResourceIcon } from "./Resources";
import { Arrakis, MarketRail } from "./Arrakis";
import { board } from "../board";
import { text, type Text } from "../catalog";
import { isTwistedIntrigue } from "../twistedIntrigues";
import { cardById } from "../library";
import type { Choice, DuneView, Phase } from "../state";
import {
  CardArt, CardDetails, CardRow, ChoiceButton, ChoiceList, LeaderDraft, type Inspection, type TableControls,
} from "./DuneCards";
import { LocationDetails, Market, PlayerDetails, Seats } from "./DuneBoard";
import { TableViewport } from "./TableViewport";
import { ConflictReport } from "./ConflictReport";
import "./table.css";

const phases: Record<Phase, Text> = {
  leaders: text("选择领袖", "Leaders"),
  actions: text("行动", "Actions"),
  combat: text("冲突", "Combat"),
  endgame: text("终局", "Endgame"),
  finished: text("结算", "Results"),
};

function Hand({ controls, selected, location, pick }: { controls: TableControls; selected?:number; location?:string; pick:(id:string,index:number,dragging?:boolean)=>void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const [hovered,setHovered] = useState<string>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const { view, language, inspect } = controls;
  const cards = [...view.hand, ...view.intrigues];
  if (!cards.length) return null;
  return (
    <PlayHorizontalRail data-testid="dune-hand" className="hand items-center lg:flex-nowrap! lg:overflow-x-auto!">
      {cards.map((id, index) => {
        const card = cardById(id);
        const playable = view.legal.some(choice => choice.card === id && (!location || choice.location === location));
        const intrigue = index >= view.hand.length;
        return (
          <button
            type="button"
            key={`${id}-${index}`}
            data-testid={`dune-card-${id}`}
            draggable={playable && !intrigue && view.legal.some(choice => choice.type === "sendAgent" && choice.card === id)}
              aria-pressed={selected === index}
              data-playable={playable}
              onFocus={event=>{if (event.currentTarget.matches(":focus-visible")) setHovered(id);}}
              onBlur={()=>setHovered(undefined)}
              aria-label={isTwistedIntrigue(id) ? (language === "zh" ? "扭曲阴谋 · " : "Twisted Intrigue · ") + card.name[language] : undefined}

              onPointerEnter={event=>{if(event.pointerType==="mouse") setHovered(id);}}
              onPointerLeave={()=>{clearTimeout(timer.current);setHovered(undefined);}}
              onDragStart={event => {setHovered(undefined);event.dataTransfer.setData("text/plain",id);pick(id,index,true);}}
              onPointerDown={event => {
                setHovered(undefined);
                held.current = false;
                if (event.pointerType !== "mouse") timer.current = setTimeout(() => {held.current = true; inspect({kind:"card",id});}, 550);
              }}
              onPointerUp={() => clearTimeout(timer.current)} onPointerCancel={() => clearTimeout(timer.current)}
              onContextMenu={event => {
                event.preventDefault();
                clearTimeout(timer.current);
                if (!held.current) inspect({kind:"card",id});
              }}
              onClick={() => {
                setHovered(undefined);
                if (held.current) { held.current = false; return; }
                if (!intrigue && playable && view.legal.some(choice => choice.type === "sendAgent" && choice.card === id)) pick(id,index);
                else inspect({kind:"card",id});
              }}
            className={`group relative flex w-16 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-lg border-2 p-0.5 text-xs sm:w-20 short-table:w-32 short-table:flex-row short-table:p-1 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 ${playable ? "border-accent bg-accent-light" : "border-border bg-surface"}`}
          >
            <CardArt card={card} language={language} className="aspect-[5/7] h-[clamp(3.25rem,9dvh,6.25rem)] short-table:h-9" />
            <span className="block w-full truncate font-semibold short-table:w-auto">
              {isTwistedIntrigue(id) ? (language === "zh" ? "扭曲阴谋" : "Twisted") : <>
                {intrigue && <span className="mr-1 text-primary">{language === "zh" ? "阴谋" : "Intrigue"}</span>}
                {card.name[language]}
              </>}
            </span>
          </button>
        );
      })}
      {hovered && cards.includes(hovered) && <span className="hover-card" aria-hidden="true">
        <CardArt card={cardById(hovered)} language={language} className="aspect-[5/7] w-full"/>
      </span>}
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
      {view.legal.some(choice => choice.type === "reveal") && <ResolutionOrder controls={controls}/>}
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
        return { title: chinese ? "本轮冲突" : "Conflict", body: <ConflictReport controls={controls}/> };
      case "actions":
        return { title: chinese ? "可用行动" : "Available actions", body: <Actions controls={controls} /> };
    }
  }
  const { title, body } = content();
  return (
    <PlayModal label={title} onDismiss={close} testId="dune-inspection">
      <div className="inspection w-[min(38rem,calc(100vw-2rem))] bg-surface text-primary-dark">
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
    <section className="standings mx-auto rounded-xl bg-surface p-5 text-primary-dark">
      <h2 className="mb-3 font-heading text-2xl font-bold">{language === "zh" ? "最终排名" : "Final standings"}</h2>
      <ol className="list-decimal divide-y divide-border pl-5">
        {view.ranking.map(id => {
          const seat = view.players.find(player=>player.id===id)!;
          const history = view.scoreHistory?.[id] ?? [];
          return (
          <li key={id} className="py-3 first:font-bold">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-3 wrap-anywhere">
                {seat.leader && <CardArt card={cardById(seat.leader)} language={language} className="aspect-[3/2] w-20"/>}
                {name(id)}
              </span>
              <span className="shrink-0">{view.players.find(player => player.id === id)?.points} {language === "zh" ? "胜利点" : "VP"}</span>
            </div>
            <p className="text-xs">{language==="zh"?"各轮累计":"Round totals"}　{history.join(" → ")} → {seat.points}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {(["spice","solari","water","garrison"] as const).map(kind=>
                <ResourceIcon key={kind} kind={kind} value={seat[kind]} language={language}/>)}
              <span>{language==="zh"?"末轮揭示步骤":"Last reveal step"} {seat.lastReveal}</span>
            </div>
          </li>
        );})}
      </ol>
      <p className="mb-4 text-sm">{language==="zh"?"同分依次比较香料、索拉里、水、驻军，仍相同则较晚揭示者领先。":"Ties compare spice, Solari, water, garrison, then later reveal."}</p>
      <LastConflict controls={controls}/>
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
  const [draft, setDraft] = useState<{step:number; card?:string; index?:number; location?:string}>();
  const [preview,setPreview] = useState<{step:number;index:number}>();
  const [minimized,setMinimized] = useState<number>();
  const confirmation = preview?.step===view.step ? view.legal[preview.index] : undefined;
  const [manual, setManual] = useState(false);
  const [settings, setSettings] = useState(false);
  const [fast, setFast] = useState(false);
  const selected = draft?.step === view.step ? draft : undefined;
  const cancel = () => setDraft(undefined);
  const [expandPreference, setExpandPreference] = useState<boolean>();
  const expanded = expandPreference ?? true;
  const sizeLabel = expanded
    ? (chinese ? "收起棋桌" : "Restore table")
    : (chinese ? "展开棋桌" : "Expand table");
  const [panels, setPanels] = useState<Inspection[]>([]);
  const panel = panels.at(-1);
  const name = (id: string) => nameOf?.(id) ?? view.players.find(player => player.id === id)?.name ?? id;
  const player = view.players.find(entry => entry.id === myId);
  const finished = view.phase === "finished";
  const plotting = !!view.navigation?.candidates.length;
  const drafting = plotting || view.legal.some(choice => choice.type === "chooseLeader");
  const myTurn = view.currentPlayerId === myId && !finished;
  const close = () => setPanels([]);
  const decide = myTurn && !drafting && (view.pendingChoice || view.phase==="combat" || view.phase==="endgame" || player?.revealed);
  const clear = () => { close(); cancel(); setPreview(undefined); };
  const commit = (choice:Choice) => {
    const index = view.legal.indexOf(choice);
    if (index < 0 || disabled || !myTurn) return;
    clear();
    const ordered = manual && ["sendAgent", "reveal"].includes(choice.type);
    onAction({ playerId: myId, type: choice.type, payload: { index, step: view.step, ...(ordered ? { manual: true } : {}) } });
  };
  const undo = myTurn && view.canUndo && <button type="button" className="shelf-button" disabled={disabled}
    onClick={()=>{clear();onAction({playerId:myId,type:"undo",payload:{step:view.step,index:-1}});}}>
    {chinese?"撤销上一步":"Undo"}
  </button>;
  const controls: TableControls = {
    view, language, myId, name, manual, setManual, disabled: !!disabled || !myTurn,
    inspect: next => setPanels(current => [...current, next]),
    submit(choice) {
      if (["chooseLeader","reveal","buyCard"].includes(choice.type) || (choice.type==="contract" && choice.card) || (choice.type==="sendAgent" && choice.target)) {
        close();
        setPreview({step:view.step,index:view.legal.indexOf(choice)});
      } else commit(choice);
    },
  };
  const status = thinkingId
    ? (chinese ? `${name(thinkingId)} 正在思考` : `${name(thinkingId)} is thinking`)
    : !myTurn && view.currentPlayerId && !finished
      ? (chinese ? `等待 ${name(view.currentPlayerId)}` : `Waiting for ${name(view.currentPlayerId)}`)
      : view.prompt[language];
  const otherChoices = view.legal.filter(choice => choice.type !== "sendAgent" && choice.type !== "chooseLeader");
  const primary = otherChoices.find(option => ["pass","reveal"].includes(option.type));
  const orders = view.legal.filter(option => option.type === "sendAgent" && option.location === selected?.location && (!selected?.card || option.card === selected.card));
  const openActions = () => decide ? setMinimized(undefined) : controls.inspect({ kind: "actions" });
  const overlay = !panel && !logOpen && !settings;
  const toolbarButton = "min-h-11 min-w-11 shrink-0 cursor-pointer rounded-lg px-1 font-bold text-white hover:bg-white/15";
  return (
    <TableViewport expanded={expanded} fast={fast} cancel={cancel}>
      <PlayTableShell className="dune-play rounded-none!"
        locale={locale}
        title={<><span className="table-emblem">{chinese?"厄拉科斯":"ARRAKIS"}</span>{plotting ? view.prompt[language] : view.phase === "leaders" ? phases.leaders[language] :
          `${chinese ? `第 ${view.round} 轮` : `Round ${view.round}`} · ${phases[view.phase][language]}`}</>}
        onOpenLog={() => setLogOpen(true)}
        toolbarExtra={
          <>
            <button type="button" aria-haspopup="dialog" className={toolbarButton} onClick={()=>setSettings(true)}>{chinese?"设置":"Settings"}</button>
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
        <div className="field" style={{ backgroundImage: 'url("' + gameImageUrl("dune-imperium","desert.webp") + '")' }} data-testid="dune-board" data-phase={view.phase} aria-busy={!!thinkingId}>
          <Seats controls={controls} />
          {view.phase==="actions" && <div role="status" className="round-notice" key={view.round}>
            {chinese?"第 "+view.round+" 轮":"Round "+view.round} · {view.conflict.name[language]}<br/>
            {chinese?"首玩家":"First player"} · {name(view.firstPlayerId)}
            {view.previousRound && <span className="block">{chinese?"上轮结算可在「冲突」查看":"Open Combat for last round’s prizes"}</span>}
          </div>}
          {finished || drafting ? <PlayScrollableRegion>
            {finished ? <FinalStandings controls={controls}/> : plotting ? <PlotCourse controls={controls}/> : <LeaderDraft controls={controls}/>}
          </PlayScrollableRegion> : <>
            <Arrakis controls={controls} selected={selected?.card} choose={(location, card = selected?.card) => {
              if (view.legal.some(choice => choice.type === "sendAgent" && choice.location === location && (!card || choice.card === card)))
                setDraft({step:view.step,card,location,index:selected?.index});
              else controls.inspect({kind:"location",id:location});
            }}/>
            <MarketRail controls={controls}/>
          </>}
        </div>
        <PlayActionDock data-testid="dune-action-dock" className="dune-dock">
          {player && !finished && view.phase !== "leaders" && <>
            <span className="dock-values">
              <ResourceIcon kind="persuasion" value={player.persuasion} language={language}/>
              <ResourceIcon kind="strength" value={player.strength} language={language}/>
            </span>
            <Hand controls={controls} selected={selected?.index} location={selected?.location} pick={(card,index,dragging) => {
              if (!dragging && selected?.index === index) cancel();
              else setDraft({step:view.step,card,index,location:selected?.location});
            }}/>
          </>}
          {selected?.card && !selected.location ? <div className="dispatch-hint">
            <button className="shelf-button" onClick={cancel}>{chinese ? "取消" : "Cancel"}</button>
            <button className="shelf-button" onClick={() => controls.inspect({kind:"card",id:selected.card!})}>{cardById(selected.card).name[language]}</button>
            <span role="status">{chinese ? "选择高亮地点" : "Choose a highlighted space"}</span>
          </div> : plotting ? <CourseActions controls={controls} /> : <p role="status" data-thinking={!!thinkingId} className="line-clamp-2 min-w-0 max-w-48 flex-1 wrap-anywhere text-xs font-bold">{status}</p>}
          {finished ? <MatchResultBar locale={locale} onRematch={onRematch} /> : myTurn && !drafting && <>
            {undo}
            <button type="button" disabled={controls.disabled} className="shelf-button" onClick={openActions}>
              {decide ? (chinese?"继续结算":"Resume") : (chinese?"行动":"Actions")}
            </button>
            {primary && !selected && !decide && <div><ChoiceButton controls={controls} choice={primary} primary /></div>}
          </>}
        </PlayActionDock>
      </PlayTableShell>
      <PlaySideSheet locale={locale} open={logOpen} onClose={() => setLogOpen(false)} title={chinese ? "战报 / 聊天" : "Log / Chat"}>
        <PlayLogChatPanel locale={locale} playLog={playLog} chat={chat} onChat={onChat} nameOf={nameOf} />
      </PlaySideSheet>
      {settings && <PlayModal label={chinese?"棋桌设置":"Table settings"} onDismiss={()=>setSettings(false)}>
        <section className="decision">
          <header><h2>{chinese?"棋桌设置":"Table settings"}</h2>
            <button type="button" className="shelf-link min-h-11" onClick={()=>setSettings(false)}>{chinese?"关闭":"Close"}</button>
          </header>
          <div className="p-4">
            <label className="flex min-h-11 items-center gap-2 px-2">
              <input type="checkbox" checked={fast} onChange={e=>setFast(e.target.checked)}/>
              {chinese?"跳过棋桌动画":"Skip table animations"}
            </label>
            <ResolutionOrder controls={controls}/>
          </div>
        </section>
      </PlayModal>}
      {overlay && (confirmation ?
        <Confirmation controls={controls} choice={confirmation} confirm={()=>commit(confirmation)} close={()=>setPreview(undefined)}/> :
        selected?.location ? <Orders controls={controls} location={selected.location} choices={orders} close={cancel}/> :
        decide && minimized!==view.step ? <Decision key={view.step} controls={controls} close={()=>setMinimized(view.step)} undo={undo}/> : null)}
      {panel && (
        <InspectPanel
          key={panels.length} controls={controls} panel={panel} close={close}
          back={panels.length > 1 ? () => setPanels(previous => previous.slice(0, -1)) : undefined}
        />
      )}
    </TableViewport>
  );
}

/** Close all private inspection panels when a local seat changes hands. */
export function DuneTable(props: PluginTableProps) {
  return <DuneSession key={props.myId} {...props} />;
}
