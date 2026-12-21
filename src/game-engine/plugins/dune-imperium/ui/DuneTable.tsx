"use client";

import { useEffect, useState, useRef } from "react";
import {
  MatchResultBar, PlayActionDock, PlayHorizontalRail, PlayLogChatPanel,
  PlayModal, PlayScrollableRegion, PlaySideSheet, PlayTableShell, type PluginTableProps,
} from "@/game-engine/ui";
import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";
import { CourseActions, PlotCourse } from "./Navigation";
import { Confirmation, Decision, LastConflict, Orders } from "./ActionDialog";
import { Forecast, PersonalTray, useTablePreferences } from "./TableReadouts";
import { ResourceIcon } from "./Resources";
import { Arrakis, MarketRail } from "./Arrakis";
import { board } from "../board";
import { duneAction } from "../rules";
import { text, type Text } from "../catalog";
import { cardById } from "../library";
import type { Choice, DuneView, Phase } from "../state";
import {
  CardArt, CardDetails, CardRow, ChoiceButton, ChoiceList, IntrigueRack, LeaderDraft, type Inspection, type TableControls,
} from "./DuneCards";
import { LocationDetails, Market, PlayerDetails, Seats } from "./DuneBoard";
import { TableViewport } from "./TableViewport";
import { ConflictReport, ConflictResult, ConflictIntro } from "./ConflictReport";
import { TableTools } from "./TableTools";
import "./table.css";
import "./round.css";
import "./board-polish.css";
import "./battle-polish.css";
import "./market-polish.css";
import "./flight.css";
import "./layout-polish.css";

const phases: Record<Phase, Text> = {
  leaders: text("选择领袖", "Leaders"),
  actions: text("行动", "Actions"),
  combat: text("冲突", "Combat"),
  endgame: text("终局", "Endgame"),
  finished: text("结算", "Results"),
};

function Hand({ stack, controls, selected, location, pick, highlight }: {
  stack:boolean; controls: TableControls; selected?: number; location?: string;
  pick: (id:string,index:number,dragging?:boolean)=>void;
  highlight: (id?:string)=>void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const [hovered,setHovered] = useState<string>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const { view, language, inspect } = controls;
  const cards = view.hand;
  const [spread, setSpread] = useState<string>();
  const grouped = (id:string)=>stack && spread!==id && cards[selected ?? -1]!==id && cards.indexOf(id)!==cards.lastIndexOf(id);
  const preview = (id?: string) => {
    setHovered(id);
    highlight(id && view.legal.some(c => c.type === "sendAgent" && c.card === id) ? id : undefined);
  };
  if (!cards.length) return null;
  return (
    <>
      <PlayHorizontalRail data-testid="dune-hand" data-dense={cards.length>8} className="hand items-center"
        onKeyDown={event=>{
          if (event.key==="Escape" && hovered && selected===undefined) {
            event.stopPropagation();
            preview();
          }
        }}>
        {cards.map((id, index) => {
          if (grouped(id) && cards.indexOf(id)!==index) return null;
          const card = cardById(id);
          const playable = view.legal.some(choice => choice.card === id && (!location || choice.location === location));
          return (
            <button
              type="button"
              key={`${id}-${index}`}
              data-testid={`dune-card-${id}`}
              draggable={!grouped(id) && playable && view.legal.some(choice => choice.type === "sendAgent" && choice.card === id)}
                aria-pressed={selected === index}
                data-playable={playable}
                data-chosen={!!location && selected===index}
                onFocus={event=>{if (event.currentTarget.matches(":focus-visible")) preview(id);}}
                onBlur={()=>preview()}
                onPointerEnter={event=>{if(event.pointerType==="mouse") preview(id);}}
                onPointerLeave={()=>{clearTimeout(timer.current);preview();}}
                onDragStart={event => {preview();event.dataTransfer.setData("text/plain",id);pick(id,index,true);}}
                onPointerDown={event => {
                  preview();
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
                  preview();
                  if (held.current) { held.current = false; return; }
                  if (grouped(id)) { setSpread(id); return; }
                  if (playable && view.legal.some(choice => choice.type === "sendAgent" && choice.card === id)) pick(id,index);
                  else inspect({kind:"card",id});
                }}
              className={`group relative flex w-16 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-lg border-2 p-0.5 text-xs sm:w-20 short-table:w-32 short-table:flex-row short-table:p-1 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 ${playable ? "border-accent bg-accent-light" : "border-border bg-surface"}`}
            >
              <CardArt mode="compact" card={card} language={language} className="aspect-[5/7] h-[clamp(3.25rem,9dvh,6.25rem)] short-table:h-9" />
              {grouped(id) && <b className="stack-count">×{cards.filter(other=>other===id).length}</b>}
              <span className="line-clamp-2 block w-full wrap-anywhere font-semibold leading-tight short-table:w-auto">
                {card.name[language]}
              </span>
            </button>
          );
        })}
      </PlayHorizontalRail>
        {hovered && cards.includes(hovered) && <span className="hover-card" aria-hidden="true">
          <CardArt mode="large" card={cardById(hovered)} language={language} className="aspect-[5/7] w-full"/>
        </span>}
    </>
  );
}

function Actions({ controls }: { controls: TableControls }) {
  const { view, language } = controls;
  const chinese = language === "zh";
  const cards = [...new Set(view.legal.flatMap(choice =>
    choice.type === "sendAgent" && choice.card ? [choice.card] : []
  ))];
  const other = view.legal.filter(choice => choice.type !== "sendAgent" && choice.type !== "playIntrigue");
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">{view.prompt[language]}</p>
      <CardRow controls={controls} cards={cards} title={chinese ? "选择派遣用牌" : "Choose an agent card"} />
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
      case "intrigues":
        return { title: chinese ? "密牌" : "Intrigues", body: <IntrigueRack controls={controls} expanded /> };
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
      <div data-panel={panel.kind} className="inspection w-[min(38rem,calc(100vw-2rem))] bg-surface text-primary-dark">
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
              <span>{language==="zh"?"末轮揭示时序":"Last reveal step"} {seat.lastReveal}</span>
            </div>
          </li>
        );})}
      </ol>
      <p className="mb-4 text-sm">{language==="zh"?"胜利点相同时，依次比较香料、索拉里、水和驻军数量。先出现差异的一项，数量多者领先。若仍相同，末轮较晚揭示者领先。":"For tied scores, compare spice, Solari, water and garrison size in that order. The first higher value breaks the tie. If still tied, the player who revealed later in the last round ranks higher."}</p>
      <LastConflict controls={controls}/>
    </section>
  );
}

