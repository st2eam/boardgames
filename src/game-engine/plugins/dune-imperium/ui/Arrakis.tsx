"use client";

import { useState } from "react";
import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";
import { activeLocations, posts, swordmasterPrice } from "../board";
import { accessNames, factions, text } from "../catalog";
import { cardById, describeEffect } from "../library";
import { CardArt, ChoiceButton, type TableControls } from "./DuneCards";
import "./arrakis.css";

type Point = [number, number];
const coordinates: Record<string, Point> = {
  sardaukar:[147,42], dutifulService:[147,109], heighliner:[147,191], deliverSupplies:[147,258],
  espionage:[147,340], secrets:[147,407], desertTactics:[147,489], fremkit:[147,556],
  highCouncil:[374,44], imperialPrivilege:[342,137], swordmaster:[512,137],
  assemblyHall:[694,44], gatherSupport:[694,137], shipping:[880,44], acceptContract:[880,137],
  spiceRefinery:[421,228], arrakeen:[616,228], imperialBasin:[837,228],
  researchStation:[360,338], deepDesert:[602,338], haggaBasin:[828,338], sietchTabr:[360,452], tueksSietch:[447,456],
};
const eyes: Record<string, Point> = {
  A:[248,75], B:[248,224], C:[248,373], D:[248,522], G:[536,67], E:[595,92], M:[978,91],
  F:[455,396], H:[443,282], I:[530,278], J:[938,273], K:[843,397], L:[615,397],
};
const position = ([x,y]: Point) => ({ left: x / 10 + "%", top: y / 6 + "%" });
const labels = {
  sardaukar: text("4香 → 4兵 1谋","4 spice → 4 troops + plot"), dutifulService: text("契约","Contract"),
  heighliner: text("5香 → 5兵","5 spice → 5 troops"), deliverSupplies: text("1水","1 water"),
  espionage: text("1香 → 1牌 1谍","1 spice → card + spy"), secrets: text("1谋 · 窃取","Intrigue + steal"),
  desertTactics: text("1水 → 1兵 销毁","1 water → troop + trash"), fremkit: text("摸1牌","Draw 1"),
  highCouncil: text("5金 → 议席","5 Solari → seat"), imperialPrivilege: text("皇帝2 · 3金 → 召回","Emp 2 · 3 Solari → recall"),
  swordmaster: text("金 → 特工"," Solari → agent"), assemblyHall: text("1谋 · 揭示+1","Intrigue · Reveal +1"),
  gatherSupport: text("2兵 · 可购水","2 troops · buy water"), shipping: text("公会2 · 3香 → 5金 ↑","Guild 2 · 3 spice → 5 ↑"),
  acceptContract: text("摸1牌 · 契约","Card + contract"), arrakeen: text("1兵 1牌","Troop + draw"),
  spiceRefinery: text("2金 / 1香换4金","2 or trade spice for 4"),
  imperialBasin: text("1香","1 spice"), researchStation: text("2水 → 2兵 2牌","2 water → 2 troops 2 cards"),
  deepDesert: text("3水 → 4香 / 2虫","3 water → 4 spice / 2 worms"), haggaBasin: text("1水 → 2香 / 1虫","1 water → 2 spice / worm"),
  tueksSietch: text("1香或摸1牌","1 spice or draw 1"),
  sietchTabr: text("弗雷曼2 · 水 钩 兵","Fremen 2 · water hooks"),
};

export function MarketRail({controls}: {controls: TableControls}) {
  const {view, language, inspect, submit} = controls;
  return <aside className="imperium-market" aria-label={language === "zh" ? "帝国牌列" : "Imperium row"}>
    {[...view.reserve,...view.market].map((id,index) => {
      const card = cardById(id);
      const slot = index < view.reserve.length ? view.market.length + index : index - view.reserve.length;
      const buy = view.legal.find(choice => choice.type === "buyCard" && choice.slot === slot);
      return <button key={index} type="button" title={card.name[language]} aria-label={card.name[language]}
        data-buy={!!buy} onClick={() => buy ? submit(buy) : inspect({kind:"card",id})}
        onContextMenu={event => { event.preventDefault(); inspect({kind:"card",id}); }}>
        <CardArt key={id} card={card} language={language} className="h-full w-full"/>
        <b>{card.cost}</b>
      </button>;
    })}
  </aside>;
}

