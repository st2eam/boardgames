"use client";

import { useState } from "react";
import { EffectIcons, ResourceIcon } from "./Resources";
import { locationArtwork } from "./locationArtwork";
import { activeLocations, posts, spaceBenefits, type Location } from "../board";
import { accessNames, factions } from "../catalog";
import { cardById } from "../library";
import { CardArt, ChoiceButton, type TableControls } from "./DuneCards";
import "./arrakis.css";
import "./interaction.css";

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
function Benefits({place,controls}:{place:Location;controls:TableControls}) {
  const {view, language, myId} = controls;
  const seat = view.players.find(player=>player.id===myId) ?? view.players[0];
  const [[,base]] = spaceBenefits(view,seat,place);
  const benefit = {...base};
  if (benefit.contract && !view.contracts.length && !view.personalContractAvailable) {
    delete benefit.contract;
    benefit.solari = 2;
  }
  return <span className="benefit">
    <EffectIcons effect={benefit} language={language}/>
    {place.id === "swordmaster" && <ResourceIcon kind="agents" language={language}/>}
    {place.id === "highCouncil" && !seat.council && <ResourceIcon kind="council" language={language}/>}
    {place.id === "sietchTabr" && <ResourceIcon kind="hooks" language={language}/>}
    {place.id === "tueksSietch" && <> / <ResourceIcon kind="draw" language={language}/></>}
    {place.id === "spiceRefinery" && <> / <ResourceIcon kind="solari" value={4} language={language}/></>}
    {place.worms && <> / <span className="worm-option" data-blocked={!!view.conflict.location && view.shieldWall && seat.leader!=="193"}>
      <ResourceIcon kind="sandworm" language={language} value={place.worms}/></span></>}
  </span>;
}

export function MarketRail({controls}: {controls: TableControls}) {
  const {view, language, inspect, submit} = controls;
  const [preview, setPreview] = useState<string>();
  const cards = [...view.reserve,...view.market];
  return <><aside className="imperium-market" aria-label={language === "zh" ? "帝国牌列" : "Imperium row"}>
    {cards.map((id,index) => {
      const card = cardById(id);
      const slot = index < view.reserve.length ? view.market.length + index : index - view.reserve.length;
      const buy = view.legal.find(choice => choice.type === "buyCard" && choice.slot === slot);
      return <button key={index} type="button" aria-label={card.name[language]}
        onPointerEnter={event => { if (event.pointerType==="mouse") setPreview(id); }}
        onPointerLeave={()=>setPreview(undefined)}
        onFocus={event=>{ if (event.currentTarget.matches(":focus-visible")) setPreview(id); }}
        onBlur={()=>setPreview(undefined)}
        data-buy={!!buy} onClick={() => {setPreview(undefined); if (buy) submit(buy); else inspect({kind:"card",id});}}
        onContextMenu={event => { event.preventDefault(); inspect({kind:"card",id}); }}>
        <CardArt key={id} card={card} language={language} className="h-full w-full"/>
        <b>{card.cost}</b>
      </button>;
    })}
  </aside>
    {preview && cards.includes(preview) && <div aria-hidden="true" className="market-preview">
      <CardArt card={cardById(preview)} language={language} className="aspect-[5/7] w-full"/>
      {cardById(preview).name[language]}
    </div>}
  </>;
}

