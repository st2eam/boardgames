// Small, private-view-only evaluator for batched rollouts. Settlement continues
// to use handEval.ts. The differential test checks this packing against it.
import type { Rng } from "@/game-engine/core";
import { buildDeck, SUITS, type Card } from "./cards";

const deck = buildDeck();
type Face = { rank: number; suit: string };
export function cardIndex(card: Face): number {
  return SUITS.indexOf(card.suit as Card["suit"]) * 13 + card.rank - 2;
}

function straight(mask: number): number {
  if (mask & (1 << 14)) mask |= 2; // ace can also be low
  const pairs = mask & (mask << 1);
  return 31 - Math.clz32(pairs & (pairs << 2) & (mask << 4));
}

function kickers(mask: number, n: number): number {
  let value = 0;
  for (let k = 0; k < n; k++) {
    const rank = 31 - Math.clz32(mask);
    value = value * 16 + rank;
    mask ^= 1 << rank;
  }
  return value;
}

// Each category has its own 20 bits of tie-breakers, ordered high to low.
const unit = 1 << 20;
export function strength(board: number[], a: number, b: number): number {
  let ranks = 0, pairs = 0, trips = 0, quads = 0;
  const suits = [0, 0, 0, 0];
  for (let i = -2; i < board.length; i++) {
    const card = i === -2 ? a : i === -1 ? b : board[i];
    const bit = 1 << deck[card].rank;
    quads |= trips & bit;
    trips |= pairs & bit;
    pairs |= ranks & bit;
    ranks |= bit;
    suits[(card / 13) | 0] |= bit;
  }
  let flush = 0;
  for (const suit of suits) {
    let rest = suit;
    for (let i = 0; i < 4; i++) rest &= rest - 1;
    if (!rest) continue;
    const high = straight(suit);
    if (high > 0) return 8 * unit + high;
    flush = 5 * unit + kickers(suit, 5);
  }
  if (quads) return 7 * unit + kickers(quads, 1) * 16 + kickers(ranks ^ quads, 1);
  const trip = 31 - Math.clz32(trips);
  if (trips && (pairs ^ (1 << trip))) {
    return 6 * unit + trip * 16 + kickers(pairs ^ (1 << trip), 1);
  }
  if (flush) return flush;
  const high = straight(ranks);
  if (high > 0) return 4 * unit + high;
  if (trips) return 3 * unit + trip * 256 + kickers(ranks ^ trips, 2);
  if (pairs & (pairs - 1)) {
    const top = kickers(pairs, 2);
    const other = ranks ^ (1 << (top >> 4)) ^ (1 << (top & 15));
    return 2 * unit + top * 16 + kickers(other, 1);
  }
  if (pairs) return unit + kickers(pairs, 1) * 4096 + kickers(ranks ^ pairs, 3);
  return kickers(ranks, 5);
}

export function hasDraw(board: number[], a: number, b: number): boolean {
  if (board.length !== 3 && board.length !== 4) return false;
  let mask = 0;
  const suits = [0, 0, 0, 0];
  for (const c of [...board, a, b]) {
    mask |= 1 << deck[c].rank;
    suits[(c / 13) | 0]++;
  }
  if (suits[(a / 13) | 0] === 4 || suits[(b / 13) | 0] === 4) return true;
  if (straight(mask) > 0) return false;
  if (mask & (1 << 14)) mask |= 2;
  let outs = 0;
  for (let low = 1; low <= 10; low++) {
    const missing = (31 << low) & ~mask;
    if (!(missing & (missing - 1))) outs |= missing;
  }
  return !!(outs & (outs - 1));
}

export type Combo = { a: number; b: number; score: number; prior: number; draw: boolean };

// Relative preflop range weights. These parameters are heuristics and can be
// replaced independently of the showdown and single-bet river calculations.
function prior(a: Card, b: Card): number {
  const hi = Math.max(a.rank, b.rank), lo = Math.min(a.rank, b.rank);
  if (hi === lo) return 0.58 + lo * 0.03;
  const suited = a.suit === b.suit;
  const connected = hi - lo <= 2;
  if (hi === 14 && lo >= 12) return 1;
  if (lo >= 10) return suited ? 0.9 : 0.61;
  if (hi === 14) return suited ? 0.79 : 0.32;
  if (suited && (connected || hi >= 12)) return 0.5;
  if (suited || (connected && lo >= 6)) return 0.21;
  return 0.065;
}

export function combinations(board: number[], known: number[] = []): Combo[] {
  const dead = new Set([...board, ...known]);
  const result: Combo[] = [];
  for (let a = 0; a < 52; a++) {
    if (dead.has(a)) continue;
    for (let b = a + 1; b < 52; b++) {
      if (dead.has(b)) continue;
      result.push({
        a, b,
        score: board.length ? strength(board, a, b) : 0,
        prior: prior(deck[a], deck[b]),
        draw: hasDraw(board, a, b),
      });
    }
  }
  return result.sort((x, y) => x.score - y.score);
}

