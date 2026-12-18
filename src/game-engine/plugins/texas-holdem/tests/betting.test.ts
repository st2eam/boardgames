import { describe, expect, it } from "vitest";
import { createRng, type Event } from "@/game-engine/core";
import { buildDeck } from "../cards";
import { projectHoldemView } from "../projectView";
import {
  applyHoldemAction,
  continueHoldemMatch,
  createHoldemState,
  legalActions,
  normalizeStakes,
  validateHoldemAction,
} from "../rules";
import type { HoldemAction, HoldemState } from "../state";

// Set up a cash-game hand with arbitrary carried stacks. Seat 0 is the
// new button, except when avoiding consecutive big blinds heads-up.
function deal(stacks: number[], previousBigBlind = stacks.length === 2 ? 0 : 1, events?: Event[]) {
  const playerIds = stacks.map((_, i) => `p${i}`);
  const previous = createHoldemState(
    { playerIds, playerNames: {} },
    { rng: createRng("previous") },
  );
  previous.buttonIndex = stacks.length - 1;
  previous.bigBlindIndex = previousBigBlind;
  previous.players.forEach((p, i) => { p.stack = stacks[i]!; });
  return continueHoldemMatch(previous, { rng: createRng("next"), events });
}

function act(s: HoldemState, move: number | "call" | "fold" | "check") {
  const playerId = s.players[s.toActIndex]!.id;
  const action: HoldemAction = typeof move === "number"
    ? { type: "raise", playerId, payload: { toAmount: move } }
    : { type: move, playerId };
  expect(validateHoldemAction(s, action)).toBe(true);
  return applyHoldemAction(s, action).state;
}

function expectNoRaise(s: HoldemState, playerId: string) {
  expect(legalActions(s, playerId).map((a) => a.type)).toEqual(["fold", "call"]);
  expect(validateHoldemAction(s, {
    type: "raise", playerId, payload: { toAmount: s.minRaiseTo },
  })).not.toBe(true);
}

describe("Hold'em private information", () => {
  it("never exposes a reversible hidden card identifier, even after a fold", () => {
    const playing = deal([100, 100, 100]);
    const finished = act(act(playing, "fold"), "fold");
    for (const s of [playing, finished]) {
      for (const viewer of ["p0", "p1", "p2", null]) {
        const changed = structuredClone(s);
        for (const player of changed.players) {
          if (player.id !== viewer) player.hole = changed.deck.splice(0, 2);
        }
        const view = projectHoldemView(s, viewer);
        expect(projectHoldemView(changed, viewer)).toEqual(view);
        if (viewer) {
          expect(view.you?.hole).toMatchObject(s.players.find((p) => p.id === viewer)!.hole);
        }
      }
    }
  });
});

