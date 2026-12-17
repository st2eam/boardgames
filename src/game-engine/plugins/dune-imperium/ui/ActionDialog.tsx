"use client";

import type { ReactNode } from "react";
import { PlayModal } from "@/game-engine/ui";
import type { Choice } from "../state";
import { board, optionsAt } from "../board";
import { cardById, describeCard } from "../library";
import { Deployment } from "./Arrakis";
import { CardArt, CardRow, ChoiceButton, ChoiceList, ContractTerms, type TableControls } from "./DuneCards";
import { ConflictDetails, WormNotice } from "./DuneBoard";
import { EffectIcons, ResourceIcon } from "./Resources";

export function ResolutionOrder({ controls }: { controls: TableControls }) {
  return <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2">
    <input type="checkbox" checked={controls.manual} onChange={event => controls.setManual(event.target.checked)} />
    {controls.language === "zh" ? "逐项结算" : "Choose effect order"}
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
        (zh?"获取情报，摸 1 张牌":"Gather intelligence and draw a card")}</p>
      {choice.intelligence && <p><ResourceIcon kind="spy" language={language}/> {choice.intelligence} · {zh?"获取情报，摸 1 张牌":"Gather intelligence and draw a card"}</p>}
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
      <CardRow controls={controls} cards={view.hand} title={zh?"剩余手牌":"Remaining hand"}/>
      {view.hand.map((id,index)=>{
        const face = cardById(id);
        return <div key={index} className="flex flex-wrap justify-between gap-1 border-b border-border pb-1">
          {face.name[language]}{face.reveal ? <EffectIcons effect={face.reveal} language={language}/> : "—"}
        </div>;
      })}
      <p>{zh?"牌面基础收益，条件效果按实际顺序结算。揭示后本轮不能再派遣特工。":"Printed effects resolve in order, subject to conditions. Revealing ends agent placements this round."}</p>
      <ResolutionOrder controls={controls}/>
    </>}
    <button type="button" className="shelf-button shelf-button-primary w-full" disabled={controls.disabled}
      data-testid="confirm-choice" onClick={confirm}>{choice.label[language]}</button>
  </Window>;
}

export function Orders({controls,location,choices,close}:{
  controls:TableControls;location:string;choices:Choice[];close:()=>void;
}) {
  const {language,view,myId} = controls;
  const zh = language==="zh";
  const place = board[location];
  const seat = view.players.find(player=>player.id===myId)!;
  const variants = new Map(optionsAt(view,seat,place));
  return <Window title={place.name[language]} close={close} closeLabel={zh?"取消":"Cancel"}>
    <div className="flex items-center justify-between gap-2">
      <p>{place.description[language]}</p>
      <button type="button" className="shelf-button min-h-11 shrink-0" onClick={()=>controls.inspect({kind:"location",id:location})}>
        {zh?"查看版图":"View tile"}
      </button>
    </div>
    {place.worms && <WormNotice controls={controls}/>}
    {view.spiceBonus[location]>0 && <p>{zh?"额外香料":"Bonus spice"} <ResourceIcon kind="spice" language={language} value={view.spiceBonus[location]}/></p>}
    <ResolutionOrder controls={controls}/>
    {choices.map((choice,index)=>{
      const card = cardById(choice.card!);
      const benefit = variants.get(choice.variant!);
      return <div key={index} className="flex items-center gap-3 border-t border-border pt-2">
        <button aria-label={card.name[language]} onClick={()=>controls.inspect({kind:"card",id:card.id})}>
          <CardArt card={card} language={language} className="aspect-[5/7] w-14"/>
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          {benefit && <EffectIcons effect={benefit.contract && !view.contracts.length && !view.personalContractAvailable
            ? {...benefit,contract:0,solari:2} : benefit} language={language}/>}
          {card.agent && <p className="text-xs"><EffectIcons effect={card.agent} language={language}/></p>}
          <ChoiceButton choice={choice} controls={controls} primary/>
        </div>
      </div>;
    })}
  </Window>;
}

export function Decision({controls,close,undo}:{controls:TableControls;close:()=>void;undo:ReactNode}) {
  const {view,language,myId} = controls;
  const zh = language==="zh";
  const seat = view.players.find(player=>player.id===myId)!;
  const deployments = [...new Set(view.legal.filter(c=>c.type==="deploy").map(c=>c.taskIndex))];
  const contracts = view.legal.filter(c=>c.type==="contract" && c.card);
  const purchases = view.legal.filter(c=>c.type==="buyCard");
  const others = view.legal.filter(c=> c.type!=="buyCard" && !contracts.includes(c) && c.type!=="deploy" &&
    !(c.type==="skip" && deployments.includes(c.taskIndex)));
  return <Window title={view.prompt[language]} close={close} closeLabel={zh?"查看棋桌":"View board"}>
    {(view.phase==="combat" || view.pendingChoice==="defend") && <ConflictDetails controls={controls}/>}
    {seat.revealed && view.phase==="actions" && <div className="flex items-center gap-4">
      <ResourceIcon kind="persuasion" language={language} value={seat.persuasion}/>
      <ResourceIcon kind="strength" language={language} value={seat.strength}/>
      <button className="shelf-button" onClick={()=>controls.inspect({kind:"market"})}>{zh?"查看牌列":"View market"}</button>
    </div>}
    {contracts.length>0 && <div className="grid gap-3 sm:grid-cols-2">
      {contracts.map((choice,index)=>{
        const face = cardById(choice.card!);
        return <div key={index} className="flex flex-col gap-2 rounded-lg border border-border bg-white p-3">
          <CardArt card={face} language={language} className="mx-auto aspect-[8/5] w-40"/>
          <span>{face.name[language]}</span>
          <ContractTerms card={face} language={language}/>
          <ChoiceButton controls={controls} choice={choice} primary/>
        </div>;
      })}
    </div>}
    {deployments.map(index=><Deployment key={index??"only"} controls={controls} taskIndex={index}/>)}
    {purchases.length>0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {purchases.map(choice=>{
        const face = cardById(choice.card!);
        return <button key={choice.slot} data-action="buyCard" type="button" disabled={controls.disabled}
          className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-border bg-white p-2 hover:border-accent"
          aria-label={choice.label[language]} onClick={()=>controls.submit(choice)}>
          <CardArt card={face} language={language} className="aspect-[5/7] w-full"/>
          <span className="text-xs font-bold">{face.name[language]}</span>
          <ResourceIcon kind="persuasion" language={language} value={choice.value}/>
        </button>;
      })}
    </div>}
    <ChoiceList controls={controls} choices={others} inspectCards/>
    {undo}
  </Window>;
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