// A scheduling deadline can affect how often we yield, never which or how
// many samples we evaluate. Safari and older browsers use the timer fallback.
export async function yieldForInput(): Promise<void> {
  const { scheduler } = globalThis as { scheduler?: { yield?: () => Promise<void> } };
  if (scheduler?.yield) await scheduler.yield();
  else await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

export type Opponent = {
  priorPower: number;
  pressure: number;
  // Maximum total contribution if this opponent calls. Short all-ins
  // compete only for the layers to which they contributed.
  cap: number;
};

function range(combos: Combo[], seat: Opponent) {
  const cdf = new Float64Array(combos.length);
  let sum = 0;
  for (let i = 0; i < combos.length;) {
    let end = i + 1;
    while (end < combos.length && combos[end].score === combos[i].score) end++;
    const percentile = (i + end) / (2 * combos.length);
    for (; i < end; i++) {
      const { prior, draw } = combos[i];
      const betWeight = 0.12 + 2.9 * percentile ** 5 + (draw ? 0.6 : 0);
      sum += prior ** seat.priorPower * (1 + seat.pressure * (betWeight - 1));
      cdf[i] = sum;
    }
  }
  return cdf;
}

function drawCombo(cdf: Float64Array, rng: Rng): number {
  let lo = 0, hi = cdf.length - 1;
  const value = rng.next() * cdf[hi];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (value < cdf[mid]) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

export interface Layer {
  cap: number;
  amount: number;
}

export function sampleIndex(
  combos: readonly Combo[], cdf: Float64Array, used: Int32Array, n: number, rng: Rng, onConflict?: () => void,
) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const i = drawCombo(cdf, rng), c = combos[i];
    if (used[c.a] !== n && used[c.b] !== n) return i;
  }
  onConflict?.();
  // Conditional weighted draw when the range is very concentrated.
  let chosen = -1, sum = 0;
  for (let i = 0; i < combos.length; i++) {
    const { a, b } = combos[i];
    if (used[a] === n || used[b] === n) continue;
    const w = cdf[i] - (cdf[i - 1] ?? 0);
    sum += w;
    if (chosen < 0 || rng.next() * sum < w) chosen = i;
  }
  if (chosen < 0) throw new Error("no disjoint hands");
  return chosen;
}

export function share(scores: Int32Array, hero: number, caps: number[], layers: Layer[]) {
  let amount = 0;
  for (const layer of layers) {
    let winners = 1;
    for (let i = 0; i < scores.length; i++) {
      if (caps[i] < layer.cap || scores[i] < 0) continue;
      if (scores[i] > hero) { winners = 0; break; }
      if (scores[i] === hero) winners++;
    }
    if (winners) amount += layer.amount / winners;
  }
  return amount;
}

type Visit = (hero: number, scores: Int32Array, indices: Int32Array, mass: number) => void;

// Rotate the first sampled seat. One deal is shared by every candidate.
// The clock changes scheduling only, never the sampling budget.
export async function runouts(
  board: number[], hero: number[], combos: readonly Combo[], ranges: Float64Array[],
  rng: Rng, visit: Visit, batch: number, close: () => boolean, onConflict?: () => void,
) {
  let deadline = performance.now() + 8;
  const count = ranges.length;
  const indices = new Int32Array(count), scores = new Int32Array(count);
  if (board.length === 5 && count === 1) {
    const score = strength(board, hero[0], hero[1]);
    for (let i = 0; i < combos.length; i++) {
      indices[0] = i;
      scores[0] = combos[i].score;
      visit(score, scores, indices, ranges[0][i] - (ranges[0][i - 1] ?? 0));
    }
    return combos.length;
  }
  const used = new Int32Array(52);
  for (const c of [...hero, ...board]) used[c] = -1;
  const runout = [...board];
  for (let n = 1; n <= batch * 2; n++) {
    for (let i = 0; i < count; i++) {
      const j = (n + i) % count;
      indices[j] = sampleIndex(combos, ranges[j], used, n, rng, onConflict);
      const c = combos[indices[j]];
      used[c.a] = used[c.b] = n;
    }
    for (let i = board.length; i < 5; i++) {
      let c = rng.int(0, 51);
      for (let attempt = 0; used[c] === -1 || used[c] === n; attempt++) {
        c = attempt < 12 ? rng.int(0, 51) : (c + 1) % 52;
      }
      used[c] = n;
      runout[i] = c;
    }
    for (let i = 0; i < count; i++) {
      const { a, b } = combos[indices[i]];
      scores[i] = strength(runout, a, b);
    }
    visit(strength(runout, hero[0], hero[1]), scores, indices, 1);
    if (n === batch && !close()) return n;
    if (n % 64 === 0 && performance.now() >= deadline) {
      await yieldForInput();
      deadline = performance.now() + 8;
    }
  }
  return batch * 2;
}

export async function showdownShare(
  board: number[], hero: number[], seats: Opponent[], layers: Layer[], rng: Rng,
): Promise<number> {
  const combos = combinations(board, hero);
  const caps = seats.map((s) => s.cap);
  const total = layers.reduce((sum, l) => sum + l.amount, 0);
  let win = 0, sum = 0;
  await runouts(board, hero, combos, seats.map((s) => range(combos, s)), rng,
    (ours, scores, _, mass) => {
      win += mass * share(scores, ours, caps, layers);
      sum += mass;
    }, Math.ceil(4096 / (seats.length + 1)), () => false);
  return win / (sum * total);
}
