import type { AiSeat } from "@/game-engine/ai";
import { createRng, type PlayerId } from "@/game-engine/core";
import { POSITION_TABLES, type Position } from "@/lib/texas-holdem/strategy";
import { cardIndex, hasDraw, showdownShare, type Layer, type Opponent } from "./localEquity";
import { solveRiver } from "./riverSolver";
import type { projectHoldemView } from "./projectView";
import type { HoldemAction } from "./state";

type View = ReturnType<typeof projectHoldemView>;
type Seat = View["seats"][number];
type Hero = NonNullable<View["you"]>;

function position(seats: Seat[], id: string): Position | "BB" {
  const index = seats.findIndex((s) => s.id === id);
  if (seats[index]?.isButton) return "BTN";
  if (seats[index]?.isBigBlind) return "BB";
  if (seats[index]?.isSmallBlind) return "SB";
  let distance = 0;
  for (let i = 1; i <= seats.length; i++) {
    const seat = seats[(index + i) % seats.length];
    if (seat.holeCount !== 0) distance++;
    if (seat.isButton) break;
  }
  return distance === 1 ? "CO" : distance === 2 ? "HJ" : "UTG";
}

// Use the same opening chart as the trainer for standard 6-max seats.
// Heads-up, short stacks, limpers and raises are handled separately.
function opening(
  hero: Hero, pos: Position | "BB", opponents: number, depth: number, mix: number,
) {
  const [a, b] = hero.hole;
  const hi = Math.max(a.rank, b.rank), lo = Math.min(a.rank, b.rank);
  const suited = a.suit === b.suit;
  const chart = POSITION_TABLES[pos === "BB" ? "CO" : pos];
  const entry = suited ? chart[14 - hi][14 - lo] : chart[14 - lo][14 - hi];
  if (hi === lo && (depth < 14 || hi >= 9)) return true;
  if (depth <= 12 && (hi === 14 || (hi >= 12 && lo >= 9))) return true;
  if (opponents > 5 && pos === "UTG" && lo < 8 && mix > 0.48) return false;
  if (opponents === 1 && pos === "BTN" && (suited || hi >= 11 || lo >= 6)) return true;
  return entry === "R" || (entry === "M" && mix < 0.5);
}

function priorPower(seat: Seat, view: View) {
  const previous = ((seat.handBet ?? 0) - (seat.streetBet ?? 0)) / view.bigBlind;
  if (view.board.length) {
    if (previous <= 1 && seat.isBigBlind) return 0;
    return previous >= 10 ? 1.3 : previous >= 3 ? 1 : 0.62;
  }
  const bet = (seat.streetBet ?? 0) / view.bigBlind;
  if (bet <= 1) return 0;
  if (bet >= 20) return 6;
  if (bet >= 7) return 3.8;
  return seat.isButton || seat.isSmallBlind ? 1 : 1.8;
}

function opponent(seat: Seat, view: View, cap: number): Opponent {
  const bet = seat.streetBet ?? 0;
  const last = view.lastAction;
  const aggressor = last?.playerId === seat.id &&
    (last.type === "raise" || last.type === "allin");
  const size = bet / Math.max(view.bigBlind, view.potTotal - bet);
  return {
    priorPower: priorPower(seat, view),
    pressure: !view.board.length || !bet ? 0 :
      Math.min(1, (aggressor ? 0.68 : 0.42) + size * 0.32),
    cap: seat.allIn ? seat.handBet : cap,
  };
}

// Count only chips the hero can win. Other live players are conservatively
// assumed to continue for showdown equity, even when they haven't acted yet.
function potLayers(view: View, cap: number, call: number): Layer[] {
  const seats = view.seats;
  if (!seats.every((s) => Number.isFinite(s.handBet)) || !cap) {
    return [{ amount: view.potTotal + call, cap: 0 }];
  }
  const levels = new Set([cap]);
  for (const seat of seats) {
    if (seat.allIn && !seat.folded && seat.handBet < cap) levels.add(seat.handBet);
  }
  let before = 0;
  return [...levels].sort((a, b) => a - b).map((level) => {
    let amount = 0;
    for (const seat of seats) {
      const bet = seat.id === view.you?.id ? cap : seat.handBet;
      amount += Math.max(0, Math.min(bet, level) - before);
    }
    before = level;
    return { amount, cap: level };
  });
}

function mixFrequency(view: View, hero: Hero) {
  // Use faces, never the identifiers on other players' face-down cards.
  const parts = [hero.id, view.street, ...hero.hole, ...view.board].map((c) =>
    typeof c === "string" ? c : "23456789TJQKA"[c.rank - 2] + c.suit,
  );
  if (view.handNumber) parts.push(String(view.handNumber), String(view.currentBet));
  const key = parts.join("|");
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return (hash >>> 0) / 4294967296;
}

