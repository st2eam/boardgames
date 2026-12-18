"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PlayModal } from "@/game-engine/ui";
import type { Choice } from "../state";
import { board, canSummon, optionsAt } from "../board";
import { cardById, describeCard } from "../library";
import { RevealMarket } from "./RevealMarket";
import { CardArt, CardRow, ChoiceList, ContractTerms, IntrigueRack, type TableControls } from "./DuneCards";
import { EffectIcons, ResourceIcon } from "./Resources";

export function ResolutionOrder({ controls }: { controls: TableControls }) {
  return <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2">
    <input type="checkbox" checked={controls.manual} onChange={event => controls.setManual(event.target.checked)} />
    {controls.language === "zh" ? "选择结算顺序" : "Choose effect order"}
  </label>;
}

function Window({title,close,children,closeLabel}:{
  title:string;close:()=>void;children:ReactNode;closeLabel:string;
}) {
  return <PlayModal label={title} onDismiss={close} testId="dune-inspection">
    <section className="decision">
      <header><h2>{title}</h2>
        <button className="shelf-link min-h-11" onClick={close}>{closeLabel}</button>
      </header>
      <div className="space-y-3 p-4">{children}</div>
    </section>
  </PlayModal>;
}

export function Confirmation({controls,choice,confirm,close}:{
  controls:TableControls;choice:Choice;confirm:()=>void;close:()=>void;
}) {
  const {language,view,myId} = controls;
  const zh = language==="zh";
  const seat = view.players.find(p=>p.id===myId)!;
  const leader = choice.type==="chooseLeader";
  const card = choice.card && cardById(choice.card);
  if (choice.type==="sendAgent" && choice.target && choice.location) {
    const infiltrate = !!view.occupants[choice.location]?.length;
    return <Window title={zh?"召回间谍":"Recall spy"} close={close} closeLabel={zh?"返回":"Back"}>
      <p className="font-bold">{choice.label[language]}</p>
      <p><ResourceIcon kind="spy" language={language}/> {choice.target} · {infiltrate ?
        (zh?"渗透已占用的地点":"Infiltrate an occupied space") :
        (zh?"获取情报，摸1张牌":"Gather intelligence to draw 1 card")}</p>
      {choice.intelligence && <p><ResourceIcon kind="spy" language={language}/> {choice.intelligence} · {zh?"获取情报，摸1张牌":"Gather intelligence to draw 1 card"}</p>}
      <button className="shelf-button shelf-button-primary w-full" data-testid="confirm-choice"
        disabled={controls.disabled} onClick={confirm}>{zh?"确认召回并派遣":"Recall and send agent"}</button>
    </Window>;
  }
  if (choice.type==="contract" && card) {
    return <Window title={zh?"确认接受契约":"Confirm contract"} close={close} closeLabel={zh?"返回":"Back"}>
      <CardArt card={card} language={language} className="mx-auto aspect-[3/2] w-full max-w-72"/>
      <h3 className="text-xl font-bold">{card.name[language]}</h3>
      <ContractTerms card={card} language={language}/>
      <button type="button" className="shelf-button shelf-button-primary w-full" disabled={controls.disabled}
        data-testid="confirm-choice" onClick={confirm}>{choice.label[language]}</button>
    </Window>;
  }
  const title = leader ? (zh?"确认领袖":"Confirm leader") : card ? (zh?"确认购买":"Confirm purchase") : (zh?"揭示手牌":"Reveal hand");
  return <Window title={title} close={close} closeLabel={zh?"取消":"Cancel"}>
    {card ? <>
      <CardArt card={card} language={language} className={leader?"mx-auto aspect-[3/2] w-full max-w-96":"mx-auto aspect-[5/7] w-40"}/>
      <h3 className="text-xl font-bold">{card.name[language]}</h3>
      <p>{describeCard(card,language)}</p>
      {leader && card.id==="200" && <details>
        <summary className="cursor-pointer py-2">{zh?"查看背面 · 圣母杰西卡":"Reverse · Reverend Mother Jessica"}</summary>
        <CardArt card={cardById("201")} language={language} className="mx-auto aspect-[3/2] w-full max-w-96"/>
        <p>{describeCard(cardById("201"),language)}</p>
      </details>}
      {!leader && <p>{zh?"可用说服力":"Available persuasion"}　<ResourceIcon kind="persuasion" language={language} value={seat.persuasion}/>
        {" → "}<ResourceIcon kind="persuasion" language={language} value={seat.persuasion-choice.value!}/></p>}
    </> : <>
      <p className="font-bold">{zh ? "预计揭示说服力" : "Projected persuasion"}　<ResourceIcon kind="persuasion" language={language} value={view.persuasionOnReveal}/></p>
      <CardRow controls={controls} cards={view.hand} title={zh?"剩余手牌":"Remaining hand"}/>
      {view.hand.map((id,index)=>{
        const face = cardById(id);
        return <div key={index} className="flex flex-wrap justify-between gap-1 border-b border-border pb-1">
          {face.name[language]}{face.reveal ? <EffectIcons effect={face.reveal} language={language}/> : "—"}
        </div>;
      })}
      <p>{zh?"揭示后，本轮不能再派遣特工。这里只显示牌面的基础收益。结算每项效果时，再检查它的触发条件。":"After you reveal, you cannot send more agents this round. This preview shows base effects. The game checks each condition when the effect resolves."}</p>
      <ResolutionOrder controls={controls}/>
    </>}
    <button type="button" className="shelf-button shelf-button-primary w-full" disabled={controls.disabled}
      data-testid="confirm-choice" onClick={confirm}>{choice.label[language]}</button>
  </Window>;
}

