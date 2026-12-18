import type { Event } from "@/game-engine/core";
import type { projectHoldemView } from "./projectView";
import type { HoldemAction, Street } from "./state";
import { cardIndex, strength } from "./localEquity";

export type Table = ReturnType<typeof projectHoldemView>;
type Controller = "ai" | "human" | "temporary";
export type Learning = "off" | "actions" | "full";

export interface Observation {
  hand: number;
  seq: number;
  id: string;
  controller: Controller;
  street: Street;
  board: number[];
  type: HoldemAction["type"];
  pot: number;
  price: number;
  paid: number;
  to: number;
  depth: number;
  size: number;
  fullRaise: boolean;
  canRaise: boolean;
  allIn: boolean;
  raisesBefore: number;
  callers: number;
}

// An opportunity is a decision, never an automatic deal or a forced blind.
type Rate = { count: number; hits: number; recent: number; weight: number };
type Metric = "vpip" | "pfr" | "threeBet" | "foldRaise" | "foldBet" | "aggression";
type Profile = Partial<Record<Metric | `shown-${string}`, Rate>>;
export type Context = { line: readonly Observation[]; profiles: ReadonlyMap<string, Profile> };

function add(old: Rate | undefined, yes: boolean): Rate {
  return {
    count: (old?.count ?? 0) + 1, hits: (old?.hits ?? 0) + Number(yes),
    recent: (old?.recent ?? 0) * 0.88 + Number(yes),
    weight: (old?.weight ?? 0) * 0.88 + 1,
  };
}

export function adjustment(profile: Profile | undefined, metric: Metric, prior: number) {
  const r = profile?.[metric];
  if (!r) return 0;
  const sample = 0.28 * r.hits / r.count + 0.72 * r.recent / r.weight;
  const shift = (sample - prior) * r.count / (r.count + 12);
  return Math.max(-0.24, Math.min(0.24, shift));
}

function bucket(a: Observation): `shown-${string}` {
  return `shown-${a.street}-${a.size >= 0.65 ? "large" : "small"}`;
}

export function shownShift(profile: Profile | undefined, a: Observation) {
  const r = profile?.[bucket(a)];
  return r ? (r.recent - 0.25 * r.weight) / (r.weight + 18) * 0.12 : 0;
}

function learn(previous: Profile, line: Observation[], exposed?: number[]) {
  const next = { ...previous };
  const note = (key: keyof Profile, yes: boolean) => { next[key] = add(next[key], yes); };
  const pre = line.filter((a) => a.street === "preflop");
  if (pre.length) {
    note("vpip", pre.some((a) => a.paid > 0));
    if (pre.some((a) => a.canRaise)) note("pfr", pre.some((a) => a.type === "raise"));
  }
  for (const a of line) {
    if (a.street === "preflop") {
      if (a.raisesBefore === 1 && a.canRaise) note("threeBet", a.type === "raise");
      if (a.raisesBefore && a.price) note("foldRaise", a.type === "fold");
    } else {
      if (a.canRaise) note("aggression", a.type === "raise");
      if (a.price) note("foldBet", a.type === "fold");
    }
  }
  // One censored observation per player. Never use the final board to
  // reinterpret a flop bet, the winner, or a pot count as evidence.
  const bet = line.filter((a) => a.board.length && a.type === "raise").at(-1);
  if (bet && exposed?.length === 2) {
    const category = strength(bet.board, exposed[0], exposed[1]) >>> 20;
    const boardPairs = bet.board.length - new Set(bet.board.map((c) => c % 13)).size;
    note(bucket(bet), category <= Math.min(1, boardPairs));
  }
  return next;
}

type End = {
  reason: string;
  showdown?: { playerId: string; hole: Table["board"] }[];
};

export function createHoldemObserver(mode: Learning = "full") {
  const players = new Map<string, Profile>();
  const standIns = new Map<string, Profile>();
  let line: Observation[] = [];
  let finished = false;

  function record(raw: unknown, action: HoldemAction, events: Event[], seq: number, controller: Controller) {
    const v = raw as Table;
    const hand = v.handNumber;
    const last = line.at(-1);
    if (last && hand < last.hand) return;
    if (last?.hand !== hand) {
      line = [];
      finished = false;
    } else if (finished || seq <= last.seq) return;
    const id = action.playerId;
    const actor = v.seats.find((s) => s.id === id)!;
    const price = Math.min(actor.stack, Math.max(0, v.currentBet - actor.streetBet));
    const paid = action.type === "raise" ? action.payload.toAmount - actor.streetBet :
      action.type === "call" ? price : 0;
    const to = actor.streetBet + paid;
    const street = line.filter((a) => a.street === v.street);
    const raises = street.filter((a) => a.type === "raise" && a.fullRaise);
    const callers = street.filter((a) => a.seq > (raises.at(-1)?.seq ?? 0) && a.type === "call").length;
    const canRaise = actor.stack > price &&
      (!street.some((a) => a.id === id) || price >= v.minRaiseTo - v.currentBet) &&
      v.seats.some((s) => s.id !== id && !s.folded && s.stack + s.streetBet > v.currentBet);
    const cover = Math.max(0, ...v.seats.filter((s) => s.id !== id && !s.folded)
      .map((s) => s.stack + s.streetBet));
    line = [...line, {
      hand, seq, id, controller, street: v.street, board: v.board.map(cardIndex),
      type: action.type, pot: v.potTotal, price, paid, to, canRaise,
      depth: Math.min(cover, actor.stack + actor.streetBet) / v.bigBlind,
      size: Math.max(0, paid - price) / Math.max(1, v.potTotal + price),
      fullRaise: action.type === "raise" && to >= v.minRaiseTo,
      allIn: paid === actor.stack, raisesBefore: raises.length, callers,
    }];
    const end = events.find((e) => e.type === "holdem/handEnded")?.payload as End | undefined;
    if (!end) return;
    finished = true;
    if (mode === "off") return;
    const shown = mode === "full" && end.reason === "showdown" ? end.showdown : undefined;
    for (const player of new Set(line.map((a) => a.id))) {
      const actions = line.filter((a) => a.id === player);
      if (actions.some((a) => a.controller !== actions[0].controller)) continue;
      const stats = actions[0].controller === "temporary" ? standIns : players;
      const cards = shown?.find((s) => s.playerId === player)?.hole.map(cardIndex);
      stats.set(player, learn(stats.get(player) ?? {}, actions, cards));
    }
  }

  return {
    record,
    snapshot(temporary: ReadonlySet<string> = new Set()): Context {
      const profiles = new Map(players);
      for (const id of temporary) profiles.set(id, standIns.get(id) ?? {});
      return { line: finished ? [] : line, profiles };
    },
  };
}
