"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PlayModal } from "@/game-engine/ui";
import { marketOffers } from "./marketOffers";
import { Portrait } from "./Portrait";
import { unavailableLocation } from "./DuneBoard";
import { conflictStandings } from "../combat";
import { AgentToken, EffectIcons, ResourceIcon } from "./Resources";
import { ShieldWall } from "./ShieldWall";
import { locationArtwork } from "./locationArtwork";
import { activeLocations, board, canPay, posts, spaceBenefits, type Location } from "../board";
import { accessNames, factions, type Effect } from "../catalog";
import { cardById } from "../library";
import type { Choice } from "../state";
import { CardArt, type TableControls } from "./DuneCards";
import "./arrakis.css";
import "./interaction.css";

type Point = [number, number];
const coordinates: Record<string, Point> = {
  sardaukar:[147,42], dutifulService:[147,109], heighliner:[147,191], deliverSupplies:[147,258],
  espionage:[147,340], secrets:[147,407], desertTactics:[147,489], fremkit:[147,556],
  highCouncil:[371,44], imperialPrivilege:[337,137], swordmaster:[493,137],
  assemblyHall:[650,44], gatherSupport:[650,137], shipping:[807,44], acceptContract:[807,137],
  spiceRefinery:[421,228], arrakeen:[616,228], imperialBasin:[837,228],
  researchStation:[360,338], deepDesert:[602,338], haggaBasin:[828,338], sietchTabr:[360,452], tueksSietch:[447,456],
};
const eyes: Record<string, Point> = {
  A:[248,75], B:[248,224], C:[248,373], D:[248,522], G:[502,67], E:[571,92], M:[889,91],
  F:[455,396], H:[443,282], I:[530,278], J:[938,273], K:[843,397], L:[615,397],
};
const position = ([x,y]: Point) => ({ left: x / 10 + "%", top: y / 6 + "%" });

const influenceRewards = {
  emperor: {troops:2}, guild: {solari:3}, sisterhood: {intrigue:1}, fremen: {water:1},
};

function Benefits({place,controls}:{place:Location;controls:TableControls}) {
  const {view, language, myId} = controls;
  const seat = view.players.find(player=>player.id===myId) ?? view.players[0];
  const variants = Object.fromEntries(spaceBenefits(view,seat,place));
  const benefit: Effect = {...(variants.normal ?? variants.spice)};
  const cost: Effect = {};
  for (const key of ["water","spice","solari"] as const) {
    if ((benefit[key] ?? 0) < 0) {
      cost[key] = benefit[key];
      delete benefit[key];
    }
  }
  if (benefit.contract && !view.contracts.length && !view.personalContractAvailable) {
    delete benefit.contract;
    benefit.solari = 2;
  }
  // Show the permanent seat and the conditional Assembly Hall bonus separately
  // from instant rewards. Neither modifies the persuasion pool on dispatch.
  const council = place.id === "highCouncil" && !seat.council;
  const delayed = council ? 2 : place.id === "assemblyHall" ? 1 : 0;
  const zh = language === "zh";
  // Gather Support always recruits two. Its paid alternative adds water.
  const other = variants.water
    ? { solari: variants.water.solari, water: variants.water.water }
    : variants.refine ?? variants.draw;
  const locked = !seat.hooks ? (zh ? "需要制造者钩" : "Requires Maker hooks") :
    !variants.worms ? (zh ? "盾墙保护中" : "Shield Wall active") : undefined;
  const threshold = place.threshold;
  return <>
    <span className="space-access">
      <ResourceIcon kind={place.access} language={language}/>
      {Object.keys(cost).length>0 && <span data-missing={!canPay(seat,cost)}>
        <EffectIcons effect={cost} language={language}/>
      </span>}
    </span>
    <span className="benefit">
      {threshold && <span className="space-threshold" title={zh?"影响力要求":"Influence required"}>
        <ResourceIcon kind={threshold} language={language} value={2}/>
      </span>}
      <EffectIcons effect={benefit} language={language}/>
      {place.id === "swordmaster" && <ResourceIcon kind="agents" language={language}/>}
      {council && <ResourceIcon kind="council" language={language}/>}
      {delayed>0 && <span title={place.description[language]} className="reveal-bonus">
        <ResourceIcon kind="persuasion" language={language} value={delayed} signed/>
      </span>}
      {place.id === "sietchTabr" && <ResourceIcon kind="hooks" language={language}/>}
      {other && <span className="space-alternative" data-missing={!canPay(seat,other)}>
        {variants.water ? "+" : zh?"或":"or"} <EffectIcons effect={other} language={language}/>
      </span>}
      {place.worms && <>{zh?"或":"or"} <span className="worm-option" title={locked} data-blocked={!!locked}>
        <ResourceIcon kind="hooks" language={language}/><ResourceIcon kind="sandworm" language={language} value={place.worms}/>
        {locked && <span className="sr-only">{locked}</span>}
      </span></>}
    </span>
  </>;
}