// This dialog leaves the map and hand available while choosing a benefit.
function EventBar({title, close, closeLabel, children}: {
  title:string; close:()=>void; closeLabel:string; children:ReactNode;
}) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    const element = bar.current!;
    element.focus({ preventScroll:true });
    return () => {
      if (previous instanceof HTMLElement && (element.contains(document.activeElement) || document.activeElement === document.body))
        previous.focus({ preventScroll:true });
    };
  }, []);
  return <div className="event-bar" role="dialog" aria-label={title} ref={bar} tabIndex={-1} data-testid="dune-event-bar">
    <div className="event-options">{children}</div>
    <button className="event-close" type="button" onClick={close} aria-label={closeLabel} title={closeLabel}>×</button>
  </div>;
}

export function Orders({controls,location,choices,close,changeCard}:{
  controls:TableControls; location:string; choices:Choice[]; close:()=>void; changeCard:(id:string)=>void;
}) {
  const {language,view,myId} = controls;
  const zh = language==="zh";
  const place = board[location];
  const seat = view.players.find(player=>player.id===myId)!;
  const variants = new Map(optionsAt(view,seat,place));
  const [routeIndex,setRoute] = useState(0);
  const routes = [...new Set(choices.map(c=>[c.target,c.intelligence].join("/")))];
  const cards = [...new Set(view.legal.filter(c=>c.type==="sendAgent" && c.location===location).map(c=>c.card!))];
  const group = choices.filter(c=>[c.target,c.intelligence].join("/") === routes[routeIndex]);
  const card = cardById(choices[0].card!);
  const current = view.persuasionOnReveal;
  const estimates = group.map(choice=>view.dispatchPersuasion?.[view.legal.indexOf(choice)]);
  const shared = estimates.every(n=>n===estimates[0]);
  const change = (to?:number) => current!==undefined && to!==undefined &&
    <span className="power-change" title={zh?"只计算当前手牌，不含之后摸到的牌":"The estimate uses your current hand only. It excludes future draws."}>
      <small>{zh?"预计说服力":"Projected"}</small>
      <ResourceIcon kind="persuasion" language={language}/> {current} → {to}
    </span>;
  return <EventBar title={place.name[language]} close={close} closeLabel={zh?"返回选牌":"Back to hand"}>
    <div className="order-context">
      <button type="button" title={place.description[language]} aria-label={zh?"查看版图":"View tile"}
        onClick={()=>controls.inspect({kind:"location",id:location})}>
        {place.name[language]}<small>{zh?"查看版图":"View tile"}</small>
      </button>
      {cards.length>1 ?
        <select aria-label={zh?"派遣用牌":"Agent card"} value={card.id} onChange={e=>changeCard(e.target.value)}>
          {cards.map(id=><option value={id} key={id}>{cardById(id).name[language]}</option>)}
        </select> :
        <button type="button" className="event-card" onClick={()=>controls.inspect({kind:"card",id:card.id})}>
          {card.name[language]}
        </button>}
    </div>
    {routes.length>1 && <select aria-label={zh?"召回间谍方式":"Spy recall"} value={routeIndex} onChange={e=>setRoute(Number(e.target.value))}>
      {routes.map((path,index)=>{
        const [target,intel] = path.split("/");
        const infiltrate = view.occupants[location]?.length;
        const mode = infiltrate ? (zh?"渗透 ":"Infiltrate ") : (zh?"情报 ":"Intel ");
        return <option key={path} value={index}>{target ? mode + target : zh?"不召回":"Keep spies in place"}
          {intel && (zh?" + 情报 ":" + Intel ") + intel}</option>;
      })}
    </select>}
    <div className="event-group">
      {group.map((choice,index)=>{
        const effect = {...variants.get(choice.variant!)!};
        if (effect.contract && !view.contracts.length && !view.personalContractAvailable) {
          delete effect.contract;
          effect.solari = 2;
        }
        if (location==="highCouncil" && !seat.council) effect.persuasion = 2;
        if (location==="assemblyHall") effect.persuasion = 1;
        const label = choice.label[language];
        return <span className="event-alternative" key={index}>
          {index > 0 && (zh?"或":"or")}
          <button type="button" data-action="sendAgent" data-testid="dune-choice"
            disabled={controls.disabled} aria-label={label} title={label} onClick={()=>controls.submit(choice)}>
            <EffectIcons effect={effect} language={language}/>
            {location==="swordmaster" && <ResourceIcon kind="agents" value={1} signed language={language}/>}
            {location==="sietchTabr" && choice.variant==="normal" && <ResourceIcon kind="hooks" language={language}/>}
            <small>{choice.target || (group.length>1 && !place.worms) ? label.split(" → ").at(-1) : zh?"确认派遣":"Send agent"}</small>
            {!shared && change(estimates[index])}
          </button>
        </span>;
      })}
      {place.worms && !variants.has("worms") && <>
        {zh?"或":"or"}
        <button type="button" disabled className="blocked-worm">
          <span><ResourceIcon kind="hooks" language={language}/><ResourceIcon kind="sandworm" value={place.worms} language={language}/></span>
          <small>{!canSummon(view,seat) ? (zh?"盾墙保护":"Shield Wall") : (zh?"缺少制造者钩":"Hooks needed")}</small>
        </button>
      </>}
    </div>
    {!!view.spiceBonus[location] && <span><small>{zh?"额外香料":"Bonus"}</small>
      <ResourceIcon kind="spice" signed value={view.spiceBonus[location]} language={language}/></span>}
    {shared && change(estimates[0])}
    {card.agent && <button type="button" className="agent-benefit" onClick={()=>controls.inspect({kind:"card",id:card.id})}>
      <small>{zh?"卡牌效果":"Card effect"}</small><EffectIcons effect={card.agent} language={language}/>
    </button>}
    <ResolutionOrder controls={controls}/>
  </EventBar>;
}

