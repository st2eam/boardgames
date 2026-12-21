"use client";

import Image from "next/image";
import { useState } from "react";
import { PlayHorizontalRail } from "@/game-engine/ui";
import { isTwistedIntrigue } from "../twistedIntrigues";
import { imperiumCards, intrigueCards, reserveCards, startingDeck } from "../cards";
import { contracts } from "../expansions";
import { EffectIcons, ResourceIcon } from "./Resources";
import { Portrait } from "./Portrait";
import { board } from "../board";
import { accessNames, type Card, type Text } from "../catalog";
import { cardById, describeCard, imageForCard } from "../library";
import type { Choice, DuneView } from "../state";

export type Inspection =
  | { kind: "player" | "location" | "card"; id: string }
  | { kind: "market" | "conflict" | "actions" | "intrigues" };

export interface TableControls {
  language: keyof Text;
  view: DuneView;
  myId: string;
  disabled: boolean;
  name: (id: string) => string;
  inspect: (inspection: Inspection) => void;
  aim: (location?:string,branch?:Choice)=>void;
  submit: (choice: Choice) => void;
}

const contractIds = new Set(contracts.map(card=>card.id));
const deckFaces = new Set([...startingDeck, ...imperiumCards, ...reserveCards].map(card=>card.id));
const reserves = new Set(reserveCards.map(card=>card.id));
const intrigueIds = new Set(intrigueCards.map(card=>card.id));

/** The image carries the illustration and access symbols. Labels, effects and
 * discounts come from the same card data and legal choices as the inspector. */
export function CardArt({ card, language, className, mode = "face", price = card.cost }: {
  card: Card;
  language: keyof Text;
  className: string;
  mode?: "compact" | "face" | "large";
  price?: number;
}) {
  const [failedImage, setFailedImage] = useState<string>();
  const source = imageForCard(card);
  const zh = language === "zh";
  if (isTwistedIntrigue(card.id)) {
    return (
      <span aria-hidden="true" className={`relative block shrink-0 overflow-hidden rounded-md bg-table-rail text-table-cream ${className}`}>
        <Image fill unoptimized alt="" src={imageForCard(cardById("187"))!}
          className="scale-[1.7] object-cover object-[62%_center] origin-[50%_30%]" />
        <span className="absolute inset-x-0 bottom-0 wrap-anywhere border-t border-accent bg-table-rail px-0.5 py-0.5 text-center font-heading text-xs font-bold">
          {card.name[language]}
        </span>
      </span>
    );
  }
  if (source && failedImage !== source) {
    const name = card.name[language];
    const art = <Image fill unoptimized alt="" draggable={false} src={source} onError={()=>setFailedImage(source)} />;
    if (contractIds.has(card.id)) {
      const title = card.id === "520" ? (zh ? "销毁阴谋" : "Trash intrigue")
        : name.split("·")[0].trim();
      return <span aria-hidden="true" className={`dune-contract-face ${className}`} data-long={card.id === "517" || card.id === "520"}>
        {art}<span>{title}</span>
      </span>;
    }
    if (intrigueIds.has(card.id) && zh) {
      const timing = [card.agent && "谋略", card.combat && "战斗", card.endgame && "终局"].filter(Boolean);
      return <span aria-hidden="true" className={`dune-intrigue-face ${className}`} data-combat={!!card.combat}>
        <span>{name}</span><span>{describeCard(card, language)}</span><span>{timing.join(" / ") || "阴谋"}</span>
      </span>;
    }
    if (deckFaces.has(card.id)) {
      return <span aria-hidden="true" className={`dune-face ${className}`} data-mode={mode} data-lang={language}>
        {art}
        <span className="face-title">{name}</span>
        {reserves.has(card.id) && <span className="face-faction">{zh ? "常备牌" : "Reserve"}</span>}
        {!!card.factions?.length && <span className="face-faction" data-faction={card.factions[0]}>
          {card.factions.map(faction=>accessNames[faction][language]).join(" / ")}
        </span>}
        {price !== undefined && <span className="face-cost" data-discount={price !== card.cost}>
          <span>{price}</span>
          {card.acquire && <span className="face-acquire"><EffectIcons effect={card.acquire} language={language}/></span>}
        </span>}
        <span className="face-action">
          {card.agent && <EffectIcons effect={card.agent} language={language}/>}
          {card.rules?.[language]}
        </span>
        <span className="face-reveal" data-long={!!card.reveal?.ability || !!card.reveal?.condition || !!card.reveal?.bonus}>
          {card.reveal && <EffectIcons effect={card.reveal} language={language}/>}
        </span>
      </span>;
    }
  }
  return (
    <span aria-hidden="true" className={`relative block shrink-0 overflow-hidden rounded-md bg-table-rail text-center text-accent-light ${className}`}>
      {!source || failedImage === source ? (
        <span className="absolute inset-0 grid place-items-center overflow-hidden p-1 font-heading text-xs font-bold">
          {card.name[language]}
        </span>
      ) : (
        <Image fill unoptimized alt="" src={source} className="object-contain" onError={() => setFailedImage(source)} />
      )}
    </span>
  );
}

