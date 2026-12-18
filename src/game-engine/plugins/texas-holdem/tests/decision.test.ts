import { describe, expect, it, vi } from "vitest";
import { createRng } from "@/game-engine/core";
import { applyHoldemAction, createHoldemState, validateHoldemAction } from "../rules";
import { projectHoldemView } from "../projectView";
import { createAggressiveHoldemSeat } from "../mockSeat";
import { cardIndex, runouts, sampleIndex, share } from "../localEquity";
import { buildRanges, keyOf, startingHands, texture } from "../ranges";
import { createHoldemObserver } from "../observations";
import { evaluate, potLayers } from "../value";
import type { HoldemAction } from "../state";

function game(n: number, seed: string) {
  return createHoldemState({
    playerIds: Array.from({ length: n }, (_, i) => "p" + i), playerNames: {}, seed,
  }, { rng: createRng(seed) });
}

function flop(n: number) {
  let state = game(n, "adaptive");
  while (!state.board.length) {
    const p = state.players[state.toActIndex];
    state = applyHoldemAction(state, { type: p.streetBet < state.currentBet ? "call" : "check", playerId: p.id }).state;
  }
  return projectHoldemView(state, state.players[state.toActIndex].id);
}

describe("adaptive range evaluation", () => {
  it("indexes every unordered hand exactly once, including all suits", () => {
    expect(new Set(startingHands.map(({ a, b }) => keyOf(b, a))).size).toBe(1326);
    expect(texture([0, 1, 2])).toMatchObject({ wet: true, suited: 3, connected: 3 });
    expect(texture([0, 13, 31])).toMatchObject({ paired: true, wet: false });
  });

  it("terminates concentrated draws with a legal disjoint hand", () => {
    const used = new Int32Array(52);
    used[0] = 1;
    const cdf = new Float64Array(startingHands.length).fill(1);
    const recover = vi.fn();
    const i = sampleIndex(startingHands, cdf, used, 1, createRng("collision"), recover);
    expect(recover).toHaveBeenCalledOnce();
    expect(startingHands[i].a).not.toBe(0);
  });

  it("removes unmatchable chips, pays the main pot separately and retains folded money", () => {
    const v = flop(4);
    const [short, deep, dead] = v.seats.filter((s) => s.id !== v.you!.id);
    Object.assign(short, { handBet: 20, allIn: true, stack: 0 });
    Object.assign(deep, { handBet: 250 });
    Object.assign(dead, { handBet: 30, folded: true });
    const layers = potLayers(v, 100, new Map());
    expect(layers).toEqual([{ cap: 20, amount: 80 }, { cap: 100, amount: 170 }]);
    expect(share(new Int32Array([9, 4]), 5, [20, 100], layers)).toBe(170);
    expect(share(new Int32Array([5, 5]), 5, [20, 100], layers)).toBeCloseTo(80 / 3 + 85);
  });

  it("shares deals across sizes, with bounded refinement and exact HU river enumeration", async () => {
    const v = flop(2);
    const hole = v.you!.hole.map(cardIndex);
    const board = v.board.map(cardIndex);
    const context = createHoldemObserver().snapshot();
    const ranges = buildRanges(v, board, hole, context);
    const run = (sizes: number[]) => evaluate(v, board, hole, ranges, sizes, true, "fixed");
    const first = await run([2, 4, 7]);
    const second = await run([7, 4, 2]);
    expect(first.candidates).toEqual(second.candidates.reverse());
    expect(first.equity).toBe(second.equity);
    expect([1024, 2048]).toContain(first.samples);
    const river = [...board, ranges.visible[0].a, ranges.visible[0].b];
    const exact = await evaluate(v, river, hole, buildRanges(v, river, hole, context), [2, 4], true, "exact");
    expect(exact).toMatchObject({ samples: 990, implied: 0, reverse: 0 });
    const cdf = Float64Array.from(ranges.visible, (_, i) => i + 1);
    for (const refine of [true, false]) {
      const visits = vi.fn();
      await runouts(board, hole, ranges.visible, [cdf], createRng("bound"), visits, 16, () => refine);
      expect(visits).toHaveBeenCalledTimes(refine ? 32 : 16);
    }
  });

  it("replays under a different yield schedule without revealing cards", async () => {
    const v = flop(6);
    const bot = createAggressiveHoldemSeat(v.you!.id);
    const decision = await bot.think(v);
    for (const s of v.seats) if (s.id !== v.you!.id) s.hole = [{ id: "As" }, { id: "Ad" }];
    const yieldTask = vi.fn(async () => {});
    vi.stubGlobal("scheduler", { yield: yieldTask });
    let time = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => time += 10);
    try {
      expect(await bot.think(v)).toEqual(decision);
      expect(yieldTask).toHaveBeenCalled();
    } finally {
      clock.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("avoids repeating a failed calculation on an invalid response or timeout", async () => {
    const v = flop(2);
    const random = vi.fn(() => { throw new Error("unavailable"); });
    const onRecovery = vi.fn();
    const bot = createAggressiveHoldemSeat(v.you!.id, { random, onRecovery });
    for (const localFallback of [undefined, "illegal", "timeout-or-error"] as const) {
      expect((await bot.think(v, { localFallback })).action.type).toBe("check");
    }
    expect(random).toHaveBeenCalledOnce();
    expect(onRecovery).toHaveBeenCalledTimes(3);
  });

  it.each([2, 3, 4, 5, 6, 7, 8, 9])("keeps %i local seats legal throughout the room", async (n) => {
    const memory = createHoldemObserver();
    const onRecovery = vi.fn();
    for (let hand = 1; hand <= 5; hand++) {
      let state = game(n, "room-" + n + "-" + hand);
      state.handNumber = hand;
      for (let seq = 1; state.phase === "playing"; seq++) {
        expect(seq).toBeLessThan(300);
        const id = state.players[state.toActIndex].id;
        const { action } = await createAggressiveHoldemSeat(id, { onRecovery })
          .think(projectHoldemView(state, id), { localContext: memory.snapshot() });
        expect(validateHoldemAction(state, action as HoldemAction)).toBe(true);
        const result = applyHoldemAction(state, action as HoldemAction);
        memory.record(projectHoldemView(state, null), action as HoldemAction, result.events, seq, "ai");
        state = result.state;
      }
      expect(state.players.reduce((sum, p) => sum + p.stack, 0)).toBe(n * 200);
    }
    expect(onRecovery.mock.calls.every(([reason]) => reason === "range-conflict")).toBe(true);
  });
});