type ContractSelection = { contractIndex?:number; pickContract:(index?:number)=>void };

function ContractPicker({controls, choices, close, commit, children, contractIndex:selected, pickContract:setSelected}: ContractSelection & {
  controls:TableControls; choices:Choice[]; close:()=>void; commit:(choice:Choice)=>void; children:ReactNode;
}) {
  const {language} = controls;
  const zh = language === "zh";
  const choice = selected === undefined ? undefined : choices[selected];
  const title = choice ? (zh?"确认接受契约":"Confirm contract") : (zh?"接受契约":"Accept a contract");
  return <PlayModal label={title} testId="dune-contracts" onDismiss={()=>choice ? setSelected(undefined) : close()}>
    <section className="contract-picker">
      <header><h2>{title}</h2><button type="button" onClick={close}>{zh?"查看棋桌":"View board"}</button></header>
      <div className="contract-offers">
        {choices.map((offer,index)=>{
          const face = cardById(offer.card!);
          return <button type="button" key={index} data-action="contract" aria-pressed={choice===offer}
            onClick={()=>setSelected(index)}>
            <CardArt card={face} mode="compact" language={language} className="aspect-[8/5] w-full"/>
            <span className="sr-only">{offer.label[language]}</span>
          </button>;
        })}
      </div>
      {choice && <div className="contract-info" aria-live="polite"><ContractTerms card={cardById(choice.card!)} language={language}/></div>}
      <button type="button" className="contract-confirm" data-testid="confirm-choice" disabled={!choice || controls.disabled}
        onClick={()=>choice && commit(choice)}>{zh?"确认":"Confirm"}</button>
      <IntrigueRack controls={controls}/>
      <div className="event-options">{children}</div>
    </section>
  </PlayModal>;
}