function SupplySections({ controls, bloodlines, technology }: {
  controls: TableControls;
  bloodlines: boolean;
  technology: boolean;
}) {
  const { view, language, inspect } = controls;
  const zh = language === "zh";
  const commanderNames = view.commanders
    .map(id => board[id]?.name[language])
    .filter((value): value is string => Boolean(value));
  return <>
    {bloodlines && <section className="expansion-supply-section" data-expansion-section="bloodlines">
      <h3><ResourceIcon kind="commanders" language={language}/>{zh ? "萨多卡指挥官" : "Sardaukar commanders"} · {view.commanders.length}</h3>
      <p className="expansion-supply-locations">{commanderNames.length ? commanderNames.join(" · ") : (zh ? "供应区已空" : "Supply is empty")}</p>
      {!view.skills.length && <p>{zh?"技能已耗尽":"Skills depleted"}</p>}
      {view.skills.length > 0 && <div className="expansion-supply-cards" aria-label={zh ? "公开技能" : "Available skills"}>
        {view.skills.map((id, index) => <button type="button" key={`${id}-${index}`} className="expansion-supply-card"
          aria-label={cardById(id).name[language]} onClick={() => inspect({ kind: "card", id })}>
          <CardArt card={cardById(id)} language={language} className="aspect-[3/2] w-full" />
        </button>)}
      </div>}
    </section>}
    {technology && <section className="expansion-supply-section" data-expansion-section="technology">
      <h3>{zh ? "伊克斯技术" : "Ix technology"}</h3>
      <div className="expansion-supply-cards" aria-label={zh ? "公开技术" : "Available technologies"}>
        {(view.technologySlots ?? []).map((id, index) => id ? <button type="button" key={`${id}-${index}`} className="expansion-supply-card"
          aria-label={cardById(id).name[language]} onClick={() => inspect({ kind: "card", id })}>
          <CardArt card={cardById(id)} language={language} className="aspect-[3/2] w-full" />
        </button> : <span key={`empty-${index}`} className="expansion-supply-empty" aria-label={zh ? "空技术叠" : "Empty technology stack"}>—</span>)}
      </div>
    </section>}
  </>;
}

function ExpansionSupply({ controls, onOpen, testId }: {
  controls: TableControls;
  onOpen: () => void;
  testId: string;
}) {
  const { view, language } = controls;
  const zh = language === "zh";
  const bloodlines = view.enabledExpansions.includes("bloodlines");
  const technology = view.enabledExpansions.includes("technology");
  if (!bloodlines && !technology) return null;
  const title = zh ? "血脉永续供应区" : "Bloodlines supply";
  const count = `${bloodlines ? `${view.commanders.length} · ${view.skills.length}` : ""}${technology ? " · Ix" : ""}`;
  return <div className="expansion-supply">
    <button type="button" className="expansion-supply-trigger" data-testid={testId === "dune-expansion-supply" ? "dune-expansion-supply-trigger" : "dune-expansion-supply-mobile-trigger"} aria-haspopup="dialog" aria-label={title}
      onClick={onOpen}>
      <ResourceIcon kind="commanders" language={language}/>
      <span>{zh ? "血脉永续" : "Bloodlines"}</span>
      <small>{count}</small>
    </button>
    <section className="expansion-supply-panel" data-testid={testId} aria-label={title}>
      <header><h3>{title}</h3><small>{count}</small></header>
      <div className="expansion-supply-body"><SupplySections controls={controls} bloodlines={bloodlines} technology={technology}/></div>
    </section>
  </div>;
}