/** One button per physical card, even when it offers several ways to play. */
export function IntrigueRack({ controls, expanded = false }: { controls: TableControls; expanded?: boolean }) {
  const { view, language, inspect, disabled } = controls;
  const [preview, setPreview] = useState<string>();
  const cards = view.intrigues;
  if (!cards.length) return null;
  const zh = language === "zh";
  const title = zh ? "密牌" : "Intrigues";
  const playable = new Set(view.legal.filter(c => c.type === "playIntrigue").map(c => c.card));
  const available = disabled ? 0 : cards.filter(id=>playable.has(id)).length;
  const columns = Math.min(cards.length, Math.ceil(Math.sqrt(cards.length * 3)));
  const rows = Math.ceil(cards.length / columns);
  return <section className={expanded ? "intrigue-gallery" : "intrigue-rack"}
    aria-label={title} data-testid={expanded ? "dune-intrigue-gallery" : "dune-intrigues"}>
    {!expanded && <button type="button" className="intrigue-count" aria-haspopup="dialog"
      aria-label={zh ? `查看全部密牌，共${cards.length}张` : `View all intrigues (${cards.length})`}
      onClick={() => inspect({ kind: "intrigues" })}>
      {title}<strong>{cards.length}</strong>
      <small className="intrigue-ready">{zh?"可用 ":"Ready "}{available}</small>
    </button>}
    <div className="intrigue-grid" style={{ "--columns": columns, "--rows": rows } as React.CSSProperties}>
      {cards.map((id, index) => {
        const card = cardById(id);
        const ready = !disabled && playable.has(id);
        const type = isTwistedIntrigue(id) ? (zh ? "扭曲阴谋" : "Twisted Intrigue") : (zh ? "阴谋" : "Intrigue");
        const state = ready ? (zh ? "可打出" : "Playable") : (zh ? "当前不可打出" : "Not playable now");
        return <button key={id + "-" + index} type="button" className="intrigue-card"
          data-testid={`dune-card-${id}`} data-playable={ready} aria-haspopup="dialog"
          aria-label={type + " · " + card.name[language] + " · " + state}
          onPointerEnter={event => { if (event.pointerType === "mouse") setPreview(id); }}
          onPointerLeave={() => setPreview(undefined)}
          onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setPreview(id); }}
          onBlur={() => setPreview(undefined)}
          onClick={() => { setPreview(undefined); inspect({ kind: "card", id }); }}>
          <CardArt card={card} language={language} className="aspect-[5/7] w-full"/>
          {expanded && <span>{card.name[language]}</span>}
        </button>;
      })}
    </div>
    {!expanded && preview && cards.includes(preview) && <span className="hover-card" aria-hidden="true">
      <CardArt card={cardById(preview)} language={language} mode="large" className="aspect-[5/7] w-full"/>
    </span>}
  </section>;
}

