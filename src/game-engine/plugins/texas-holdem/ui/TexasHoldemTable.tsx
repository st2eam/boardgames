"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  PlayHorizontalRail, PlayLogChatPanel, PlaySideSheet, useMediaQuery, usePlayPresentation,
  useScrollActiveSeatIntoView, type PluginTableProps,
} from "@/game-engine/ui";
import { Portrait, ThemeMark } from "./themes/Portrait";
import { useTableTheme } from "./themes/ThemeProvider";
import { bestHandScore, CATEGORY_NAME } from "../handEval";
import type { Card } from "../cards";
import type { projectHoldemView } from "../projectView";
import { BettingDock } from "./BettingDock";
import { PlayingCard } from "./PlayingCard";
import { potOdds } from "./odds";
import { useTableMotion } from "./useTableMotion";
import "./table.css";

type View = ReturnType<typeof projectHoldemView>;
type Seat = View["seats"][number];
const count = (n: number) => n.toLocaleString("en-US");
const streets = {
  preflop: ["翻牌前", "Preflop"], flop: ["翻牌圈", "Flop"],
  turn: ["转牌圈", "Turn"], river: ["河牌圈", "River"],
};

// Clockwise from the viewer's left. Reserve the bottom arc for the viewer.
const layouts: Record<number, [number, number][]> = {
  1: [[50, 15]],
  2: [[24, 23], [76, 23]],
  3: [[12, 50], [50, 15], [88, 50]],
  4: [[12, 57], [32, 18], [68, 18], [88, 57]],
  5: [[12, 55], [26, 21], [50, 14], [74, 21], [88, 55]],
  6: [[20, 74], [12, 37], [34, 15], [66, 15], [88, 37], [80, 74]],
  7: [[22, 75], [11, 42], [27, 18], [50, 13], [73, 18], [89, 42], [78, 75]],
  8: [[25, 79], [11, 54], [17, 24], [38, 13], [62, 13], [83, 24], [89, 54], [75, 79]],
};

function Position({ seat, zh }: { seat: Seat; zh: boolean }) {
  return (
    <span className="holdem-position">
      {seat.isButton && <b title={zh ? "庄家 / 按钮" : "Dealer / Button"}>D</b>}
      {seat.isSmallBlind && <b title={zh ? "小盲" : "Small Blind"}>SB</b>}
      {seat.isBigBlind && <b title={zh ? "大盲" : "Big Blind"}>BB</b>}
    </span>
  );
}

function SeatView({ seat, name, location, view, zh }: {
  name: string;
  seat: Seat; location: [number, number]; view: View; zh: boolean;
}) {
  const [x, y] = location;
  const active = view.currentPlayerId === seat.id;
  const reveal = !!seat.handCategory;
  const last = view.lastAction?.playerId === seat.id ? view.lastAction.type : "";
  const out = !seat.holeCount;
  const label = reveal ? seat.handCategory?.[zh ? "zh" : "en"]
    : out ? (zh ? "离桌" : "Out")
    : seat.folded ? (zh ? "已弃牌" : "Folded")
    : seat.allIn ? (zh ? "全下" : "All-in")
    : active ? (zh ? "行动中" : "Acting")
    : last === "check" ? (zh ? "过牌" : "Check")
    : last === "call" ? (zh ? "跟注" : "Call")
    : last === "raise" ? (view.lastAction?.opening
      ? (zh ? "下注" : "Bet") : (zh ? "加注" : "Raise")) : null;
  return (
    <div className="holdem-seat" data-seat-id={seat.id} style={{ left: x + "%", top: y + "%" }}
      data-right={x > 50 || undefined} data-folded={seat.folded || undefined}
      data-active={active || undefined} data-win={!!seat.wonAmount || undefined}>
      <div className="holdem-head">
        <span className="holdem-seat-number">{seat.index + 1}</span>
        <Portrait index={seat.index} />
        <div className="holdem-pocket" data-reveal={reveal || undefined}>
          {seat.hole.map((card, i) => (
            <PlayingCard card={card} key={card.id} zh={zh} delay={reveal ? i * 90 : undefined} deal={!reveal} />
          ))}
        </div>
      </div>
      <div className="holdem-nameplate">
        <span className="holdem-name" title={name}>{name}</span>
        <Position seat={seat} zh={zh} />
        <strong><span className="holdem-unit" aria-hidden="true" />{count(seat.stack)}</strong>
      </div>
      <div className="holdem-tag">
        {label && <span>{label}</span>}
        {seat.wonAmount || seat.streetBet ? (
          <strong><span className="holdem-unit" aria-hidden="true" data-pile={seat.streetBet >= view.bigBlind * 4 || undefined} />
            {seat.wonAmount ? "+" + count(seat.wonAmount) : count(seat.streetBet)}
          </strong>
        ) : null}
      </div>
    </div>
  );
}