export function Arrakis({controls, selected, choose}: {controls: TableControls; selected?: string; choose: (id: string, card?: string) => void}) {
  const {view, language, myId, inspect, name} = controls;
  const zh = language === "zh";
  const locations = activeLocations(view);
  const hasSietch = view.spiceBonus.tueksSietch !== undefined;
  const centerOf = (id: string): Point => hasSietch && id === "sietchTabr" ? [302,456] : coordinates[id];
  const [eye, setEye] = useState("");
  const [zoom, setZoom] = useState(false);
  const self = view.players.find(player => player.id === myId);
  const markers = (ids: string[]) => ids.map(id => <i className="house" key={id} data-house={view.players.findIndex(p => p.id === id)} title={name(id)}>{view.players.findIndex(p => p.id === id)+1}</i>);
  return <div className="arrakis-window">
    <button type="button" className="zoom-board" onClick={() => setZoom(!zoom)}>{zoom ? (zh ? "全图":"Fit") : (zh ? "放大":"Zoom")}</button>
    <div className="arrakis-map" data-testid="dune-map" data-zoom={zoom}>
      <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
        {locations.flatMap(place => place.posts.map(post => <line key={post + place.id} x1={eyes[post][0]} y1={eyes[post][1]}
          x2={centerOf(place.id)[0]} y2={centerOf(place.id)[1]} strokeWidth={eye === post ? 5 : 2}
          stroke={eye === post ? "var(--color-accent)" : "var(--color-table-cream)"}/>))}
      </svg>
      {factions.map((faction, index) => <section key={faction} className="influence" style={{top:index*24.8+1+"%"}}>
        <strong>{accessNames[faction][language]}</strong>
        {[6,5,4,3,2,1,0].map(level => <div key={level} data-award={level === 4 || level === 2}>
          {level}{markers(view.players.filter(player => player.influence[faction] === level).map(player => player.id))}
          {level === 4 && view.alliances[faction] && <span title={name(view.alliances[faction]!)}>⚑</span>}
        </div>)}
      </section>)}
      {locations.map(place => {
        const {id,access} = place;
        const sietchPair = hasSietch && (id === "tueksSietch" || id === "sietchTabr");
        const agents = view.occupants[id] ?? [];
        const open = view.legal.some(choice => choice.location === id && (!selected || choice.card === selected));
        const highlight = eye ? place.posts.includes(eye) : open;
        let benefit = labels[id as keyof typeof labels][language];
        if (id === "swordmaster") benefit = swordmasterPrice(view.players,self) + benefit;
        if (!view.contracts.length) benefit = benefit.replace("契约","2金").replace(/contract/i,"2 Solari");
        if (id === "highCouncil" && self?.council) benefit = zh ? "5金 → 2香 1谋 3兵":"5 → 2 spice, plot, 3 troops";
        return <button type="button" key={id} data-testid={"dune-location-"+id} data-access={access}
          className="destination" style={{
            ...position(centerOf(id)),
            width: sietchPair ? "13.2%" : undefined,
            backgroundImage: id === "tueksSietch" ? 'linear-gradient(#29150988, #291509dd), url("' + gameImageUrl("dune-imperium", "tueks-sietch.png") + '")' : undefined,
          }} data-open={highlight} data-muted={!highlight && !!(selected || eye)}
          title={place.description[language]} onClick={() => {setEye("");choose(id);}}
          onDragOver={event => event.preventDefault()} onDrop={event => {event.preventDefault();choose(id,event.dataTransfer.getData("text/plain"));}}>
          <b>{place.combat && "⚔ "}{place.name[language]}{view.commanders.includes(id) && " ♜"}</b>
          <span>{benefit}</span>
          {!!view.spiceBonus[id] && <strong className="bonus-spice" aria-label={(zh ? "额外香料 " : "Bonus spice ") + view.spiceBonus[id]}>+{view.spiceBonus[id]}</strong>}
          <span className="board-pieces" key={agents.join("/")}>{view.control[id] && <>⚑{markers([view.control[id]])}</>}{markers(agents)}</span>
          {open && <span className="sr-only">{zh ? "可选" : "Open"}</span>}
          {agents.length > 0 && <span className="sr-only">{zh ? "驻留 " : "Agents "}{agents.map(name).join(" · ")}</span>}
        </button>;
      })}
      {posts.map(post => {
        const occupants = view.players.filter(p => p.spies.includes(post));
        const options = view.legal.filter(choice => choice.type === "spy" && choice.target === post);
        return <button key={post} type="button" className="watch-post" style={position(eyes[post])} data-lit={!!options.length}
          aria-label={(zh ? "哨站 " : "Post ") + post} aria-pressed={eye === post}
          title={locations.filter(place => place.posts.includes(post)).map(place => place.name[language]).join(" / ")}
          onClick={() => options.length === 1 ? controls.submit(options[0]) : options.length ? inspect({kind:"actions"}) : setEye(eye === post ? "" : post)}>
          {occupants.length ? markers(occupants.map(p => p.id)) : "◉"}</button>;
      })}
      <div className="shield">{view.shieldWall ? (zh ? "◈ 护盾墙完好":"◈ Shield intact") : (zh ? "护盾墙已破坏":"Wall breached")}</div>
      <div className="public-contracts">
        {view.contracts.map((id,i) => <button type="button" key={i} onClick={() => inspect({kind:"card",id})}>{cardById(id).name[language]}</button>)}
      </div>
      <button type="button" className="conflict-arena" onClick={() => inspect({kind:"conflict"})}>
        <strong>{view.conflict.symbol}　{view.conflict.name[language]}　·　{view.round}/10</strong>
        <span className="grid grid-cols-2 gap-1">
          {view.players.map(p => <span key={p.id} className="flex items-center gap-1">{markers([p.id])}<b key={p.strength}>⚔ {p.strength}</b> · {p.deployed + p.deployedCommanders}{zh ? "兵":"T"} {p.sandworms ? "×2" : ""}</span>)}
        </span>
        <span className="prizes">{view.conflict.rewards.map((reward,index) => <span key={index}>{index+1}　{describeEffect(reward,language)}</span>)}</span>
      </button>
    </div>
  </div>;
}

