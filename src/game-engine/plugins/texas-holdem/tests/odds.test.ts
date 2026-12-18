import { describe, expect, it } from "vitest";
import { createRng } from "@/game-engine/core";
import { projectHoldemView } from "../projectView";
import { applyHoldemAction, createHoldemState, validateHoldemAction } from "../rules";
import type { HoldemAction, HoldemState } from "../state";
import { potOdds } from "../ui/odds";

// Stacks before blinds, in preflop action order.
function table(...stacks: number[]) {
  const state = createHoldemState(
    { playerIds: stacks.map((_, i) => `p${i}`), playerNames: {} },
    { rng: createRng("pot-odds") },
  );
  stacks.forEach((stack, offset) => {
    const seat = state.players[(state.toActIndex + offset) % stacks.length];
    seat.stack = stack - seat.handBet;
  });
  return state;
}

function act(s: HoldemState, move: number | "fold" | "check" | "call") {
  const playerId = s.players[s.toActIndex].id;
  const action: HoldemAction = typeof move === "number"
    ? { type: "raise", playerId, payload: { toAmount: move } }
    : { type: move, playerId };
  expect(validateHoldemAction(s, action)).toBe(true);
  return applyHoldemAction(s, action).state;
}

function odds(s: HoldemState) {
  return potOdds(projectHoldemView(s, s.players[s.toActIndex].id));
}

describe("Hold'em pot odds", () => {
  it("prices only the additional call and includes previous streets", () => {
    let s = table(100, 100);
    expect(odds(s)).toEqual({ call: 1, contestable: 4, required: 0.25 });
    s = act(act(act(s, "call"), "check"), 6);
    expect(odds(s)).toEqual({ call: 6, contestable: 16, required: 6 / 16 });
  });

  it("keeps dead money from folded players in the pot", () => {
    const s = act(act(table(100, 100, 100), 10), "fold");
    expect(odds(s)).toEqual({ call: 8, contestable: 21, required: 8 / 21 });
  });

  it("excludes an uncallable overbet against a short stack", () => {
    const s = act(table(100, 15), 70);
    expect(odds(s)).toEqual({ call: 13, contestable: 30, required: 13 / 30 });
  });

  it("counts the main pot and only those side pots the caller can win", () => {
    let s = act(act(act(table(8, 100, 100, 20), 8), 32), "call");
    const caller = s.players[s.toActIndex].id;
    const quote = odds(s);
    expect(quote).toEqual({ call: 18, contestable: 68, required: 18 / 68 });
    s = act(s, "call");
    for (let i = 0; i < 6; i++) s = act(s, "check");
    expect(s.pots.map((p) => p.amount)).toEqual([32, 36, 24]);
    expect(s.pots.filter((p) => p.eligible.includes(caller))
      .reduce((sum, p) => sum + p.amount, 0)).toBe(quote.contestable);
  });

  it("caps by total commitment and never presumes another player will call", () => {
    let s = act(act(act(table(100, 100, 19), 10), "call"), "call");
    s = act(s, 30);
    expect(odds(s)).toEqual({ call: 9, contestable: 48, required: 9 / 48 });
  });

  it("hides the threshold for spectators, other turns, free checks and completed hands", () => {
    const s = table(100, 100, 100);
    const sb = s.players[s.smallBlindIndex].id;
    expect(potOdds(projectHoldemView(s, null)).required).toBeNull();
    expect(potOdds(projectHoldemView(s, sb)).required).toBeNull();
    expect(odds(act(act(s, "call"), "call")).required).toBeNull();
    expect(odds(act(act(s, "fold"), "fold")).required).toBeNull();
  });
});
