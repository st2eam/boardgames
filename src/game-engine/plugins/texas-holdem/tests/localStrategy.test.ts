import { describe, expect, it } from "vitest";
import { createRng } from "@/game-engine/core";
import { buildDeck, cardCode } from "../cards";
import { bestHandScore, compareScores } from "../handEval";
import { combinations, showdownShare, strength } from "../localEquity";
import { createAggressiveHoldemSeat } from "../mockSeat";
import { projectHoldemView } from "../projectView";
import { solveRiver, solveRiverRanges } from "../riverSolver";
import { applyHoldemAction, createHoldemState, validateHoldemAction } from "../rules";
import type { HoldemAction } from "../state";

const deck = buildDeck();
function cards(faces: string) {
  return faces.split(" ").map((name) => deck.findIndex((c) => cardCode(c) === name));
}

function setup(n: number, seed: string) {
  const ids = Array.from({ length: n }, (_, i) => "player" + i);
  return createHoldemState(
    { playerIds: ids, playerNames: {}, seed },
    { rng: createRng(seed) },
  );
}

describe("local showdown equity", () => {
  it("agrees with the settlement evaluator, including kickers and shared hands", () => {
    const rng = createRng("rollout-and-settlement");
    const deals = [
      "Ac 2c 3c 4c 5c Tc Kc Kd Kh", // wheel straight flush
      "Ac Ad As Ks Kh Kd 6s Ah Qd", // double trips vs quads
      "2c 2h 5c 5h 9c 9h Qd Kd Ah", // three pairs
      "2c 3s 4c 5s 6c Ac Kc 7s 8c", // straight above wheel
      "3s 4s 6s 9s Ts 2s Qs 5s As", // flush kickers
      "Qc Jc Tc Kc Ac 9d 9h 8d 8h", // board plays
    ].map(cards);
    for (let i = 0; i < 1500; i++) {
      deals.push(rng.shuffle(deck.map((_, j) => j)).slice(0, 7 + (i % 3)));
    }
    for (const [a, b, c, d, ...board] of deals) {
      const score = (x: number, y: number) =>
        bestHandScore([...board, x, y].map((index) => deck[index])).score;
      const fast = strength(board, a, b) - strength(board, c, d);
      expect(Math.sign(fast)).toBe(Math.sign(compareScores(score(a, b), score(c, d))));
    }
  });

  it("handles a tied main pot with a short all-in and a separate side pot", async () => {
    const board = cards("As Ks Qs Js Ts");
    const hero = cards("2s 3s");
    const seats = [20, 100].map((cap) => ({ cap, priorPower: 1, pressure: 0.5 }));
    const layers = [{ cap: 20, amount: 60 }, { cap: 100, amount: 160 }];
    const share = await showdownShare(board, hero, seats, layers, createRng("split"));
    expect(share).toBeCloseTo((60 / 3 + 160 / 2) / 220, 10);
  });

  it("discounts a marginal hand against a player who leads into the pot", async () => {
    const board = cards("As 7h 4d 6s Ts");
    const hero = cards("Kc Th");
    const share = (pressure: number) => showdownShare(
      board, hero, [{ cap: 1, priorPower: 1, pressure }],
      [{ cap: 1, amount: 2 }], createRng("bet"),
    );
    expect(await share(1)).toBeLessThan(await share(0));
  });
});