export function Deployment({controls}: {controls: TableControls}) {
  const {view, language, myId} = controls;
  const [count,setCount] = useState(0);
  const [command,setCommand] = useState(0);
  const available = view.legal.filter(choice => choice.type === "deploy");
  const choices = available.filter(choice => Number(choice.target) === command);
  const max = Math.max(0,...choices.map(choice => choice.value!));
  const troops = Math.min(count,max);
  const action = choices.find(choice => choice.value === troops);
  const self = view.players.find(player => player.id === myId)!;
  const strength = (self.deployed + self.deployedCommanders + troops + command)*2 + self.sandworms*3 + self.swords + self.battleAgent;
  const participating = !!(troops + command || self.strength);
  const rivals = view.players.filter(player => player !== self && player.strength);
  const tied = rivals.some(player => player.strength === strength);
  const rank = 1 + rivals.filter(player => player.strength > strength).length;
  const zh = language === "zh";
  return <div className="deployment">
    {zh ? "部队" : "Troops"}
    <button disabled={!troops} onClick={() => setCount(troops-1)}>−</button>{troops}
    <button disabled={troops === max} onClick={() => setCount(troops+1)}>+</button>
    <button onClick={() => setCount(max)}>{zh ? "全派" : "Max"}</button>
    {available.some(option => Number(option.target)) && <select aria-label={zh ? "指挥官" : "Commanders"} value={command} onChange={event => setCommand(Number(event.target.value))}>
      {[...new Set([0,...available.map(option => Number(option.target))])].map(n => <option key={n} value={n}>{zh ? "指挥官 " : "Commanders "}{n}</option>)}
    </select>}
    <strong>⚔ {participating ? strength : 0} · {participating ? (tied ? (zh ? "并列 " : "Tie ") : "") + "#" + rank : "—"} {self.sandworms ? "×2" : ""}</strong>
    {action && <ChoiceButton controls={controls} choice={action} primary/>}
    {view.legal.filter(choice => choice.type === "skip" && choice.taskIndex === available[0]?.taskIndex).map((choice,index) =>
      <button key={index} onClick={() => controls.submit(choice)}>{zh ? "保留" : "Keep"}</button>)}
  </div>;
}