function PublicServicePanel({ controls, mobile, onOpenSupply }: {
  controls: TableControls;
  mobile: boolean;
  onOpenSupply: () => void;
}) {
  const { view, language, inspect } = controls;
  const zh = language === "zh";
  const bloodlines = view.enabledExpansions.includes("bloodlines");
  const technology = view.enabledExpansions.includes("technology");
  const hasContracts = view.enabledExpansions.includes("choam");
  const hasExpansion = bloodlines || technology;
  if (!hasContracts && !hasExpansion) return null;
  return <aside className={`dune-public-panel ${mobile ? "dune-public-panel-mobile" : "dune-public-panel-desktop"}`}
    data-testid={mobile ? "dune-public-panel-mobile" : "dune-public-panel"}
    data-contracts={hasContracts ? "true" : "false"} data-expansion={hasExpansion ? "true" : "false"}>
    {hasContracts && <div className="public-contracts" aria-label={zh ? "公共契约" : "Public contracts"}>
      <button type="button" className="contract-count" aria-haspopup="dialog"
        aria-label={(zh ? "查看公共契约 " : "View available contracts ") + view.contracts.length}
        onClick={() => inspect({ kind: "market" })}>
        {!mobile && (view.contracts.length ? (zh?"契约":"Pacts") : (zh?"耗尽":"Empty"))}<ResourceIcon kind="contract" language={language} value={view.contracts.length}/>
      </button>
      {view.contracts.map((id, i) => <button type="button" key={i} aria-label={cardById(id).name[language]} title={cardById(id).name[language]}
        onClick={() => inspect({ kind: "card", id })}>
        <CardArt card={cardById(id)} language={language} mode="compact" className="mx-auto aspect-[8/5]"/>
      </button>)}
    </div>}
    {hasExpansion && <ExpansionSupply controls={controls} onOpen={onOpenSupply}
      testId={mobile ? "dune-expansion-supply-mobile" : "dune-expansion-supply"}/>}
  </aside>;
}