export function ChoiceButton({ controls, choice, primary = false, preview = false }: {
  controls: TableControls;
  choice: Choice;
  primary?: boolean;
  preview?: boolean;
}) {
  const label = choice.label[controls.language];
  const leader = choice.sourceLeader && cardById(choice.sourceLeader);
  const leaderName = leader ? leader.name[controls.language] : undefined;
  const inTwistedDetails = preview && choice.type === "playIntrigue" && choice.card && isTwistedIntrigue(choice.card);
  const place = preview && choice.type === "sendAgent" && choice.location ? board[choice.location] : null;
  return (
    <button
      type="button"
      disabled={controls.disabled}
      data-testid="dune-choice"
      data-action={choice.type}
      data-source-leader={choice.sourceLeader}
      title={leaderName}
      onPointerEnter={()=>controls.aim(undefined,choice)}
      onPointerLeave={()=>controls.aim()}
      onFocus={()=>controls.aim(undefined,choice)}
      onBlur={()=>controls.aim()}
      aria-label={leaderName ? leaderName + " · " + label : undefined}
      onClick={() => controls.submit(choice)}
      className={`shelf-button w-full rounded-xl px-3 py-2 leading-snug ${primary ? "shelf-button-primary" : ""} ${place ? "flex-col gap-1" : ""}`}
    >
      {leader && <Portrait id={leader.id} className="event-portrait"/>}
      {choice.type==="spy" && <ResourceIcon kind="spy" language={controls.language}/>}
      {inTwistedDetails ? label.replace(cardById(choice.card!).name[controls.language] + " · ", "") : label}
      {place && <span className="text-xs font-normal">
        {place.description[controls.language]}
        {place.combat && (controls.language === "zh" ? " · 可参战" : " · Combat")}
      </span>}
    </button>
  );
}