function Odds({ view, zh }: { view: View; zh: boolean }) {
  const { call, required, contestable } = potOdds(view);
  return (
    <section className="holdem-odds" aria-label={zh ? "底池赔率" : "Pot odds"}>
      <dl>
        <div><dt>{zh ? "跟注额" : "To call"}</dt><dd>{count(call)}</dd></div>
        <div><dt>{zh ? "底池赔率" : "Pot odds"}</dt><dd>{call ? ((contestable - call) / call).toFixed(2) + " : 1" : "—"}</dd></div>
        <div><dt>{zh ? "所需胜率" : "Break-even"}</dt><dd>{required === null ? "—" : (required * 100).toFixed(1) + "%"}</dd></div>
      </dl>
      {required !== null && <p>{zh
        ? `跟注后可争取的底池为 ${count(contestable)}。所需胜率只考虑本次跟注。`
        : `Eligible pot after calling: ${count(contestable)}. Excludes future bets.`}</p>}
    </section>
  );
}

export function TexasHoldemTable({
  locale, view: raw, myId, disabled, handoff, onAction, onRematch, playLog = [], chat, onChat, nameOf,
}: PluginTableProps) {
  const view = raw as View;
  const zh = locale === "zh";
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const sheet = useMediaQuery("(max-width: 1023px), (max-height: 540px)");
  const rail = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const journal = useRef<HTMLButtonElement>(null);
  const { theme, ready } = useTableTheme();
  const { settings } = usePlayPresentation();
  const enableSound = useTableMotion(stage, view, sound, theme, ready);
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const current = view.currentPlayerId;
  const done = view.phase === "finished";
  const hero = view.seats.find((s) => s.id === myId);
  const pivot = hero?.index ?? 0;
  const opponents = [...view.seats.slice(pivot + 1), ...view.seats.slice(0, pivot)];
  const myTurn = current === myId;
  const status = done
    ? (zh ? "本手结束 · " : "Hand over · ") + view.winners.map((id) =>
      (id === myId ? (zh ? "你" : "You") : nameOf?.(id) ?? id)
        + (zh ? " 分得 " : id === myId ? " receive " : " receives ") + count(view.lastAward?.amounts[id] ?? 0)
    ).join(zh ? "、" : ", ")
    : myTurn ? (zh ? "轮到你行动" : "Your action")
    : (zh ? "等待 " : "Waiting for ") + (current && nameOf?.(current) || "…");
  const hand = view.you?.hole.length === 2 && view.board.length >= 3 && !hero?.folded
    ? bestHandScore([...view.you.hole, ...view.board] as Card[]) : null;
  const best = new Set(done && hand && hero?.wonAmount ? hand.bestFive.map((c) => c.id) : []);
  const handLabel = hero?.folded ? (zh ? "已弃牌" : "Folded") :
    hand ? CATEGORY_NAME[hand.category][zh ? "zh" : "en"] : streets[view.street][zh ? 0 : 1];
  const title = zh ? "牌谱与赔率" : "History and odds";
  const canContinue = view.seats.filter((s) => s.stack > 0).length >= 2;
  const closeJournal = () => { setOpen(false); journal.current?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (!open || sheet) return;
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) closeJournal(); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open, sheet]);

  useScrollActiveSeatIntoView({
    activeSeatId: current, enabled: !handoff && sheet && !!current && !myTurn && !done,
    smooth: !reduce, roots: [rail], resetKey: view.handNumber,
  });
  if (handoff) return null;
  const panel = (
    <PlayLogChatPanel locale={locale} playLog={playLog.filter((line) => !line.id.startsWith("think-"))}
      chat={chat} onChat={onChat}
      className="holdem-log" nameOf={nameOf} header={<Odds view={view} zh={zh} />} />
  );

  return (
    <div data-holdem-table="" className="holdem-room" data-theme={theme.id}>
      <div className="holdem-bar">
        <Link href={`/${locale}/games/texas-hold-em/`} prefetch={false} aria-label={zh ? "返回德州扑克" : "Back to Texas Hold'em"}>
          <svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg>
          <ThemeMark theme={theme} />
          {theme.title[zh ? 0 : 1]}
        </Link>
        <div className="holdem-meta">
          <span>{zh ? `第 ${view.handNumber} 手` : `Hand ${view.handNumber}`}</span>
          <span>{zh ? "盲注" : "Blinds"} {view.smallBlind} / {view.bigBlind}</span>
        </div>
        <div className="holdem-tools">
          {settings}
          <button type="button" aria-label={zh ? "音效" : "Sound"} title={zh ? "音效" : "Sound"}
            aria-pressed={sound} onClick={() => { if (!sound) enableSound(); setSound(!sound); }}>
            <svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3z"/>
              <path d={sound ? "M16 8q4 4 0 8m3-11q7 7 0 14" : "m17 9 5 6m0-6-5 6"}/></svg>
          </button>
          <button type="button" aria-label={title} title={title} aria-expanded={open} ref={journal}
            onClick={() => setOpen(!open)}>
            <svg viewBox="0 0 24 24"><path d="M6 3h12a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 17h16M8 8h8m-8 4h5"/></svg>
            <span>{title}</span>
          </button>
        </div>
      </div>
      <div className="holdem-body">
        <div ref={stage} className="holdem-stage" data-players={view.seats.length}>
          <div className="holdem-table" aria-hidden="true"><div className="holdem-felt" /></div>
          <PlayHorizontalRail ref={rail} data-testid="holdem-seat-rail" className="holdem-seats"
            aria-label={zh ? "对手" : "Opponents"}>
            {opponents.map((seat, i) => (
              <SeatView key={seat.id + "-" + view.handNumber} seat={seat} view={view}
                name={nameOf?.(seat.id) ?? seat.name} location={layouts[opponents.length][i]} zh={zh} />
            ))}
          </PlayHorizontalRail>
          <div className="holdem-center">
            <div className="holdem-pot" data-pot="">
              <span className="holdem-unit" aria-hidden="true" data-hoard={view.potTotal >= view.bigBlind * 6 || undefined}
                data-pile={view.potTotal < view.bigBlind * 6 || undefined} />
              <span>{zh ? "底池" : "Pot"}</span>
              <b key={view.potTotal}>{count(view.potTotal)}</b>
            </div>
            <div className="holdem-board" key={view.handNumber} aria-label={zh ? "公共牌" : "Community cards"}>
              {Array.from({ length: 5 }, (_, i) => view.board[i]
                ? <PlayingCard key={view.board[i].id} card={view.board[i]} zh={zh}
                    delay={(i < 3 || done ? i : 0) * 105} highlight={best.has(view.board[i].id)} />
                : <div key={i} className="holdem-empty" aria-hidden="true" />)}
            </div>
            <span className="holdem-phase">
              {done ? view.seats.some((s) => s.handCategory) ? (zh ? "摊牌" : "Showdown") :
                (zh ? "本手结束" : "Hand over") : streets[view.street][zh ? 0 : 1]}
            </span>
          </div>
          {hero && (
            <div className="holdem-hero" key={view.handNumber + hero.id} data-seat-id={myId}
              data-active={myTurn || undefined} data-win={!!hero.wonAmount || undefined}>
              <div className="holdem-hand" data-folded={hero.folded || undefined} aria-label={zh ? "你的底牌" : "Your cards"}>
                {view.you?.hole.map((c) => <PlayingCard key={c.id} card={c} zh={zh} deal highlight={best.has(c.id)} />)}
              </div>
              <div className="holdem-nameplate">
                <Position seat={hero} zh={zh} />
                <span className="holdem-self-number">{hero.index + 1}</span>
                <span className="holdem-name" title={hero.name}>{zh ? "你" : "You"}</span>
                <strong><span className="holdem-unit" aria-hidden="true" />{count(hero.stack)}</strong>
                {!!hero.streetBet && <span className="holdem-paid">{zh ? "已下 " : "In "}{count(hero.streetBet)}</span>}
              </div>
            </div>
          )}
        </div>
        {open && !sheet && (
          <aside className="holdem-journal" aria-label={title}>
            <div><strong>{title}</strong><button type="button" onClick={closeJournal}>{zh ? "关闭" : "Close"}</button></div>
            {panel}
          </aside>
        )}
      </div>
      <BettingDock view={view} locale={locale} onAction={onAction} onRematch={canContinue ? onRematch : undefined}
        summary={status} detail={done && !canContinue ? (zh ? "牌局结束" : "Session complete") : handLabel}
        disabled={disabled || (!done && !myTurn) || (open && sheet)}
        portrait={<Portrait index={pivot} />} />
      <PlaySideSheet locale={locale} open={open && sheet} onClose={closeJournal} title={title}>{panel}</PlaySideSheet>
    </div>
  );
}