export function MarketRail({controls}: {controls: TableControls}) {
  const {view, language, inspect, submit} = controls;
  const [preview, setPreview] = useState<string>();
  const player = view.players.find(seat => seat.id === controls.myId);
  const [collapsed,toggle]=useState(false);
  const zh=language==="zh";
  const offers=marketOffers(view);
  const power=view.persuasionOnReveal ?? player?.persuasion ?? 0;
  const reserve=offers.filter(item=>item.reserve);
  const market=offers.filter(item=>!item.reserve);
  const tile=({id,slot,buy,price,held}:typeof offers[number])=>{
    const card=cardById(id);
    return <button key={slot+"-"+id} type="button" aria-label={card.name[language]} data-slot={slot}
        onPointerEnter={event => { if (event.pointerType==="mouse") setPreview(id); }}
        onPointerLeave={()=>setPreview(undefined)}
        onFocus={event=>{ if (event.currentTarget.matches(":focus-visible")) setPreview(id); }}
        onBlur={()=>setPreview(undefined)}
        data-affordable={power>=price} data-buy={!!buy}
        onClick={() => {setPreview(undefined); if (buy) submit(buy); else inspect({kind:"card",id});}}
        onContextMenu={event => { event.preventDefault(); inspect({kind:"card",id}); }}>
        <CardArt card={card} price={price} language={language} mode="compact" className="aspect-[5/7]"/>
        <span className="offer-name">{held && (zh?"预留 · ":"Held · ")}{card.name[language]}</span>
        <b>◆ {price}</b>
      </button>;
  };
  return <><aside className="imperium-market" aria-label={zh?"帝国牌列":"Imperium row"} data-collapsed={collapsed}>
    <header>{zh?"帝国牌市":"Imperium row"}
      <ResourceIcon kind="persuasion" value={power} language={language}/>
      <button type="button" className="toggle-market" aria-expanded={!collapsed} onClick={()=>toggle(!collapsed)}>
        {collapsed ? (zh?"展开":"Expand") : (zh?"收起":"Collapse")}</button>
    </header>
    {!collapsed && <>
      <h3>{zh?"常备牌":"Reserve"}</h3>
      <div className="reserve-offers">{reserve.length ? reserve.map(tile) : (zh?"售罄":"Sold out")}</div>
      <h3>{zh?"公共牌列":"Market"}</h3>
      <div className="row-offers" data-many={market.length>6}>
        {market.length ? market.map(tile) : (zh?"售罄":"Sold out")}
      </div>
    </>}
  </aside>
    {!collapsed && preview && offers.some(item=>item.id===preview) && <div aria-hidden="true" className="market-preview">
      <CardArt card={cardById(preview)} language={language} mode="large" className="aspect-[5/7] w-full"/>
    </div>}
  </>;
}