async function decide(view: View, hero: Hero): Promise<HoldemAction> {
  const id = hero.id;
  const check = view.legal.some((a) => a.type === "check");
  const raise = view.legal.find((a) => a.type === "raise");
  const passive = (continueHand: boolean): HoldemAction => ({
    type: check ? "check" : continueHand ? "call" : "fold",
    playerId: id, payload: {},
  });
  const rivals = view.seats.filter((s) => s.id !== id && !s.folded);
  const paid = hero.streetBet;
  const call = Math.min(hero.stack, hero.toCall);
  const bb = view.bigBlind;
  const max = paid + hero.stack;
  const effective = Math.min(max, Math.max(...rivals.map((s) =>
    (s.stack ?? hero.stack) + (s.streetBet ?? view.currentBet),
  )));
  const current = view.currentBet;
  const min = Math.min(max, raise?.toAmount ?? view.minRaiseTo);
  const canRaise = !!raise && effective > current;
  function raiseTo(target: number): HoldemAction {
    if (!canRaise) return passive(true);
    const toAmount = Math.max(min, Math.min(effective, Math.round(target)));
    return { type: "raise", playerId: id, payload: { toAmount } };
  }
  const mix = mixFrequency(view, hero);
  const pos = position(view.seats, id);
  const button = view.buttonIndex ?? 0;
  const ordered = [...view.seats.slice(button + 1), ...view.seats.slice(0, button + 1)];
  const inPosition = ordered.filter((s) => !s.folded && !s.allIn).at(-1)?.id === id;
  const hu = rivals.length === 1;
  const preflop = !view.board.length;
  const [a, b] = hero.hole;
  const hi = Math.max(a.rank, b.rank), lo = Math.min(a.rank, b.rank);
  const pair = hi === lo;
  const suited = a.suit === b.suit;
  const depth = effective / bb;
  const premium = (pair && hi >= 12) || (hi === 14 && lo === 13);

  if (preflop && current <= bb && canRaise) {
    const limpers = rivals.filter((s) => s.streetBet === bb && !s.isBigBlind).length;
    if (opening(hero, pos, rivals.length, depth, mix)) {
      const size = (pos === "SB" || pos === "BB" ? 3.5 : depth < 35 ? 2 : 2.5) + limpers;
      return raiseTo(depth <= 10 ? effective : size * bb);
    }
    return passive((pos === "SB" && limpers > 0 && suited) ||
      (pos === "BTN" && hu && lo >= 4 && mix < 0.55));
  }

  const board = view.board.map(cardIndex);
  const hole = hero.hole.map(cardIndex);
  const cap = (hero.handBet ?? paid) + call;
  const layers = potLayers(view, cap, call);
  const pot = layers.reduce((sum, l) => sum + l.amount, 0);
  const price = call / Math.max(1, pot);
  const spr = Math.max(0, effective - current) / Math.max(1, pot);
  const others = rivals.map((s) => opponent(s, view, cap));
  const seed = [id, view.handNumber, current, ...board, ...hole].join("-");
  const equity = await showdownShare(board, hole, others, layers, createRng(seed));

  if (preflop) {
    if (pair && hi >= 13) return raiseTo(current >= 10 * bb || spr < 3 ? effective : current * 3.2);
    const light = suited && hi === 14 && lo <= 5 && mix < 0.23 && hu;
    const value = premium || (equity > 0.6 && (pair || lo >= 11));
    if (canRaise && (value || light) && (current <= 5 * bb || (premium && current <= 12 * bb))) {
      const size = current * (inPosition ? 3 : 3.8);
      return raiseTo(size > 0.38 * effective ? effective : size);
    }
    const playable = pair || suited || lo >= 10;
    const margin = (inPosition ? 0.04 : 0.085) + (playable ? 0 : 0.09);
    return passive(equity >= price + (spr === 0 ? 0 : margin));
  }

  const value = equity >= (call ? 0.77 : 0.61);
  const size = spr < 1.2 ? effective : current + pot * (mix < 0.35 ? 0.5 : 0.82);
  if (hu && board.length === 5 && paid === 0 && (call || canRaise)) {
    if (call && value && canRaise) return raiseTo(size);
    // Reconstruct the pot before the bet and discard any uncallable excess.
    const wager = call || Math.max(min, Math.min(effective, Math.round(pot * 0.75)));
    const self = view.seats.find((s) => s.id === id)!;
    const ownPower = priorPower(self, view);
    const rivalPower = others[0].priorPower;
    const policy = await solveRiver(
      board, hole, pot - 2 * call, Math.min(wager, effective),
      call ? rivalPower : ownPower, call ? ownPower : rivalPower,
    );
    if (call) return passive(equity >= 0.65 || (equity > price * 0.6 && mix < policy.call));
    // Retain occasional light pressure with an ace blocking strong top pairs.
    const bluff = hi === 14 && equity < 0.36 ? 0.06 : 0;
    return mix < Math.max(bluff, policy.bet) ? raiseTo(wager) : passive(true);
  }
  const draw = hasDraw(board, hole[0], hole[1]);
  const semiBluff = draw && equity > price && mix < (call ? 0.17 : 0.52);
  const bluff = !call && !draw && equity < 0.24 && inPosition && mix < 0.18;
  const pressure = (semiBluff || bluff) && hu && spr > 1;
  const trap = !call && board.length < 5 && hu && mix > 0.86;
  if (canRaise && ((value && !trap) || pressure)) return raiseTo(size);
  const margin = board.length === 5 || spr === 0 ? 0 : inPosition ? 0.01 : 0.03;
  return passive(equity >= price + margin);
}

/** Local chart, range-weighted simulation and a restricted HU river solver. */
export function createAggressiveHoldemSeat(id: PlayerId): AiSeat {
  return {
    id,
    async think(raw, opts) {
      const view = raw as View;
      if (view.you?.id !== id || view.you.hole.length !== 2 || !view.legal.length) {
        throw new Error("missing private view or legal actions for Hold'em seat");
      }
      opts?.onProgress?.({ note: "本地策略计算中" });
      const action = await decide(view, view.you);
      const speak = { check: "过", call: "跟", fold: "弃牌", raise: "加注" }[action.type];
      return { action: { ...action, payload: action.payload ?? {} }, speak };
    },
  };
}
