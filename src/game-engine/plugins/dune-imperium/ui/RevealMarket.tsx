"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PlayModal } from "@/game-engine/ui";
import { cardById, describeCard } from "../library";
import type { Choice } from "../state";
import { CardArt, IntrigueRack, type TableControls } from "./DuneCards";
import { ResourceIcon } from "./Resources";

// played also includes cards turned face up during reveal. Remove just the
// matching copies, starting at the end where reveal appends them.
function agentCards(played: string[], revealed: string[]) {
  const cards = [...played];
  for (const id of revealed) {
    const index = cards.lastIndexOf(id);
    if (index >= 0) cards.splice(index, 1);
  }
  return cards;
}

type Pick = { step: number; id: string; key: string; slot?: number; price?: number };

export function RevealMarket({controls, close, buy, children}: {
  controls: TableControls; close: () => void; buy: (choice: Choice) => void; children: ReactNode;
}) {
  const { view, language, myId, disabled, submit } = controls;
  const zh = language === "zh";
  const self = view.players.find(p => p.id === myId)!;
  const [zoom, setZoom] = useState<{card: Pick; left: boolean}>();
  const [pick, setPick] = useState<Pick>();
  const opener = useRef<HTMLButtonElement>(null);
  const details = useRef<HTMLElement>(null);
  const pointer = useRef("");
  const firstClick = useRef<Pick | undefined>(undefined);
  const submittedStep = useRef<number | undefined>(undefined);
  const selected = pick?.step === view.step ? pick : undefined;
  const preview = zoom?.card.step === view.step ? zoom : undefined;
  const offers = [...view.market, ...view.reserve, ...view.heldMarket ?? []];
  const purchases = view.legal.filter(move => move.type === "buyCard");
  const pass = view.legal.find(move => move.type === "pass");
  const acquired = view.acquiredThisReveal ?? [];
  const played = agentCards(self.played, self.revealedCards);
  const choiceFor = (item: Pick) => purchases.find(move => move.slot === item.slot && move.card === item.id);
  const choice = selected && choiceFor(selected);
  const selectedCard = selected && cardById(selected.id);
  useEffect(() => {
    if (selected && opener.current?.matches(":focus-visible")) {
      details.current?.querySelector<HTMLButtonElement>("[data-testid=confirm-choice],button:only-child")?.focus();
    }
  }, [selected]);

  function unselect() {
    setPick(undefined);
    opener.current?.focus({preventScroll: true});
    setZoom(undefined);
  }

  function purchase(item: Pick) {
    const move = choiceFor(item);
    if (!move || disabled || view.step !== item.step || submittedStep.current === view.step) return;
    submittedStep.current = view.step;
    firstClick.current = undefined;
    unselect();
    buy(move);
  }

  function tile(id: string, index: number, section: "offer" | "played" | "revealed" | "acquired") {
    const card = cardById(id);
    const offer = section === "offer";
    const held = offer && index >= view.market.length + view.reserve.length;
    const price = offer ? Math.max(0, (card.cost ?? 0) - Number(held)) : undefined;
    const item: Pick = {step: view.step, id, key: section + index, slot: offer ? index : undefined, price};
    const available = offer && choiceFor(item);
    const short = Math.max(0, (price ?? 0) - self.persuasion);
    const deficit = short ? (zh ? "还差 " + short : "Need " + short + " more") : "";
    const show = (element: HTMLElement) => {
      const box = element.getBoundingClientRect();
      setZoom({card: item, left: box.left + box.width / 2 > window.innerWidth / 2});
    };
    return <button key={item.key} type="button" className="reveal-tile"
      data-action={available ? "buyCard" : undefined} data-reserve={offer && index === view.market.length}
      aria-pressed={selected?.key === item.key}
      aria-label={available ? available.label[language] : [card.name[language], deficit].join(" ").trim()}
      onPointerEnter={event => { if (event.pointerType === "mouse") show(event.currentTarget); }}
      onPointerLeave={() => setZoom(undefined)}
      onPointerDown={event => {pointer.current = event.pointerType; setZoom(undefined);}}
      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) show(event.currentTarget); }}
      onBlur={() => setZoom(undefined)}
      onClick={event => {
        if (event.detail === 1) firstClick.current = item;
        opener.current = event.currentTarget;
        setZoom(undefined);
        setPick(item);
      }}
      onDoubleClick={event => {
        const first = firstClick.current;
        if (pointer.current === "mouse" && event.detail === 2 && first?.step === item.step &&
            first.key === item.key && first.id === item.id && available) purchase(item);
      }}>
      <CardArt card={card} language={language} price={price} className="aspect-[5/7] w-full"/>
      {deficit && <span className="price-short">{deficit}</span>}
      {held && <span className="market-held">{zh ? "预留" : "Held"}</span>}
    </button>;
  }

  return <PlayModal label={zh ? "揭示与购买" : "Reveal and buy"} onDismiss={selected ? unselect : close} testId="dune-market">
    <div className="market-surface">
      <section className="market-sheet">
        <header>
          <strong>{zh ? "剩余说服力" : "Persuasion left"} <ResourceIcon kind="persuasion" language={language} value={self.persuasion}/></strong>
          <span>{zh ? "悬停可放大。双击直接购买。" : "Hover to enlarge · Double-click to buy"}</span>
          <button type="button" onClick={close}>{zh ? "查看棋桌" : "View board"}</button>
        </header>
        <div className="reveal-row market-offers">{offers.map((id,i)=>tile(id,i,"offer"))}</div>
        <div className="market-piles">
          {played.length > 0 && <section>
            <h3>{zh ? "已打出" : "Played"}</h3>
            <div className="reveal-row">{played.map((id,i)=>tile(id,i,"played"))}</div>
          </section>}
          <section>
            <h3>{zh ? "已揭示" : "Revealed"}</h3>
            <div className="reveal-row">{self.revealedCards.map((id,i)=>tile(id,i,"revealed"))}</div>
          </section>
          <div className="market-balance" aria-hidden="true">
            <ResourceIcon kind="persuasion" language={language} value={self.persuasion}/>
          </div>
        </div>
      </section>
      <IntrigueRack controls={controls}/>
      <div className="market-action-tray">
        {selected && selectedCard ? <section ref={details} className="offer-details" aria-live="polite">
          <div>
            <strong>{selectedCard.name[language]}</strong>
            {selected.price !== undefined && <>
              <span>{zh ? "费用 " : "Cost "}{selected.price}</span>
              <span>{selected.price > self.persuasion
                ? (zh ? "还差 " : "Short by ") + (selected.price - self.persuasion)
                : (zh ? "购买后剩余说服力 " : "Persuasion after purchase") + (self.persuasion - selected.price)}</span>
            </>}
          </div>
          <p>{describeCard(selectedCard, language)}</p>
          <div>
            <button type="button" onClick={unselect}>{zh ? "返回" : "Back"}</button>
            {choice && <button type="button" data-testid="confirm-choice" disabled={disabled}
              onClick={() => purchase(selected)}>{zh ? "确认购买" : "Confirm purchase"}</button>}
          </div>
        </section> : <>
          <strong>{view.prompt[language]}</strong>
          <div className="event-options">{children}</div>
        </>}
      </div>
      <aside className="market-receipt" data-testid="dune-acquired">
        <h3 aria-live="polite">{zh ? "已获得" : "Acquired"} {acquired.length}</h3>
        <div>{acquired.map((id, i) => tile(id, i, "acquired"))}</div>
      </aside>
      {pass && <div className="market-finish">
        {!!purchases.length && <small>{zh ? "你还可以买牌" : "You can buy more cards"}</small>}
        <button type="button" data-action="pass" disabled={disabled} onClick={() => submit(pass)}>
          {pass.label[language]}
        </button>
      </div>}
      {preview && <div className="reveal-preview" data-left={preview.left} aria-hidden="true">
        <CardArt mode="large" card={cardById(preview.card.id)} language={language} price={preview.card.price}
          className="aspect-[5/7] w-full"/>
      </div>}
    </div>
  </PlayModal>;
}