describe("heads-up river bet/call subgame", () => {
  it("matches exhaustive enumeration after removing board and both blockers", async () => {
    const board = cards("Kh 7h 3h 9s Td");
    const hero = cards("Jh Ts");
    expect(combinations(board)).toHaveLength(1081);
    const hands = combinations(board, hero);
    expect(hands).toHaveLength(990);
    const score = strength(board, hero[0], hero[1]);
    let share = 0, total = 0;
    for (const c of hands) {
      total += c.prior;
      share += c.prior * (c.score > score ? 0 : c.score === score ? 0.5 : 1);
    }
    const policy = await solveRiver(board, hero, 20, 15, 1.3, 1);
    expect(policy.equity).toBeCloseTo(share / total, 10);
    expect(policy.call).toBeGreaterThanOrEqual(0);
    expect(policy.call).toBeLessThanOrEqual(1);
  });

  it("keeps the sum of best-response gains below 1% of the pot in a fixed river subgame", async () => {
    // Independent quadratic oracle over all 1,070,190 legal ordered deals.
    // This measures only this board, range pair and bet size.
    const pot = 20, bet = 15;
    const { hands, betFrequency, callFrequency } = await solveRiverRanges(
      cards("Kh 7h 3h 9s Td"), pot, bet, 1, 1,
    );
    let gain = 0, mass = 0;
    for (let i = 0; i < hands.length; i++) {
      let betEdge = 0, callEdge = 0;
      const hero = hands[i];
      for (let j = 0; j < hands.length; j++) {
        const villain = hands[j];
        if (hero.a === villain.a || hero.b === villain.a ||
            hero.a === villain.b || hero.b === villain.b) continue;
        const weight = hero.prior * villain.prior;
        mass += weight;
        const share = hero.score > villain.score ? 1 : hero.score === villain.score ? 0.5 : 0;
        const called = (pot + 2 * bet) * share - bet;
        const betting = pot * (1 - callFrequency[j]) + called * callFrequency[j];
        betEdge += weight * (betting - pot * share);
        callEdge += weight * betFrequency[j] * called;
      }
      gain += Math.max(0, betEdge) - betFrequency[i] * betEdge;
      gain += Math.max(0, callEdge) - callFrequency[i] * callEdge;
    }
    const gap = gain / (mass * pot);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(0.01);
  });

  it("bets and calls with the nuts but never folds a guaranteed split", async () => {
    const nuts = await solveRiver(cards("Qh Jh Th 4c 5d"), cards("Ah Kh"), 12, 9, 1, 1);
    expect(nuts.bet).toBeGreaterThan(0.99);
    expect(nuts.call).toBeGreaterThan(0.99);
    const split = await solveRiver(cards("Ac Kc Qc Jc Tc"), cards("Kh 2s"), 5, 200, 1, 1);
    expect(split.equity).toBeCloseTo(0.5, 10);
    expect(split.call).toBeGreaterThan(0.99);
  });
});

describe("offline decisions", () => {
  it("does not read opponents' hidden cards or emit private strength information", async () => {
    let state = setup(3, "visible-only");
    while (!state.board.length) {
      const p = state.players[state.toActIndex];
      state = applyHoldemAction(state, {
        playerId: p.id, type: p.streetBet === state.currentBet ? "check" : "call",
      }).state;
    }
    const id = state.players[state.toActIndex].id;
    const view = projectHoldemView(state, id);
    const seat = createAggressiveHoldemSeat(id);
    const decision = await seat.think(view);
    for (const other of view.seats) {
      if (other.id !== id) {
        Object.defineProperty(other, "hole", { get: () => { throw new Error("hidden"); } });
      }
    }
    const notes: string[] = [];
    const repeat = await seat.think(view, {
      onProgress: (p) => notes.push(p.note ?? ""),
    });
    expect(repeat).toEqual(decision);
    expect(notes).toEqual(["本地策略计算中"]);
  });

  it("opens Q8 suited on the button and folds it under the gun", async () => {
    const state = setup(6, "opening");
    for (const offset of [3, 0]) {
      state.toActIndex = (state.buttonIndex + offset) % 6;
      const hero = state.players[state.toActIndex];
      hero.hole = cards("Qs 8s").map((i) => deck[i]);
      const view = projectHoldemView(state, hero.id);
      const { action } = await createAggressiveHoldemSeat(hero.id).think(view);
      expect(action.type).toBe(offset === 0 ? "raise" : "fold");
    }
  });

  it.each([2, 3, 6, 9])("finishes legal hands at %i seats and conserves chips", async (n) => {
    for (let hand = 0; hand < 8; hand++) {
      let state = setup(n, "offline-" + n + "-" + hand);
      for (let turn = 0; turn < 120 && state.phase === "playing"; turn++) {
        const id = state.players[state.toActIndex].id;
        const view = projectHoldemView(state, id);
        const { action } = await createAggressiveHoldemSeat(id).think(view);
        expect(validateHoldemAction(state, action as HoldemAction)).toBe(true);
        state = applyHoldemAction(state, action as HoldemAction).state;
      }
      expect(state.phase).toBe("finished");
      expect(state.players.reduce((sum, p) => sum + p.stack, 0)).toBe(n * 200);
    }
  });
});