export function Decision({controls,close,undo,deploy,commit,contractIndex,pickContract}:ContractSelection & {controls:TableControls;close:()=>void;undo:ReactNode;deploy:(taskIndex?:number)=>void;commit:(choice:Choice)=>void}) {
  const {view,language,myId} = controls;
  const zh = language==="zh";
  const seat = view.players.find(player=>player.id===myId)!;
  const deployments = [...new Set(view.legal.filter(c=>c.type==="deploy").map(c=>c.taskIndex))];
  const contracts = view.legal.filter(c=>c.type==="contract" && c.card);
  const shopping = seat.revealed && view.phase==="actions" && !contracts.length;
  const others = view.legal.filter(c=> c.type!=="playIntrigue" && !(shopping && c.type==="pass") && c.type!=="buyCard" && !contracts.includes(c) && c.type!=="deploy" &&
    !(c.type==="skip" && deployments.includes(c.taskIndex)));
  const effects = <>
    {deployments.map(index=><button type="button" key={index??"only"} className="battle-trigger" data-testid="dune-battle"
      onClick={()=>deploy(index)}><ResourceIcon kind="strength" language={language}/>{zh?"部署部队":"Deploy troops"}</button>)}
    <ChoiceList controls={controls} choices={others} inspectCards/>
    {undo}
  </>;
  if (contracts.length) return <ContractPicker contractIndex={contractIndex} pickContract={pickContract} controls={controls} choices={contracts} close={close} commit={commit}>{effects}</ContractPicker>;
  if (shopping) return <RevealMarket controls={controls} close={close} buy={commit}>{effects}</RevealMarket>;
  return <EventBar key={view.step} title={view.prompt[language]} close={close} closeLabel={zh?"查看棋桌":"View board"}>
    {effects}
  </EventBar>;
}

export function LastConflict({controls}:{controls:TableControls}) {
  const {view,language,name} = controls;
  const result = view.previousRound;
  if (!result) return null;
  const zh = language==="zh";
  return <section className="space-y-2 border-t border-border pt-3">
    <h3 className="font-bold">{zh?"第 "+result.round+" 轮结算":"Round "+result.round+" rewards"} · {result.conflict.name[language]}</h3>
    {result.standings.map(row=><div key={row.id} className="space-y-1">
      <div>{name(row.id)}　<ResourceIcon kind="strength" language={language} value={row.power}/>
        {row.reward ? <>　#{row.rank+1}　<EffectIcons effect={row.reward} language={language}/> ×{row.multiplier}</> : (zh?" 无奖励":" No prize")}</div>
      <div className="flex flex-wrap gap-2 text-xs">{zh?"实际变化":"Net change"}
        {(["water","solari","spice","garrison","points"] as const).map(kind=>row.changes[kind]?
          <ResourceIcon kind={kind} key={kind} language={language} value={row.changes[kind]} signed/>:null)}
      </div>
    </div>)}
    {result.controller && result.conflict.location && <p>{board[result.conflict.location].name[language]} · {name(result.controller)}</p>}
  </section>;
}