export function Arrakis({controls, selected, destination, deployment, choose}: {destination?: string; deployment?: DeploymentPlan; controls: TableControls; selected?: string; choose: (id: string, card?: string) => void}) {
  const {view, language, inspect, name} = controls;
  const zh = language === "zh";
  const locations = activeLocations(view);
  const ownSeat = view.players.findIndex(player => player.id === controls.myId);
  const active = destination ?? view.lastLocation;
  const hasSietch = view.spiceBonus.tueksSietch !== undefined;
  const centerOf = (id: string): Point => hasSietch && id === "sietchTabr" ? [302,456] : coordinates[id];
  const [eye, setEye] = useState("");
  const [hoverPost,setHoverPost] = useState("");
  const connected = hoverPost || eye;
  const [zoom, setZoom] = useState(false);
  const [supplyOpen, setSupplyOpen] = useState(false);
  const hasContracts = view.enabledExpansions.includes("choam");
  const hasExpansion = view.enabledExpansions.includes("bloodlines") || view.enabledExpansions.includes("technology");
  const hasPublicService = hasContracts || hasExpansion;
  const supplyTitle = zh ? "血脉永续供应区" : "Bloodlines supply";
  const markers = (ids: string[]) => ids.map(id => <i className="house" key={id} data-house={view.players.findIndex(p => p.id === id)} title={name(id)}>{view.players.findIndex(p => p.id === id)+1}</i>);
  return <div className="arrakis-window" data-service={hasPublicService ? "true" : "false"}
    data-contracts={hasContracts ? "true" : "false"} data-expansion={hasExpansion ? "true" : "false"}>
    {hasPublicService && <PublicServicePanel controls={controls} mobile onOpenSupply={() => setSupplyOpen(true)}/>}
    <div className="arrakis-map-region">
      <button type="button" className="zoom-board" aria-pressed={zoom}
        aria-label={zoom ? (zh ? "全图":"Fit") : (zh ? "放大":"Zoom")} onClick={() => setZoom(!zoom)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" strokeWidth="2" fill="none">
          <circle cx="10" cy="10" r="7"/>
          <path d="m15 15 7 7M6 10h8"/>
          {!zoom && <path d="M10 6v8"/>}
        </svg>
      </button>
      <div className="arrakis-map" data-testid="dune-map" data-zoom={zoom}>
      <ShieldWall controls={controls} />
      <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
        {locations.flatMap(place => place.posts.map(post => {
          const [x,y] = eyes[post];
          const [tx,ty] = centerOf(place.id);
          const spy = view.players.findIndex(seat => seat.spies.includes(post));
          const line = connected === post;
          return <path key={post+place.id} data-house={spy} fill="none" strokeLinejoin="round"
            d={`M${x} ${y} L${x+(tx-x)*.18} ${y} L${x+(tx-x)*.5} ${ty} H${tx}`}
            opacity={line||spy>=0 ? 1 : .62} strokeWidth={line ? 5 : 3}
            stroke={line ? "var(--ready)" : spy>=0 ? "var(--house)" : "var(--color-table-cream)"}/>;
        }))}
      </svg>
      {factions.map((faction, index) => <section key={faction} className="influence" data-access={faction} style={{top:index*24.8+1.5+"%"}}>
        <strong title={accessNames[faction][language]}>
          <ResourceIcon kind={faction} language={language}/>
          <span>{accessNames[faction][language]}</span>
          {view.alliances[faction] && <span className="alliance-holder" title={(zh?"同盟 · ":"Alliance · ") + name(view.alliances[faction]!)}>
            {markers([view.alliances[faction]!])}
          </span>}
        </strong>
        {[6,5,4,3,2,1,0].map(level => <div key={level} data-award={level === 4 || level === 2}>
          <span>{level}</span>
          {markers(view.players.filter(player => player.influence[faction] === level).map(player => player.id))}
          {(level === 4 || level === 2) && <span className="influence-reward">
            <EffectIcons effect={level===2 ? {points:1} : influenceRewards[faction]} language={language}/>
          </span>}
        </div>)}
      </section>)}
      {locations.map(place => {
        const {id,access} = place;
        const sietchPair = hasSietch && (id === "tueksSietch" || id === "sietchTabr");
        const agents = view.occupants[id] ?? [];
        const open = view.legal.some(choice => choice.type === "sendAgent" && choice.location === id && (!selected || choice.card === selected));
        const highlight = connected ? place.posts.includes(connected) && (!selected || open) : open;
        const preview = destination===id && !!selected && open && ownSeat >= 0;
        const count = agents.length + Number(preview);
        const protectedSpace = place.control && view.shieldWall && view.conflict.location === id;
        const hint = !open && selected ? unavailableLocation(id,controls)[language] : undefined;
        return <button type="button" key={id} data-testid={"dune-location-"+id} data-access={access}
          className="destination" data-narrow={sietchPair} data-pieces={count} data-preview={preview} data-selected={!!selected} style={{
            ...position(centerOf(id)),
            width: sietchPair ? "13.2%" : centerOf(id)[1] < 150 && centerOf(id)[0] > 250 ? (id === "highCouncil" ? "21%" : "14%") : undefined,
          }} data-active={active === id} data-occupied={!!agents.length} data-protected={protectedSpace} data-open={open} data-highlight={highlight} data-muted={!highlight && !!(selected || connected)}
          title={hint ? undefined : place.name[language]+" · "+place.description[language]}
          onFocus={e=>{if(e.currentTarget.matches(":focus-visible")) controls.aim(id);}} onBlur={()=>controls.aim()}
          onPointerEnter={e=>{if(e.pointerType==="mouse") controls.aim(id);}} onPointerLeave={()=>controls.aim()}
          aria-describedby={hint ? "dune-hint-"+id : undefined} onClick={() => {setEye("");choose(id);}}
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
          {view.control[id] && <span className="space-control">⚑{markers([view.control[id]])}</span>}
          {count>0 && <span className="board-pieces" aria-hidden="true">
            {agents.map(agent => <AgentToken key={agent} seat={view.players.findIndex(p => p.id === agent)}/>)}
            {preview && <AgentToken seat={ownSeat} state="preview"/>}
          </span>}
          {preview && <span className="sr-only">{zh ? "派遣预览" : "Preview"}</span>}
          {hint && <span id={"dune-hint-"+id} className="space-hint">{hint}</span>}
          {open && <span className="sr-only">{zh ? "可选" : "Open"}</span>}
          {agents.length > 0 && <span className="sr-only">{zh ? "驻留 " : "Agents "}{agents.map(name).join(" · ")}</span>}
        </button>;
      })}
      {posts.map(post => {
        const occupants = view.players.filter(p => p.spies.includes(post));
        const options = view.legal.filter(choice => choice.type === "spy" && choice.target === post);
        return <button key={post} type="button" className="watch-post" data-house={view.players.findIndex(p => p.spies.includes(post))} data-spies={occupants.length} style={position(eyes[post])} data-lit={!!options.length} data-recall={view.legal.some(move => move.type==="sendAgent" && (!selected || selected===move.card) && (move.target===post || move.intelligence===post))}
          aria-label={(zh ? "哨站 " : "Post ") + post + " " + occupants.map(p=>name(p.id)).join(" · ")} aria-pressed={eye === post}
          onPointerEnter={event=>{if (event.pointerType==="mouse") setHoverPost(post);}}
          onPointerLeave={()=>setHoverPost("")}
          onFocus={event=>{if (event.currentTarget.matches(":focus-visible")) setHoverPost(post);}}
          onBlur={()=>setHoverPost("")}
          title={locations.filter(place => place.posts.includes(post)).map(place => place.name[language]).join(" / ")}
          onClick={() => options.length === 1 ? controls.submit(options[0]) : options.length ? inspect({kind:"actions"}) : setEye(eye === post ? "" : post)}>
          <ResourceIcon kind="spy" language={language}/>
          {occupants.length ? markers(occupants.map(p => p.id)) : <span>{post}</span>}</button>;
      })}
      <Battlefield key={deployment ? "deploy" : "report"} controls={controls} deployment={deployment}/>
      </div>
    </div>
    {hasPublicService && <PublicServicePanel controls={controls} mobile={false} onOpenSupply={() => setSupplyOpen(true)}/>}
    {supplyOpen && <PlayModal label={supplyTitle} onDismiss={() => setSupplyOpen(false)} testId="dune-expansion-supply-dialog">
      <section className="expansion-supply-dialog">
        <header><h2>{supplyTitle}</h2><button type="button" className="shelf-link" onClick={() => setSupplyOpen(false)}>{zh ? "关闭" : "Close"}</button></header>
        <SupplySections controls={controls} bloodlines={view.enabledExpansions.includes("bloodlines")} technology={view.enabledExpansions.includes("technology")}/>
      </section>
    </PlayModal>}
  </div>;
}

export interface DeploymentPlan {
  troops:number; commanders:number; adjust:(troops:number,commanders:number)=>void;
  choices: Choice[];
  dock: HTMLDivElement | null;
  close: () => void;
}

function Formation({ seat, language }: {
  seat: TableControls["view"]["players"][number];
  language: TableControls["language"];
}) {
  const forces = [
    ["troops", seat.deployed], ["commanders", seat.deployedCommanders],
    ["sandworm", seat.sandworms], ["agents", Number(!!seat.battleAgent)],
  ] as const;
  const spread = forces.reduce((sum,[,n])=>sum+n, 0) <= 5;
  return <span className="battle-units" data-spread={spread}>
    {forces.map(([kind, count]) => count > 0 && <span key={kind}>
      {spread && count > 1 && Array.from({length:count-1}, (_,i)=>
        <span key={i} aria-hidden="true"><ResourceIcon kind={kind} language={language}/></span>)}
      <ResourceIcon kind={kind} value={count} language={language}/>
    </span>)}
  </span>;
}

function Battlefield({controls, deployment}: {controls:TableControls; deployment?:DeploymentPlan}) {
  const { view, myId, language, name, inspect, submit } = controls;
  const zh = language === "zh";
  const {troops,commanders}=deployment ?? {troops:0,commanders:0};
  const setTroops=(n:number)=>deployment?.adjust(n,commanders);
  const setCommanders=(n:number)=>deployment?.adjust(troops,n);
  const panel = useRef<HTMLDivElement>(null);
  const options = deployment?.choices ?? [];
  const find = (n:number, c:number) => options.find(move => move.type === "deploy" && move.value === n && Number(move.target) === c);
  const maximum = Math.max(0, ...options.map(move => (move.value ?? 0) + Number(move.target ?? 0)));
  const count = troops + commanders;
  const action = count ? find(troops, commanders) : options.find(move => move.type === "skip");
  // Filling the remaining spaces must not take a previously selected commander out.
  const largest = options.find(move=>move.type==="deploy" && move.value! + Number(move.target) === maximum &&
    move.value! >= troops && Number(move.target) >= commanders);
  const hasCommanders = options.some(move => Number(move.target) > 0);
  useEffect(() => {
    panel.current?.focus({preventScroll:true});
    panel.current?.scrollIntoView({block:"nearest", inline:"nearest"});
  }, []);
  const players = view.players.map(seat => seat.id === myId && count ? {
    ...seat, garrison:seat.garrison-troops, deployed:seat.deployed+troops,
    commanders:seat.commanders-commanders, deployedCommanders:seat.deployedCommanders+commanders,
  } : seat);
  const standings = conflictStandings({players, conflict:view.conflict});
  const selfIndex = Math.max(0, players.findIndex(player=>player.id===myId));
  const forecast = standings.find(row=>row.player.id===myId);
  const position = (row: typeof standings[number]) => zh ?
    (row.tied ? "并列" : "") + "第" + (row.position+1) + "名" :
    (row.tied ? "Tie " : "") + "#" + (row.position+1);
  const arena = <>
    <span className="battle-heading">
      <strong>{deployment ? (zh ? "部署部队" : "Deploy troops") : view.conflict.name[language]}</strong>
      {deployment ? <span aria-live="polite" aria-atomic="true" className="battle-preview">
        {forecast && <span>{zh?"预计 ":"Projected "}{position(forecast)}
          {forecast.reward ? (zh ? " · 第"+(forecast.rank+1)+"档奖励" : " · Prize "+(forecast.rank+1)) + (forecast.multiplier>1 ? " ×2" : "") :
            (zh?" · 无奖励":" · No prize")}</span>}
        <b>{zh ? "已选 " : "Selected "}{count} / {maximum}</b>
        <span className="sr-only">{zh?"战力 ":"Strength "}{forecast?.power ?? 0}</span>
      </span> : <span className="battle-round">{view.conflict.symbol}　{view.round}/10</span>}
    </span>
    <span className="battle-ranking" data-combat={view.phase==="combat" || !!deployment}>
      <span className="rank-row rank-heading">
        <span>{zh?"暂列":"Rank"}</span><span>{zh?"玩家":"Player"}</span><span>{zh?"驻军":"Base"}</span>
        <span>{zh?"参战":"Field"}</span><span>{zh?"战力 / 落后":"Power / gap"}</span><span>{zh?"暂定奖励":"Prize"}</span>
      </span>
      {[...standings.map(row=>row.player),...players.filter(seat=>!standings.some(row=>row.player===seat))].map(seat=>{
        const row=standings.find(entry=>entry.player===seat);
        const lead=standings[0]?.power ?? 0;
        const gap=lead-(row?.power ?? 0);
        return <span key={seat.id} className="rank-row" data-house={players.indexOf(seat)} data-self={seat.id===myId}>
          <b>{row ? (row.tied?"=":"")+String(row.position+1) : "—"}</b>
          <span>{name(seat.id)}</span>
          <span>{seat.garrison}{!!seat.commanders && " +♛"+seat.commanders}</span>
          <span>{seat.deployed}{!!seat.deployedCommanders && " +♛"+seat.deployedCommanders}
            {!!seat.sandworms && <ResourceIcon kind="sandworm" value={seat.sandworms} language={language}/>}</span>
          <strong><i style={{width:(row?.power ?? 0)/Math.max(1,lead)*100+"%"}}/>{row?.power ?? 0}
            {gap>0 && <small> −{gap}</small>}</strong>
          <span>{row?.reward ? <><EffectIcons effect={row.reward} language={language}/>{row.multiplier>1 && "×2"}</> : "—"}</span>
        </span>;
      })}
    </span>
    <span className="battle-grid grid">
      <span className="arena-mark" aria-hidden="true"><ResourceIcon kind="strength" language={language}/></span>
      {players.map((seat,index)=>{
        const row = standings.find(entry=>entry.player.id===seat.id);
        const corner = (index-selfIndex+players.length)%players.length;
        return <span key={seat.id} className="battle-seat" data-corner={corner} data-self={seat.id === myId} data-house={index}>
          <span className="battle-commander">
            {seat.leader && <Portrait id={seat.leader} className="combat-portrait"/>}
            <span className="battle-score"><ResourceIcon kind="strength" language={language} value={row?.power ?? 0}/></span>
          </span>
          <span className="battle-name truncate" title={name(seat.id)}>
            {row && <span>{row.tied && (zh ? "并列" : "Tie ")}#{row.position+1} </span>}{name(seat.id)}
          </span>
          <span className="battle-reserve">
            {zh?"驻军":"Garrison"} <ResourceIcon kind="garrison" language={language} value={seat.garrison}/>
            {seat.commanders>0 && <ResourceIcon kind="commanders" language={language} value={seat.commanders}/>}
          </span>
          <Formation seat={seat} language={language}/>
        </span>;
      })}
    </span>
    <span className="prizes">{view.conflict.rewards.map((reward,index) =>
      <span key={index} data-projected={!!forecast?.reward && forecast.rank===index}>
        <b>{index+1}</b><EffectIcons effect={reward} language={language}/>
      </span>)}
    </span>
  </>;
  if (!deployment) return <button type="button" className="conflict-arena" onClick={() => inspect({kind:"conflict"})}>{arena}</button>;
  return <div className="conflict-arena deployment" ref={panel} role="group" tabIndex={-1} aria-label={zh?"部署部队":"Deploy troops"}>
    {arena}
    <div className="deploy-controls">
      <button type="button" aria-label={zh?"减少部队":"Remove troop"} disabled={!troops} onClick={()=>setTroops(troops-1)}>−</button>
      <ResourceIcon kind="troops" language={language} value={troops}/>
      <button type="button" aria-label={zh?"增加部队":"Add troop"} disabled={!find(troops+1,commanders)} onClick={()=>setTroops(troops+1)}>+</button>
      {hasCommanders && <>
        <button type="button" aria-label={zh?"减少指挥官":"Remove commander"} disabled={!commanders} onClick={()=>setCommanders(commanders-1)}>−</button>
        <ResourceIcon kind="commanders" language={language} value={commanders}/>
        <button type="button" aria-label={zh?"增加指挥官":"Add commander"} disabled={!find(troops,commanders+1)} onClick={()=>setCommanders(commanders+1)}>+</button>
      </>}
      <button type="button" disabled={!largest || count===maximum}
        onClick={()=>{if (largest) {deployment.adjust(largest.value!,Number(largest.target));}}}>{zh?"全派":"Max"}</button>
    </div>
    {deployment.dock && createPortal(<>
      <button type="button" className="deploy-back" onClick={deployment.close}>{zh?"返回":"Back"}</button>
      <button type="button" className="deploy-confirm" data-action={action?.type} disabled={controls.disabled || !action}
        onClick={()=>action && submit(action)}>{count ? (zh?"确认派兵":"Confirm") : (zh?"不派兵":"Keep troops")}</button>
    </>, deployment.dock)}
  </div>;
}