export function Arrakis({controls, selected, choose}: {controls: TableControls; selected?: string; choose: (id: string, card?: string) => void}) {
  const {view, language, inspect, name} = controls;
  const zh = language === "zh";
  const locations = activeLocations(view);
  const hasSietch = view.spiceBonus.tueksSietch !== undefined;
  const centerOf = (id: string): Point => hasSietch && id === "sietchTabr" ? [302,456] : coordinates[id];
  const [eye, setEye] = useState("");
  const [hoverPost,setHoverPost] = useState("");
  const connected = hoverPost || eye;
  const [zoom, setZoom] = useState(false);
  const protectedConflict = view.shieldWall && !!view.conflict.location;
  const markers = (ids: string[]) => ids.map(id => <i className="house" key={id} data-house={view.players.findIndex(p => p.id === id)} title={name(id)}>{view.players.findIndex(p => p.id === id)+1}</i>);
  return <div className="arrakis-window">
    <button type="button" className="zoom-board" onClick={() => setZoom(!zoom)}>{zoom ? (zh ? "全图":"Fit") : (zh ? "放大":"Zoom")}</button>
    <div className="arrakis-map" data-testid="dune-map" data-zoom={zoom}>
      <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
        {locations.flatMap(place => place.posts.map(post => <line key={post + place.id} x1={eyes[post][0]} y1={eyes[post][1]}
          x2={centerOf(place.id)[0]} y2={centerOf(place.id)[1]} strokeWidth={connected === post ? 5 : 2}
          stroke={connected === post ? "var(--color-accent)" : "var(--color-table-cream)"}/>))}
        <g className="wall" data-intact={view.shieldWall} aria-hidden="true">
          <path d="M336 246L358 265H900L922 246" strokeWidth="13" stroke="var(--color-primary-dark)" fill="none"/>
          <path d="M336 246L358 265H900L922 246" strokeWidth="9" strokeDasharray="17 2" stroke="var(--color-amber-200)" fill="none"/>
          <path d="M358 265H900" strokeWidth="3" stroke="var(--color-amber-700)"/>
        </g>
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
        const open = view.legal.some(choice => choice.type === "sendAgent" && choice.location === id && (!selected || choice.card === selected));
        const highlight = selected ? open : connected ? place.posts.includes(connected) : open;
        const protectedSpace = place.control && view.shieldWall && view.conflict.location === id;
        return <button type="button" key={id} data-testid={"dune-location-"+id} data-access={access}
          className="destination" style={{
            ...position(centerOf(id)),
            width: sietchPair ? "13.2%" : undefined,
          }} data-protected={protectedSpace} data-open={highlight} data-muted={!highlight && !!(selected || connected)}
          title={place.description[language]} onClick={() => {setEye("");choose(id);}}
          onDragOver={event => {
            if (open && selected) {event.preventDefault(); event.dataTransfer.dropEffect="move";}
          }}
          onDrop={event => {
            event.preventDefault();
            if (open && selected && view.hand.includes(selected) && event.dataTransfer.getData("text/plain")===selected) choose(id,selected);
          }}>
          <span className="location-window" aria-hidden="true" data-scene={place.combat}>
            <span style={locationArtwork(id).windowStyle}/>
          </span>
          <b>
            {place.combat && <ResourceIcon kind="strength" language={language}/>}
            {!zh && id === "swordmaster" ? <>Sword<wbr/>master</> : place.name[language]}
            {view.commanders.includes(id) && <ResourceIcon kind="commanders" language={language}/>}
          </b>
          <Benefits place={place} controls={controls}/>
          {!!view.spiceBonus[id] && <strong className="bonus-spice" aria-label={(zh ? "额外香料 " : "Bonus spice ") + view.spiceBonus[id]}>+<ResourceIcon kind="spice" language={language} value={view.spiceBonus[id]}/></strong>}
          <span className="board-pieces" key={agents.join("/")}>{view.control[id] && <>⚑{markers([view.control[id]])}</>}{markers(agents)}</span>
          {open && <span className="sr-only">{zh ? "可选" : "Open"}</span>}
          {agents.length > 0 && <span className="sr-only">{zh ? "驻留 " : "Agents "}{agents.map(name).join(" · ")}</span>}
        </button>;
      })}
      {posts.map(post => {
        const occupants = view.players.filter(p => p.spies.includes(post));
        const options = view.legal.filter(choice => choice.type === "spy" && choice.target === post);
        return <button key={post} type="button" className="watch-post" style={position(eyes[post])} data-lit={!!options.length} data-recall={view.legal.some(move => move.type==="sendAgent" && (!selected || selected===move.card) && (move.target===post || move.intelligence===post))}
          aria-label={(zh ? "哨站 " : "Post ") + post + " " + occupants.map(p=>name(p.id)).join(" · ")} aria-pressed={eye === post}
          onPointerEnter={event=>{if (event.pointerType==="mouse") setHoverPost(post);}}
          onPointerLeave={()=>setHoverPost("")}
          onFocus={event=>{if (event.currentTarget.matches(":focus-visible")) setHoverPost(post);}}
          onBlur={()=>setHoverPost("")}
          title={locations.filter(place => place.posts.includes(post)).map(place => place.name[language]).join(" / ")}
          onClick={() => options.length === 1 ? controls.submit(options[0]) : options.length ? inspect({kind:"actions"}) : setEye(eye === post ? "" : post)}>
          {occupants.length ? markers(occupants.map(p => p.id)) : <><ResourceIcon kind="spy" language={language}/>{post}</>}</button>;
      })}
      <button type="button" data-testid="shield-wall" className="shield" data-active={protectedConflict} onClick={() => inspect({kind:"conflict"})}>
        {view.shieldWall ? (protectedConflict ? (zh ? "盾墙 · 禁止召唤沙虫" : "Shield Wall · No worms") :
          (zh ? "盾墙完好" : "Shield Wall intact")) : (zh ? "盾墙已摧毁" : "Wall breached")}
      </button>
      <div className="public-contracts">
        {view.contracts.map((id,i) => <button type="button" key={i} onClick={() => inspect({kind:"card",id})}>
          <CardArt card={cardById(id)} language={language} className="mx-auto aspect-[8/5]"/>
          <span className="block truncate">{cardById(id).name[language]}</span></button>)}
      </div>
      <button type="button" className="conflict-arena" onClick={() => inspect({kind:"conflict"})}>
        <strong>{view.conflict.symbol}　{view.conflict.name[language]}　·　{view.round}/10</strong>
        <span className="battle-grid grid grid-cols-2 gap-1">
          {[...view.players].sort((a,b)=>b.strength-a.strength).map(p => <span key={p.id} className="flex items-center gap-1">
            <span className="battle-rank">{p.strength ? "#" + (1+view.players.filter(player=>player.strength>p.strength).length) : "—"}</span>
            {markers([p.id])}<span className="battle-name truncate">{name(p.id)}</span><ResourceIcon kind="strength" language={language} value={p.strength}/>
            <ResourceIcon kind="troops" language={language} value={p.deployed+p.deployedCommanders}/>
            {!!p.sandworms && <><ResourceIcon kind="sandworm" language={language} value={p.sandworms}/>×2</>}
          </span>)}
        </span>
        <span className="prizes">{view.conflict.rewards.map((reward,index) => <span key={index}>{index+1}　<EffectIcons effect={reward} language={language}/></span>)}</span>
      </button>
    </div>
  </div>;
}