function DuneSession({
  audio, locale, myId, view: projection, disabled, thinkingId, onAction, onRematch, playLog, chat, onChat, nameOf,
}: PluginTableProps) {
  const view = projection as DuneView;
  const chinese = locale === "zh";
  const language = chinese ? "zh" : "en";
  const [logOpen, setLogOpen] = useState(false);
  const [draft, setDraft] = useState<{step:number; card?:string; index?:number; location?:string}>();
  const [preview,setPreview] = useState<{step:number;index:number}>();
  const [seenRound, setSeenRound] = useState(0);
  const result = view.previousRound && view.previousRound.round > seenRound ? view.previousRound : undefined;
  const [deployDock,setDeployDock] = useState<HTMLDivElement|null>(null);
  const [hoverCard, setHoverCard] = useState<string>();
  const [contractPick, setContractPick] = useState<{step:number;index:number}>();
  const [battle, setBattle] = useState<{step:number; taskIndex?:number; troops:number; commanders:number}>();
  const [target,setTarget] = useState<{step:number;location?:string;branch?:Choice}>();
  const [route,setRoute] = useState(0);
  const candidate = target?.step===view.step ? target : undefined;
  const deployment = battle?.step === view.step ? {
    ...battle,
    adjust:(troops:number,commanders:number)=>setBattle({...battle,troops,commanders}),
    dock: deployDock,
    choices: view.legal.filter(move=>move.taskIndex===battle.taskIndex && (move.type==="deploy" || move.type==="skip")),
    close: ()=>setBattle(undefined),
  } : undefined;
  const [minimized,setMinimized] = useState<number>();
  const confirmation = preview?.step===view.step ? view.legal[preview.index] : undefined;
  const [settings, setSettings] = useState(false);
  const [prefs,updatePrefs]=useTablePreferences();
  const fast=prefs.speed==="off";
  const selected = draft?.step === view.step ? draft : undefined;
  const cancel = () => { setDraft(undefined); setTarget(undefined); setRoute(0); };
  const back = () => {
    setTarget(undefined); setRoute(0);
    if (selected?.card && selected.location) setDraft({...selected,location:undefined});
    else cancel();
  };
  const [expandPreference, setExpandPreference] = useState(true);
  const [native, setNative] = useState(false);
  const expanded = native || expandPreference;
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
  const clear = () => { setBattle(undefined); setContractPick(undefined); close(); cancel(); setPreview(undefined); setHoverCard(undefined); };
  const submitting = useRef<DuneView | undefined>(undefined);
  const commit = (choice:Choice) => {
    const index = view.legal.indexOf(choice);
    if (index < 0 || disabled || !myTurn || submitting.current===view) return;
    submitting.current=view;
    clear();
    onAction(duneAction(view.step, myId, view.legal, index));
  };
  const undo = myTurn && view.canUndo && <button type="button" className="shelf-button" disabled={disabled}
    onClick={()=>{clear();onAction({playerId:myId,type:"undo",payload:{step:view.step,index:-1}});}}>
    {chinese?"撤销上一步":"Undo"}
  </button>;
  const controls: TableControls = {
    view, language, myId, name, disabled: !!disabled || !myTurn,
    aim: (location,branch)=>setTarget(location || branch ? {step:view.step,location,branch} : undefined),
    inspect: next => setPanels(current => [...current, next]),
    submit(choice) {
      if (panel && choice.type === "sendAgent" && choice.location &&
          (selected?.card !== choice.card || selected?.location !== choice.location)) {
        close();
        choosePlace(choice.location, choice.card);
        return;
      }
      if (["chooseLeader","reveal","buyCard"].includes(choice.type) || (choice.type==="contract" && choice.card) || (choice.type==="sendAgent" && choice.target)) {
        close();
        setPreview({step:view.step,index:view.legal.indexOf(choice)});
      } else commit(choice);
    },
  };
  const status = finished ? phases.finished[language] : thinkingId
    ? (chinese ? `${name(thinkingId)} 正在思考` : `${name(thinkingId)} is thinking`)
    : !myTurn && view.currentPlayerId && !finished
      ? (chinese ? `等待 ${name(view.currentPlayerId)}` : `Waiting for ${name(view.currentPlayerId)}`)
      : view.prompt[language];
  const otherChoices = view.legal.filter(choice => choice.type !== "sendAgent" && choice.type !== "chooseLeader");
  const primary = otherChoices.find(option => ["pass","reveal"].includes(option.type));
  const orders = view.legal.filter(option => option.type === "sendAgent" && option.location === selected?.location && (!selected?.card || option.card === selected.card));
  const paths=[...new Set(orders.map(c=>[c.target,c.intelligence].join("/")))];
  const routed=orders.filter(c=>[c.target,c.intelligence].join("/")===paths[route]);
  const activeBranch=candidate?.branch ?? (routed.length===1 ? routed[0] : undefined);
  const openActions = () => decide ? setMinimized(undefined) : controls.inspect({ kind: "actions" });
  const [introduced, setIntroduced] = useState(0);
  const intro = !fast && !result && view.phase==="actions" && introduced < view.round;
  const overlay = !intro && !result && !panel && !logOpen && !settings;
  const showDecision = decide && minimized!==view.step && !deployment;
  // A modal makes the dock inert. Keep the same private cards accessible inside it.
  const modalDecision = overlay && !confirmation && !selected?.location && showDecision &&
    ((player?.revealed && view.phase === "actions") || view.legal.some(c => c.type === "contract" && c.card));
  const event = playLog.findLast(entry=>entry.id.startsWith("dune-"));
  const limit = deployment && Math.max(...deployment.choices.map(move=>(move.value ?? 0)+Number(move.target ?? 0)));
  const prompt = limit ? (chinese ? "最多部署 " + limit + " 个单位" : "Deploy up to " + limit + " units")
    : selected?.location ? (chinese?"确认派遣至 ":"Confirm dispatch to ")+board[selected.location].name[language]
    : selected?.card ? (chinese?"选择高亮地点":"Choose a highlighted space") : myTurn && primary?.type==="reveal" && !decide && player?.agents ? (chinese?"请选择一张手牌":"Choose a card") : status;
  const escape = () => {
    if (deployment) deployment.close();
    else if (selected) back();
    else if (showDecision) setMinimized(view.step);
  };
  const onMap = !finished && !drafting;
  const played = player?.played ?? [];
  const highlightedCard = selected?.card ?? (!selected && hoverCard && view.hand.includes(hoverCard) ? hoverCard : undefined);
  function choosePlace(location:string, card = selected?.card) {
    const options = view.legal.filter(c => c.type==="sendAgent" && c.location===location);
    if (options.length && (!card || options.some(c=>c.card===card))) {
      const face = card ?? options[0].card!;
      setHoverCard(undefined); setRoute(0); setTarget(undefined);
      setDraft({step:view.step,card:face,location,index:selected?.card === face ? selected.index : view.hand.indexOf(face)});
    } else controls.inspect({kind:"location",id:location});
  }
  return (
    <TableViewport size={prefs.size} speed={prefs.speed} expanded={expanded} fast={fast} cancel={escape}>
      <PlayTableShell className={`dune-play rounded-none! ${onMap?"map-active":""}`}
        locale={locale}
        title={<><span className="table-emblem">{chinese?"厄拉科斯":"ARRAKIS"}</span>{plotting ? view.prompt[language] : view.phase === "leaders" ? phases.leaders[language] :
          `${chinese ? `第 ${view.round} 轮` : `Round ${view.round}`} · ${phases[view.phase][language]}`}{onMap && <span className="turn-owner">{myTurn ? (chinese?"轮到你行动":"Your turn") : name(view.currentPlayerId ?? "")}
          {myTurn && player && <span>{chinese?"剩余特工 ":"Agents "}{player.agents}</span>}</span>}<span className="turn-prompt" role="status">{prompt}</span></>}
        toolbarExtra={<TableTools language={language} native={native} expanded={expanded} setNative={setNative} setExpanded={setExpandPreference}
          open={tool=>{
            if(tool==="settings") setSettings(true);
            else if(tool==="log") setLogOpen(true);
            else controls.inspect({kind:tool});
          }}/>}>

        <div className="field" data-map={onMap} style={{ "--planet": 'url("' + gameImageUrl("dune-imperium","desert.webp") + '")' } as React.CSSProperties} data-testid="dune-board" data-phase={view.phase} aria-busy={!!thinkingId}>
          {onMap && <div aria-hidden="true" className="planet-surface"/>}
          <Seats controls={controls} />
          {onMap && <section className="recent-events">
            <button type="button" onClick={()=>setLogOpen(true)}>{chinese?"行动记录":"Recent actions"}　↗</button>
            {playLog.filter(item=>item.id.startsWith("dune-") && item.text.length<=42).slice(-3).reverse().map(item=>
              <p key={item.id}>{item.text}</p>)}
          </section>}
          {!finished && !drafting && !selected?.location && !decide && !result && event &&
            <div role="status" className="round-notice" key={event.id}>
              {event.text}
            </div>}
          {finished || drafting ? <PlayScrollableRegion>
            {finished ? <FinalStandings controls={controls}/> : plotting ? <PlotCourse controls={controls}/> : <LeaderDraft controls={controls}/>}
          </PlayScrollableRegion> : <>
            <Arrakis controls={controls} selected={highlightedCard} destination={selected?.location}
              deployment={deployment} choose={choosePlace}/>
            <MarketRail controls={controls}/>
            {overlay && !confirmation && (selected?.location ?
              <Orders routeIndex={route} setRoute={index=>{setTarget(undefined);setRoute(index);}} key={selected.location + selected.card} controls={controls} location={selected.location} choices={orders} close={back}
                changeCard={id=>choosePlace(selected.location!,id)}/> :
              showDecision ? <Decision controls={controls}
                contractIndex={contractPick?.step===view.step ? contractPick.index : undefined}
                pickContract={index=>setContractPick(index === undefined ? undefined : {step:view.step,index})} close={()=>setMinimized(view.step)} undo={undo}
                commit={commit} deploy={taskIndex=>setBattle({step:view.step,taskIndex,troops:0,commanders:0})}/> : null)}
          </>}
        </div>
        <PlayActionDock data-testid="dune-action-dock" className="dune-dock" data-event={!!(selected?.location || showDecision) && !deployment}>
          {deployment && <div id="dune-deploy-dock" ref={setDeployDock}/>}
          {onMap && player && !player.revealed && !!played.length &&
            <div className="spent-hand">{played.map((id,i)=>
              <button type="button" key={i} aria-label={(chinese?"已打出 · ":"Played · ")+cardById(id).name[language]}
                onClick={()=>controls.inspect({kind:"card",id})}>
                <CardArt card={cardById(id)} mode="compact" language={language} className="w-full aspect-[5/7]"/>
              </button>)}</div>}
          {player && !finished && view.phase !== "leaders" && <>
            <PersonalTray controls={controls} player={player}/>
            <Forecast controls={controls} player={player} card={highlightedCard} location={selected?.location ?? candidate?.location}
              branch={activeBranch} variants={selected?.location ? routed : undefined} formation={deployment}/>
            <div className="private-cards">
              <Hand key={view.step} stack={prefs.stack} controls={controls} highlight={setHoverCard} selected={selected?.index} location={selected?.location} pick={(card,index,dragging) => {
                if (!dragging && selected?.index === index) cancel();
                else {
                  const location = view.legal.some(move=>move.type==="sendAgent" && move.card===card && move.location===selected?.location)
                    ? selected?.location : undefined;
                  setRoute(0); setTarget(undefined); setDraft({step:view.step,card,index,location});
                }
              }}/>
              {!modalDecision && <IntrigueRack controls={controls}/>}
            </div>
          </>}
          {selected?.card && !selected.location ? <div className="dispatch-hint">
            <button className="shelf-button" onClick={cancel}>{chinese ? "取消" : "Cancel"}</button>
            <button className="shelf-button" onClick={() => controls.inspect({kind:"card",id:selected.card!})}>{cardById(selected.card).name[language]}</button>
            <span role="status">{chinese ? "选择高亮地点" : "Choose a highlighted space"}</span>
          </div> : plotting ? <CourseActions controls={controls} /> : <p role="status" data-thinking={!!thinkingId} className="dock-status line-clamp-2 min-w-0 max-w-48 flex-1 wrap-anywhere text-xs font-bold">{prompt}</p>}
          {finished ? <MatchResultBar locale={locale} onRematch={onRematch} /> : myTurn && !drafting && !deployment && !selected && !showDecision && <div className="dock-actions">
            {undo}
            <button type="button" disabled={controls.disabled} className="shelf-button" onClick={openActions}>
              {decide ? (chinese?"继续结算":"Resume") : (chinese?"可用行动":"Actions")}
            </button>
            {primary && !selected && !decide && <div><ChoiceButton controls={controls} choice={primary} primary /></div>}
          </div>}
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
              <input type="checkbox" checked={fast} onChange={e=>{setIntroduced(view.round);updatePrefs({speed:e.target.checked?"off":"normal"});}}/>
              {chinese?"跳过棋桌动画":"Skip table animations"}
            </label>
            <div className="table-preferences">
              <label>{chinese?"动效速度":"Animation speed"}
                <select value={prefs.speed} onChange={e=>updatePrefs({speed:e.target.value})}>
                  <option value="normal">{chinese?"标准":"Standard"}</option>
                  <option value="quick">{chinese?"快速":"Fast"}</option>
                  <option value="off">{chinese?"关闭":"Off"}</option>
                </select>
              </label>
              <label>{chinese?"界面缩放":"Interface size"}
                <select value={prefs.size} onChange={e=>updatePrefs({size:e.target.value})}>
                  <option value="compact">{chinese?"紧凑":"Compact"}</option>
                  <option value="normal">{chinese?"标准":"Standard"}</option>
                  <option value="large">{chinese?"大字":"Large"}</option>
                </select>
              </label>
              <label>{chinese?"堆叠重复手牌":"Group duplicate cards"}<input type="checkbox" checked={prefs.stack} onChange={e=>updatePrefs({stack:e.target.checked})}/></label>
              {audio && <label>{chinese?"游戏音效":"Game audio"}<input type="checkbox" checked={audio.enabled} onChange={e=>audio.setEnabled(e.target.checked)}/></label>}
            </div>
            {!native && <button type="button" className="shelf-button" onClick={()=>{
              setExpandPreference(!expanded); setSettings(false);
            }}>{sizeLabel}</button>}
          </div>
        </section>
      </PlayModal>}
      {intro && <ConflictIntro controls={controls} dismiss={setIntroduced}/>}
      {result && <ConflictResult controls={controls} close={()=>setSeenRound(result.round)}/>}
      {overlay && confirmation &&
        <Confirmation controls={controls} choice={confirmation} confirm={()=>commit(confirmation)} close={()=>setPreview(undefined)}/>}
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
