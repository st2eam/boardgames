import { createRng } from "@/game-engine/core";
import type { Table } from "./observations";
import { runouts, share, type Layer } from "./localEquity";
import { keyOf, type buildRanges } from "./ranges";

type Ranges = ReturnType<typeof buildRanges>;

// Existing commitments (including folded money) and only the additional
// matched chips. Any excess over the hero's cap belongs to other side pots.
export function potLayers(v: Table, cap: number, extra: Map<string, number>): Layer[] {
  const hero = v.you!;
  if (!v.seats.every((s) => Number.isFinite(s.handBet)) || !cap) {
    return [{ amount: v.potTotal + cap - (hero.handBet ?? hero.streetBet) +
      [...extra.values()].reduce((a, b) => a + b, 0), cap: 0 }];
  }
  const committed = v.seats.map((s) =>
    s.id === hero.id ? cap : Math.min(cap, s.handBet + (extra.get(s.id) ?? 0)));
  const levels = new Set([cap]);
  v.seats.forEach((s, i) => {
    if (!s.folded && (s.allIn || extra.get(s.id) === s.stack)) levels.add(committed[i]);
  });
  let prev = 0;
  return [...levels].sort((a, b) => a - b).map((level) => {
    const amount = committed.reduce((sum, bet) => sum + Math.max(0, Math.min(bet, level) - prev), 0);
    prev = level;
    return { amount, cap: level };
  });
}

function total(layers: Layer[]) {
  return layers.reduce((s, l) => s + l.amount, 0);
}

export async function evaluate(
  v: Table, board: number[], hole: number[], ranges: Ranges,
  targets: number[], inPosition: boolean, seed: string,
  random = createRng, onConflict?: () => void,
) {
  const hero = v.you!, call = hero.toCall;
  const cap = (hero.handBet ?? hero.streetBet) + call;
  const layers = potLayers(v, cap, new Map());
  const pot = total(layers);
  const { rivals, visible, rank, draw, percentile, texture } = ranges;
  const caps = rivals.map(({ seat: s }) => s.allIn ? s.handBet : cap);
  const distributions = rivals.map(({ weights }) => {
    const cdf = new Float64Array(visible.length);
    let sum = 0;
    visible.forEach(({ a, b }, i) => { cdf[i] = sum += weights[keyOf(a, b)]; });
    return cdf;
  });
  const rng = random(seed);
  const response = random(seed + "-responses");
  const uniform = new Float64Array(rivals.length);
  const active = new Int32Array(rivals.length);
  const future = board.length > 0 && board.length < 5;
  const open = rivals.filter(({ seat }) => !seat.allIn);
  const behind = Math.max(0, Math.min(hero.stack - call, Math.max(0,
    ...open.map(({ seat }) => (seat.stack ?? hero.stack) + (seat.streetBet ?? 0) - v.currentBet))));
  // Future transfers are estimates, switched off when nobody can bet again.
  const implied = future && draw ? Math.min(behind, pot) * (inPosition ? 0.21 : 0.13) : 0;
  const reverse = future && !draw && percentile < 0.88 && call > 0.1 * pot ?
    Math.min(behind, pot) * ((texture.wet ? 0.055 : 0.025) + (inPosition ? 0 : 0.027)) : 0;
  const candidates = targets.map((to) => {
    const risk = to - hero.streetBet;
    const raise = risk - call;
    const price = raise / Math.max(1, pot);
    const nextCap = cap + raise;
    const cache = new Map<number, Layer[]>();
    const calls = rivals.map(({ seat: s }) =>
      s.allIn ? 0 : Math.min(s.stack ?? hero.stack, to - (s.streetBet ?? v.currentBet)));
    const limits = rivals.map(({ seat: s }, i) => Math.min(nextCap, (s.handBet ?? cap) + calls[i]));
    function outcome(mask: number) {
      const known = cache.get(mask);
      if (known) return known;
      const extra = new Map<string, number>();
      rivals.forEach(({ seat }, i) => { if (mask & (1 << i)) extra.set(seat.id, calls[i]); });
      const result = potLayers(v, nextCap, extra);
      cache.set(mask, result);
      return result;
    }
    return { to, price, risk, raise, calls, limits, outcome, sum: 0, folds: 0 };
  });
  let mass = 0, won = 0;
  const passive = () => won / mass - call + implied * won / mass - reverse * (1 - won / mass / pot);
  const values = () => candidates.map((c) => ({ to: c.to, ev: c.sum / mass, fold: c.folds / mass }));
  const batch = Math.ceil(2048 / (rivals.length + 1));
  const samples = await runouts(board, hole, visible, distributions, rng, (ours, scores, indices, w) => {
    mass += w;
    won += w * share(scores, ours, caps, layers);
    if (!candidates.length) return;
    if (rivals.length > 1) for (let i = 0; i < rivals.length; i++) uniform[i] = response.next();
    for (const c of candidates) {
      let mask = 0, fold = 0, reRaise = 0;
      for (let i = 0; i < rivals.length; i++) {
        const hand = visible[indices[i]];
        const q = rank[keyOf(hand.a, hand.b)];
        const { seat, aggression, fold: tendency } = rivals[i];
        const cutoff = 0.32 + 0.23 * Math.min(1.5, c.price) + tendency -
          (hand.draw ? 0.31 : 0) - (call ? 0.12 : 0);
        const chance = seat.allIn ? 0 : Math.min(0.975, Math.max(0.01, 0.5 + 2.25 * (cutoff - q)));
        // HU integrates both branches exactly. Multiway uses correlated
        // uniforms across sizes, preserving short all-ins under every mask.
        if (rivals.length === 1) fold = chance;
        if (rivals.length > 1 && uniform[i] < chance) active[i] = -1;
        else {
          mask |= 1 << i;
          active[i] = scores[i];
          if (seat.stack > c.calls[i] && hero.stack > c.risk) {
            reRaise = Math.max(reRaise, Math.min(0.7, Math.max(0,
              0.025 + aggression * 0.35 + 0.5 * q ** 12)));
          }
        }
      }
      if (!mask) fold = 1;
      const called = share(active, ours, c.limits, c.outcome(mask)) - c.risk;
      // One further raise: release marginal hands or contest a matched
      // additional wager, bounded by what both players have left.
      const extra = Math.max(0, Math.min(c.raise * 1.7, behind - c.raise));
      const raised = percentile < 0.87 && !draw ? -c.risk :
        called + (called > 0 ? extra : -extra);
      c.sum += w * (fold * (pot - call) + (1 - fold) * (called + reRaise * (raised - called)));
      c.folds += w * fold;
    }
  }, batch, () => {
    const ranked = [passive(), ...values().map((c) => c.ev)];
    if (call) ranked.push(0);
    ranked.sort((a, b) => b - a);
    return ranked[0] - ranked[1] < pot * 0.065;
  }, onConflict);
  return { equity: won / mass / pot, passive: passive(), candidates: values(),
    pot, samples, implied, reverse };
}
