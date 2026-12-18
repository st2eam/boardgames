import type { Position } from "@/lib/texas-holdem/strategy";
import { combinations, hasDraw, strength, type Combo } from "./localEquity";
import { adjustment, shownShift, type Context, type Table } from "./observations";

type Seat = Table["seats"][number];
export function position(seats: Seat[], id: string): Position | "BB" {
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

const all = combinations([]);
export const startingHands = Object.freeze(all.map((c) => Object.freeze(c)));
export const keyOf = (a: number, b: number) => Math.min(a, b) * 52 + Math.max(a, b);
const space = 52 * 52;

export function texture(board: number[]) {
  const ranks = new Set(board.map((c) => c % 13 + 2));
  const paired = ranks.size < board.length;
  if (ranks.has(14)) ranks.add(1);
  const suited = Math.max(...[0, 1, 2, 3].map((s) =>
    board.filter((c) => (c / 13 | 0) === s).length));
  let connected = 0;
  for (let i = 1; i <= 10; i++) {
    let n = 0;
    for (let j = i; j < i + 5; j++) n += Number(ranks.has(j));
    connected = Math.max(connected, n);
  }
  return { paired, suited, connected, wet: suited >= 3 || connected >= 3 || (suited === 2 && connected >= 2) };
}

// Cache board ranks only inside this decision. Each historical street uses
// its own board, including draws which later missed.
function rankBoard(board: number[]) {
  const combos = board.length ? combinations(board) : startingHands;
  const rank = new Float64Array(space), draw = new Uint8Array(space);
  for (let i = 0; i < combos.length;) {
    let j = i + 1;
    while (j < combos.length && combos[j].score === combos[i].score) j++;
    const mid = (i + j) / (2 * combos.length);
    for (; i < j; i++) {
      const c = combos[i], k = keyOf(c.a, c.b);
      rank[k] = board.length ? mid : c.prior;
      draw[k] = Number(c.draw);
    }
  }
  return { combos, rank, draw };
}

export function buildRanges(v: Table, board: number[], hole: number[], context: Context) {
  const { profiles, line } = context;
  const now = rankBoard(board);
  const streets = new Map([[board.length, now]]);
  const visible = now.combos.filter((c) => !hole.includes(c.a) && !hole.includes(c.b));
  const seats = v.seats.filter((s) => !s.folded);
  const count = v.seats.filter((s) => s.holeCount !== 0).length;
  const hero = keyOf(hole[0], hole[1]);
  const weighted = seats.map((seat) => {
    const actions = line.filter((a) => a.id === seat.id && a.hand === v.handNumber);
    const profile = profiles.get(seat.id);
    const pos = position(v.seats, seat.id);
    const late = pos === "BTN" || pos === "SB" || pos === "CO";
    const weights = new Float64Array(space);
    for (const c of now.combos) weights[keyOf(c.a, c.b)] = 1;
    if (!actions.length && !line.length) {
      // Standalone consumers can supply a projected view without an observer.
      const power = (seat.streetBet ?? 0) > v.bigBlind ? 1.8 : (seat.handBet ?? 0) > v.bigBlind ? 1 : 0;
      for (const c of now.combos) weights[keyOf(c.a, c.b)] = c.prior ** power;
    }
    for (const a of actions) {
      if (!a.board.length) {
        const raise = a.type === "raise";
        const three = a.raisesBefore >= 1 && raise;
        const looseness = adjustment(profile, three ? "threeBet" : raise ? "pfr" : "vpip",
          three ? 0.09 : raise ? 0.2 : 0.31);
        const power = (three ? (a.raisesBefore >= 2 ? 7 : a.callers ? 3.1 : 4) :
          raise ? (count === 2 ? 0.48 : late ? 1.05 : 1.95) :
          a.raisesBefore ? (pos === "BB" ? 0.65 : 1.25) : 0.45) *
          (a.depth <= 18 ? 0.72 : count > 6 && !late ? 1.15 : 1) * (1 - 2.4 * looseness);
        for (const c of now.combos) {
          const k = keyOf(c.a, c.b);
          const premium = c.prior > 0.9;
          const elite = c.a % 13 === c.b % 13 && c.a % 13 >= 10;
          if (a.type === "check") weights[k] *= premium ? 0.28 : 1;
          else {
            const cap = !raise && a.canRaise && premium ? (elite ? 0.14 : 0.43) : 1;
            const narrow = (three || a.to > 10 * v.bigBlind) && !elite && c.prior < 0.95;
            weights[k] *= Math.max(0.0001, c.prior ** power * cap * (narrow ? 0.26 : 1));
          }
        }
        continue;
      }
      if (!streets.has(a.board.length)) streets.set(a.board.length, rankBoard(a.board));
      const { rank, draw } = streets.get(a.board.length)!;
      const bluff = adjustment(profile, "aggression", 0.31) + shownShift(profile, a);
      const loose = -adjustment(profile, "foldBet", 0.44);
      const pressure = Math.min(1.5, a.size) + (a.raisesBefore ? 0.6 : 0);
      for (const c of now.combos) {
        const k = keyOf(c.a, c.b), q = rank[k];
        const high = q * q * q * q;
        const equityDraw = draw[k] * 0.52;
        const likelihood = a.type === "check" ? 1 - 0.6 * high :
          a.type === "call" ? Math.max(0.045, 0.09 + loose + q * q + equityDraw -
            (a.canRaise ? 0.62 * high * high : 0) - 0.24 * a.price / a.pot) :
          Math.max(0.018, (0.105 + bluff * 0.76) / (1 + pressure) + equityDraw +
            2.6 * high * (1 - Math.min(0.94, pressure * 0.65) * (1 - high)));
        weights[k] *= likelihood;
      }
    }
    let sum = 0, mean = 0, nuts = 0, blocked = 0, removed = 0;
    for (const c of now.combos) {
      const k = keyOf(c.a, c.b), w = weights[k], top = now.rank[k] >= 0.965;
      sum += w;
      mean += w * now.rank[k];
      if (top) nuts += w;
      if (hole.includes(c.a) || hole.includes(c.b)) {
        removed += w;
        if (top) blocked += w;
      }
    }
    return {
      seat, weights, mean: mean / sum, nuts: nuts / sum,
      blocker: (nuts ? blocked / nuts : 0) - removed / sum,
      fold: adjustment(profile, "foldBet", 0.44),
      aggression: adjustment(profile, "aggression", 0.31),
    };
  });
  const own = weighted.find((r) => r.seat.id === v.you!.id)!;
  const rivals = weighted.filter((r) => r !== own);
  const average = (fn: (r: typeof own) => number) => rivals.reduce((s, r) => s + fn(r), 0) / rivals.length;
  return {
    own, rivals, visible, publicHands: now.combos, rank: now.rank,
    advantage: own.mean - average((r) => r.mean),
    nuts: own.nuts - average((r) => r.nuts),
    blocked: average((r) => r.blocker), fold: average((r) => r.fold),
    aggression: average((r) => r.aggression),
    texture: texture(board), percentile: now.rank[hero],
    draw: hasDraw(board, hole[0], hole[1]),
    category: board.length ? strength(board, hole[0], hole[1]) >>> 20 : 0,
  };
}

export function comboWeights(combos: readonly Combo[], weights: Float64Array) {
  return combos.map((c) => weights[keyOf(c.a, c.b)]);
}
