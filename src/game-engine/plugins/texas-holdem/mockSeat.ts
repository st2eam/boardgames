import type { AiSeat } from "@/game-engine/ai";
import { createRng, type PlayerId } from "@/game-engine/core";
import { POSITION_TABLES, type Position } from "@/lib/texas-holdem/strategy";
import { cardIndex, yieldForInput } from "./localEquity";
import { buildRanges, comboWeights, position } from "./ranges";
import { adjustment, type Context } from "./observations";
import { evaluate } from "./value";
import { solveRiver } from "./riverSolver";
import type { projectHoldemView } from "./projectView";
import type { HoldemAction } from "./state";

type View = ReturnType<typeof projectHoldemView>;
type Hero = NonNullable<View["you"]>;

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

interface StrategyOptions {
  random?: typeof createRng;
  onRecovery?: (reason: "range-conflict" | "timeout-or-error" | "illegal") => void;
}

async function decide(view: View, hero: Hero, context: Context, options: StrategyOptions): Promise<HoldemAction> {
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

  const count = view.seats.filter((s) => s.holeCount !== 0).length;
  const pressure = rivals.reduce((sum, s) =>
    sum + adjustment(context.profiles.get(s.id), "foldRaise", 0.61), 0) / rivals.length;
  if (preflop && current <= bb && canRaise) {
    const limpers = rivals.filter((s) => s.streetBet === bb && !s.isBigBlind).length;
    const late = pos === "BTN" || pos === "CO" || pos === "SB";
    const steal = late && !limpers && pressure > 0.035 && (suited || hi >= 11) && mix < pressure * 3;
    const marginal = !pair && hi < 14 && lo < 10 && (!suited || hi - lo > 3);
    const tight = marginal && (limpers >= 2 || (depth < 27 && count >= 4) ||
      (count > 6 && pos === "UTG") || pressure < -0.12);
    if (steal || (!tight && opening(hero, pos, count - 1, depth, mix))) {
      const size = (pos === "SB" || pos === "BB" ? 3.5 : depth < 35 ? 2 : 2.5) + limpers;
      return raiseTo(depth <= 10 ? effective : size * bb);
    }
    return passive((pos === "SB" && limpers > 0 && suited) ||
      (pos === "BTN" && hu && lo >= 4 && mix < 0.55));
  }

  const line = context.line.filter((a) => a.hand === view.handNumber && a.street === view.street);
  const raises = line.filter((a) => a.fullRaise);
  const last = raises.at(-1);
  const stage = raises.length || (current > bb ? (current >= 8 * bb ? 2 : 1) : 0);
  const callers = line.filter((a) => a.type === "call" && a.seq > (last?.seq ?? 0)).length;
  if (preflop) {
    const opener = last && position(view.seats, last.id);
    const steal = opener === "BTN" || opener === "SB" || opener === "CO";
    const wide = adjustment(context.profiles.get(last?.id ?? ""), "pfr", 0.2) > 0.065;
    const squeeze = stage === 1 && callers > 0;
    const bluff = suited && hi === 14 && lo <= 5 && stage === 1 && current <= 4 * bb &&
      depth >= 50 && mix < (squeeze ? 0.24 : 0.12) + pressure;
    const value = premium || (stage === 1 && (pair && hi >= (steal || wide ? 9 : 11) ||
      hi === 14 && lo === 12 && (suited || steal || wide)));
    if (pair && hi >= 13 && stage >= 2) return raiseTo(effective);
    if (canRaise && (value || bluff) && (stage === 1 || (premium && stage === 2 && current <= 14 * bb))) {
      const factor = stage === 2 ? (inPosition ? 2.25 : 2.6) : (inPosition ? 3.1 : 3.9) + callers;
      const size = current * factor;
      return raiseTo(size >= 0.35 * effective ? effective : size);
    }
    if (!pair && !suited && lo < 9 && hi < 14 && call >= 2 * bb && count > 2 &&
        call > view.potTotal * 0.16) return passive(false);
  }

  const board = view.board.map(cardIndex);
  const hole = hero.hole.map(cardIndex);
  const started = performance.now();
  const ranges = buildRanges(view, board, hole, context);
  if (performance.now() - started >= 8) await yieldForInput();
  const seed = [id, view.handNumber, current, ...board, ...hole].join("-");
  const targets = canRaise && !preflop ? [...new Set([0.34, 0.72, 1.16].map((fraction) => {
    const target = current + Math.round((view.potTotal + call) * fraction);
    return Math.max(min, Math.min(effective, target >= effective * 0.83 ? effective : target));
  }))] : [];
  const { equity, pot, passive: callEV, candidates } =
    await evaluate(view, board, hole, ranges, targets, inPosition, seed, options.random,
      () => options.onRecovery?.("range-conflict"));
  const price = call / Math.max(1, pot);
  const spr = Math.max(0, effective - current) / Math.max(1, pot);
  if (preflop) {
    if (pair && hi >= 13) return raiseTo(effective);
    const playable = pair || suited || lo >= 10;
    const margin = (inPosition ? 0.035 : 0.08) + (playable ? 0 : 0.1) +
      (stage >= 2 && !premium ? 0.05 : 0) + (rivals.length > 2 && !pair ? 0.03 : 0);
    const setMine = pair && depth >= 18 * call / bb && price <= 0.34;
    return passive(setMine || equity >= price + (spr === 0 ? 0 : margin));
  }

  const { draw, texture, fold, blocked, advantage, nuts, aggression } = ranges;
  const best = candidates.sort((a, b) => b.ev - a.ev)[0];
  const edge = best ? (best.ev - Math.max(0, callEV)) / pot : -Infinity;
  const value = equity >= (call ? 0.79 : hu ? 0.59 : 0.54);
  const trap = hu && !call && !texture.wet && board.length < 5 && mix > 0.92;
  if (best && value && !trap && edge > -0.025) return raiseTo(best.to);

  const blocker = Math.min(0.2, Math.max(-0.08, blocked * 0.8)) + (hi === 14 ? 0.045 : 0);
  const leverage = Math.max(-0.14, Math.min(0.18, advantage + nuts));
  const light = !call && hu && equity < 0.37 && (inPosition || blocker > 0.08 || hi === 14);
  if (hu && board.length === 5 && paid === 0 && (call || canRaise)) {
    const wager = call || best.to - paid;
    const own = comboWeights(ranges.publicHands, ranges.own.weights);
    const rival = comboWeights(ranges.publicHands, ranges.rivals[0].weights);
    // A facing bet is already evidence in the posterior used for EV.
    // Solve the restricted subgame from the range BEFORE that bet.
    const prior = call && line.at(-1)?.type === "raise" ?
      buildRanges(view, board, hole, { ...context, line: context.line.slice(0, -1) }) : null;
    const bettor = prior ? comboWeights(prior.publicHands, prior.rivals[0].weights) : rival;
    const policy = await solveRiver(board, hole, pot - 2 * call, Math.min(wager, effective),
      call ? bettor : own, call ? own : rival);
    if (call) return passive(equity >= 0.5 ||
      (callEV >= -pot * 0.025 && mix < policy.call + aggression + blocker));
    if (light && mix < Math.max(blocker, hi === 14 ? 0.05 : 0, policy.bet * 0.54) + fold + leverage && edge > -0.26) {
      return raiseTo(wager);
    }
  }
  const semi = draw && equity > price && mix < (call ? 0.14 : 0.55) + fold + leverage;
  const bluff = light && mix < 0.16 + fold * 1.6 + blocker + leverage - (texture.wet ? 0.08 : 0);
  // A table repeatedly releasing to small bets can be attacked even when
  // only high cards remain. Drop the play as soon as calls become frequent.
  if (best && hu && !call && inPosition && fold > 0.055 && equity < 0.48 &&
      best.fold > 0.48 && edge > 0 && mix < Math.min(0.78, fold * 4)) return raiseTo(best.to);
  if (best && hu && (semi || bluff) && spr > 0.8 && edge > (semi ? -0.12 : -0.07)) {
    return raiseTo(best.to);
  }
  const caution = call && price > 0.15 ? (last?.raisesBefore ? 0.075 : 0.025) - aggression * 0.32 : 0;
  return passive(callEV >= pot * caution || equity >= 0.5);
}

/** Local chart, range-weighted simulation and a restricted HU river solver. */
export function createAggressiveHoldemSeat(id: PlayerId, options: StrategyOptions = {}): AiSeat {
  return {
    id,
    async think(raw, opts) {
      const view = raw as View;
      if (view.you?.id !== id || view.you.hole.length !== 2 || !view.legal.length) {
        throw new Error("missing private view or legal actions for Hold'em seat");
      }
      opts?.onProgress?.({ note: "本地策略计算中" });
      const context = opts?.localContext as Context | undefined;
      let action: HoldemAction;
      try {
        if (opts?.localFallback) throw new Error("local retry");
        action = await decide(view, view.you, context ?? { line: [], profiles: new Map() }, options);
      } catch {
        options.onRecovery?.(opts?.localFallback ?? "timeout-or-error");
        const check = view.legal.some((a) => a.type === "check");
        const cheap = view.you.toCall <= view.potTotal / 8;
        action = { type: check ? "check" : cheap ? "call" : "fold", playerId: id, payload: {} };
      }
      const speak = { check: "过", call: "跟", fold: "弃牌", raise: "加注" }[action.type];
      return { action: { ...action, payload: action.payload ?? {} }, speak };
    },
  };
}