describe("Hold'em blind and all-in decisions", () => {
  it("keeps both blind minimums satisfiable at the stack limit", () => {
    expect(normalizeStakes({ smallBlind: 100_000, bigBlind: 1, startingStack: 30 }))
      .toEqual({ smallBlind: 2500, bigBlind: 5000, startingStack: 100_000 });
    expect(normalizeStakes({ smallBlind: NaN, bigBlind: Infinity, startingStack: NaN }))
      .toEqual({ smallBlind: 1, bigBlind: 2, startingStack: 200 });
  });

  it("uses the real big blind position after players bust", () => {
    const s = deal([90, 50, 0, 0, 30, 60]);
    expect(s.bigBlindIndex).toBe(4);
    expect(s.toActIndex).toBe(5);
    expect(s.players[2]!.hole).toHaveLength(0);
  });

  it("does not charge the last big blind twice when entering heads-up", () => {
    const s = deal([90, 0, 0, 40, 0], 3);
    expect(s.buttonIndex).toBe(3);
    expect(s.smallBlindIndex).toBe(3);
    expect(s.bigBlindIndex).toBe(0);
    expect(s.toActIndex).toBe(3);
    expect(act(act(s, "call"), "check").toActIndex).toBe(0);
  });

  it.each([[1, 90], [90, 1], [1, 1]])(
    "runs out forced all-ins after posting blinds from %i and %i",
    (a, b) => {
      const events: Event[] = [];
      const s = deal([a, b], 0, events);
      expect(events.map((e) => e.type)).toEqual([
        "holdem/boardDealt", "holdem/boardDealt", "holdem/boardDealt", "holdem/handEnded",
      ]);
      expect(s.phase).toBe("finished");
      expect(s.board).toHaveLength(5);
      expect(s.pots).toEqual([{ amount: 2, eligible: ["p0", "p1"] }]);
      expect(s.players[0]!.stack + s.players[1]!.stack).toBe(a + b);
      expect(projectHoldemView(s, "p0").currentPlayerId).toBeNull();
    },
  );

  it("preserves a real call decision against an all-in big blind", () => {
    const s = deal([100, 2]);
    expectNoRaise(s, "p0");
    expect(act(s, "call").phase).toBe("finished");
    expect(act(s, "fold").winners).toEqual(["p1"]);
  });

  it("reports only the contested pot after a fold to a shove", () => {
    const end = act(act(deal([200, 200]), 200), "fold");
    expect(end.lastAward).toEqual({ amounts: { p0: 4 }, potTotal: 4 });
    expect(end.players.map((p) => p.stack)).toEqual([202, 198]);
  });

  it.each([[5, 15, 15], [6, 15, 16]])(
    "splits dead money once and pays any odd chip left of the button (open %i)",
    (open, button, other) => {
      const start = deal([100, 100, 100, 100, 100]);
      // Reserve a royal flush on the board, with a burn before each street.
      const deck = buildDeck();
      const royal = deck.splice(8, 5);
      for (const player of start.players) player.hole = deck.splice(0, 2);
      start.deck = [deck[0], ...royal.slice(0, 3), deck[1], royal[3], deck[2], royal[4]];
      let s = act(act(act(start, open), 11), "call");
      for (let i = 0; i < 3; i++) s = act(s, "fold");
      for (let i = 0; i < 6; i++) s = act(s, "check");
      expect(s.pots).toEqual([{ amount: button + other, eligible: ["p0", "p4"] }]);
      expect(s.lastAward?.amounts).toEqual({ p0: button, p4: other });
    },
  );

  it("does not offer a raise when nobody can contribute beyond the current bet", () => {
    const s = act(deal([20, 90, 12]), 20);
    expectNoRaise(s, "p1");
    const end = act(act(s, "call"), "call");
    expect(end.pots.map((p) => p.amount)).toEqual([36, 16]);
  });

  it("requires a full bring-in against a short big blind while two players can bet", () => {
    const s = deal([100, 100, 1]);
    expect(s.currentBet).toBe(2);
    expect(s.minRaiseTo).toBe(4);
    expect(act(s, "fold").phase).toBe("finished");
    expect(act(act(s, "call"), "call").street).toBe("flop");
  });

  it("caps the call at the stack and refunds unmatched excess outside the pots", () => {
    const s = act(deal([90, 20]), 70);
    const view = projectHoldemView(s, "p1");
    expect(view.you?.toCall).toBe(18);
    expectNoRaise(s, "p1");
    expect(validateHoldemAction(s, {
      type: "raise", playerId: "p1", payload: { toAmount: 20 },
    })).not.toBe(true);
    const end = act(s, "call");
    expect(end.pots).toEqual([{ amount: 40, eligible: ["p0", "p1"] }]);
    expect(end.players[0]!.stack).toBeGreaterThanOrEqual(70);
    expect(end.players[0]!.stack + end.players[1]!.stack).toBe(110);
  });

  it("keeps the full increment and does not reopen a lone short raise", () => {
    let s = act(act(deal([13, 100, 100, 100]), 10), 13);
    expect(s.minRaiseTo).toBe(21);
    expect(legalActions(s, "p1")).toContainEqual({ type: "raise", toAmount: 21 });
    s = act(act(s, "call"), "call");
    expectNoRaise(s, "p3");
    expect(act(s, "call").street).toBe("flop");
  });

  it("checks cumulative short raises separately for each returning player", () => {
    let s = act(act(deal([13, 100, 18, 100]), 10), 13);
    s = act(act(s, "call"), 18);
    // p3 faces +8 since the original raise. p1 only faces +5 after calling 13.
    expect(legalActions(s, "p3")).toContainEqual({ type: "raise", toAmount: 26 });
    expect(act(s, 26).minRaiseTo).toBe(34);
    expectNoRaise(act(s, "call"), "p1");
  });
});