export function Deployment({controls,taskIndex}: {controls: TableControls;taskIndex?:number}) {
  const {view, language, myId} = controls;
  const [count,setCount] = useState(0);
  const [command,setCommand] = useState(0);
  const available = view.legal.filter(choice => choice.type === "deploy" && choice.taskIndex===taskIndex);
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
    {available.some(option => Number(option.target)) && <>
      <ResourceIcon kind="commanders" language={language}/>
      <button aria-label={zh ? "减少指挥官":"Remove commander"} disabled={!command} onClick={()=>setCommand(command-1)}>−</button>{command}
      <button aria-label={zh ? "增加指挥官":"Add commander"} disabled={!available.some(choice=>Number(choice.target)===command+1)}
        onClick={()=>setCommand(command+1)}>+</button>
    </>}
    <strong aria-live="polite"><ResourceIcon kind="strength" language={language} value={participating ? strength : 0}/> · {participating ? (tied ? (zh ? "并列 " : "Tie ") : "") + "#" + rank : "—"} {self.sandworms ? "×2" : ""}</strong>
    {action && <ChoiceButton controls={controls} choice={action} primary/>}
    {view.legal.filter(choice => choice.type === "skip" && choice.taskIndex === available[0]?.taskIndex).map((choice,index) =>
      <button key={index} onClick={() => controls.submit(choice)}>{zh ? "保留" : "Keep"}</button>)}
  </div>;
}