export function ChoiceList({ controls, choices, inspectCards = false, preview = false }: {
  controls: TableControls;
  choices: Choice[];
  inspectCards?: boolean;
  preview?: boolean;
}) {
  return (
    <div className={preview && choices.length >= 4 && choices.every(choice => choice.card && isTwistedIntrigue(choice.card))
      ? "grid gap-2 sm:grid-cols-2 sm:[&>div:last-child:nth-child(odd)]:col-span-2"
      : "grid gap-2"}>
      {choices.map((choice, index) => {
        const card = inspectCards && choice.card && cardById(choice.card);
        const details = controls.language === "zh" ? "详情" : "Details";
        return (
          <div key={index} className="flex items-center gap-2">
            <ChoiceButton controls={controls} choice={choice} primary={choices.length === 1} preview={preview} />
            {card && (
              <button type="button" className="shelf-link min-w-11 shrink-0 justify-center"
                aria-label={`${details} · ${card.name[controls.language]}`} aria-haspopup="dialog"
                onClick={() => controls.inspect({ kind: "card", id: card.id })}>
                {details}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function CardRow({ controls, cards, title, wide = false, compact = false }: {
  controls: TableControls;
  cards: string[];
  title: string;
  wide?: boolean;
  compact?: boolean;
}) {
  if (!cards.length) return null;
  const { language, inspect, view } = controls;
  return (
    <section className="min-w-0">
      <h3 className="mb-1 font-heading text-sm font-bold text-primary-dark">{title} · {cards.length}</h3>
      <PlayHorizontalRail className="detail-cards lg:justify-start!">
        {cards.map((id, index) => {
          const card = cardById(id);
          const playable = view.legal.some(choice => choice.card === id);
          return (
            <button
              key={`${id}-${index}`}
              data-testid={`dune-card-${id}`}
              type="button"
              aria-haspopup="dialog"
              aria-label={card.name[language]}
              onClick={() => inspect({ kind: "card", id })}
              className={`group shrink-0 cursor-pointer rounded-lg border-2 p-1 text-xs hover:border-primary ${wide ? "w-32" : compact ? "w-[4.75rem]" : "w-24"} ${playable ? "border-accent bg-accent-light" : "border-transparent"}`}
            >
              <CardArt card={card} language={language} className={wide ? "aspect-[3/2]" : "aspect-[5/7]"} />
              <span className="mt-1 block wrap-anywhere font-semibold group-hover:underline">{card.name[language]}</span>
            </button>
          );
        })}
      </PlayHorizontalRail>
    </section>
  );
}

export function ContractTerms({card,language}: {card:Card; language:keyof Text}) {
  const zh = language==="zh";
  const trigger = card.location;
  const condition = trigger && board[trigger] ? (zh?"派遣特工到":"Send an agent to ") + board[trigger].name[language]
    : trigger==="harvestThree" ? (zh?"前往香料采集地点，本回合累计获得至少3香料":"Visit a Maker space and gain at least 3 spice in total this turn")
    : trigger==="harvestFour" ? (zh?"前往香料采集地点，本回合累计获得至少4香料":"Visit a Maker space and gain at least 4 spice in total this turn")
    : trigger==="spiceMustFlow" ? (zh?"购买「香料永流传」":"Acquire The Spice Must Flow")
    : trigger==="alliance" ? (zh?"获得任一阵营的同盟":"Earn an alliance")
    : card.id==="520" ? (zh?"立即销毁 1 张阴谋":"Immediately trash an intrigue")
    : (zh?"接受后立即完成":"Complete immediately");
  return <div className="space-y-1">
    <p>{condition}</p>
    {card.acquire && <p>{zh?"完成奖励":"Reward"}　<EffectIcons effect={card.acquire} language={language}/></p>}
  </div>;
}

export function CardDetails({ controls, id }: { controls: TableControls; id: string }) {
  const { view, language } = controls;
  const card = cardById(id);
  const choices = view.legal.filter(choice => choice.card === id);
  const contract = contractIds.has(id);
  const source = imageForCard(card);
  const chinese = language === "zh";
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start short-table:flex-row short-table:items-start">
      {(source || isTwistedIntrigue(id)) && (
        <div className="w-[min(40%,12rem)] shrink-0 short-table:w-28">
          <CardArt card={card} language={language} className={contract ? "aspect-[8/5] w-full" : "aspect-[5/7] w-full"} />
        </div>
      )}
      <div className="w-full min-w-0 space-y-3">
        {card.cost !== undefined && (
          <p className="font-semibold text-primary">{chinese ? "基础费用 " : "Base cost "}{card.cost}</p>
        )}
        {contract ? <ContractTerms card={card} language={language}/> :
          <p className="whitespace-pre-line text-sm leading-relaxed">{describeCard(card, language)}</p>}
        <ChoiceList controls={controls} choices={choices} preview />
      </div>
    </div>
  );
}

export function LeaderDraft({ controls }: { controls: TableControls }) {
  const { language, view } = controls;
  const choices = view.legal.filter(choice => choice.type === "chooseLeader");
  const [leader, setLeader] = useState<string>();
  const [reverse, setReverse] = useState(false);
  const active = choices.find(choice => choice.card === leader) ?? choices[0];
  if (!active?.card) return null;
  const jessica = active.card === "200";
  const card = cardById(jessica && reverse ? "201" : active.card);
  const zh = language === "zh";
  function preview(id: string) {
    if (id !== leader) {
      setLeader(id);
      setReverse(false);
    }
  }
  return (
    <div data-testid="dune-leaders" className="leader-draft">
      <section className="leader-preview">
        <button type="button" className="w-full cursor-zoom-in" aria-haspopup="dialog" aria-label={card.name[language]}
          onClick={() => controls.inspect({kind:"card",id:card.id})}>
          <CardArt card={card} language={language} className="aspect-[3/2] w-full"/>
        </button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>{card.name[language]}</h2>
          {jessica && <button type="button" className="shelf-button" aria-pressed={reverse}
            onClick={() => setReverse(!reverse)}>{reverse ? (zh?"查看正面":"Front") : (zh?"查看背面":"Reverse")}</button>}
        </div>
        <p className="whitespace-pre-line">{describeCard(card, language)}</p>
      </section>
      <div className="leader-roster">
        {choices.map(choice => {
          if (!choice.card) return null;
          const face = cardById(choice.card);
          return <button key={face.id} type="button" data-testid="dune-choice" data-action="chooseLeader"
            aria-haspopup="dialog" disabled={controls.disabled} data-preview={choice===active}
            onPointerEnter={event=>{if(event.pointerType==="mouse") preview(face.id);}}
            onFocus={()=>preview(face.id)} onClick={()=>controls.submit(choice)}>
            <CardArt card={face} language={language} className="aspect-[3/2] w-full"/>
            <span className="leader-roster-name">{face.name[language]}</span>
            <span className="leader-roster-summary" data-testid="dune-leader-abilities">{describeCard(face, language)}</span>
          </button>;
        })}
      </div>
    </div>
  );
}
