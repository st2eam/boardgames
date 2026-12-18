import { describe, expect, it } from "vitest";
import { createRng, type Action, type Event } from "@/game-engine/core";
import { HostSession } from "@/game-engine/runtime/host";
import { texasHoldemPlugin } from "../plugin";
import { adjustment, createHoldemObserver, shownShift, type Context, type Table } from "../observations";
import { createHoldemState } from "../rules";
import { projectHoldemView } from "../projectView";
import { buildDeck } from "../cards";
import { buildRanges, keyOf } from "../ranges";
import { cardIndex } from "../localEquity";
import type { HoldemAction, HoldemState } from "../state";

function table(n = 3) {
  const seed = "public";
  return createHoldemState({
    playerIds: Array.from({ length: n }, (_, i) => "p" + i), playerNames: {}, seed,
  }, { rng: createRng(seed) });
}

async function start(n = 3) {
  const room = new HostSession<HoldemState, HoldemAction & Action>(texasHoldemPlugin, { seed: "public", hostPlayerId: "p0" });
  for (let i = 0; i < n; i++) {
    room.addHumanSeat("p" + i, "same name");
    room.setReady("p" + i, true);
  }
  expect(await room.start()).toEqual({ ok: true });
  const view = () => room.getView("p0") as Table;
  const actor = () => view().currentPlayerId!;
  const snapshot = () => room.getLocalAiContext() as Context;
  function play(type: HoldemAction["type"], toAmount = 0) {
    const playerId = actor();
    const result = room.submitAction(type === "raise" ?
      { type, playerId, payload: { toAmount } } : { type, playerId, payload: {} });
    expect(result.ok).toBe(true);
    return playerId;
  }
  return { room, view, snapshot, actor, play };
}

describe("host-only public observations", () => {
  it("distinguishes a squeeze from a cold call at identical commitments", async () => {
    const scenarios = [];
    for (const squeeze of [true, false]) {
      const { room, play, actor, snapshot, view } = await start();
      expect(room.submitAction({ type: "raise", playerId: actor(), payload: { toAmount: 3 } }).ok).toBe(false);
      expect(snapshot().line).toHaveLength(0);
      const button = play("raise", 6);
      play(squeeze ? "call" : "raise", 24);
      play(squeeze ? "raise" : "call", 24);
      play("call");
      if (squeeze) play("call");
      const context = snapshot();
      expect(context.line.map((a) => a.seq)).toEqual(squeeze ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]);
      expect(context.line.filter((a) => a.fullRaise)[1]).toMatchObject({
        street: "preflop", to: 24, raisesBefore: 1, callers: Number(squeeze), board: [],
      });
      expect(context.profiles.size).toBe(0);
      expect(view().street).toBe("flop");
      expect(view().seats.map((s) => s.handBet)).toEqual([24, 24, 24]);
      expect(JSON.stringify([...room.allViews().values()])).not.toMatch(/profiles|raisesBefore|controller/);
      const v = room.getView(button) as Table;
      const ranges = buildRanges(v, v.board.map(cardIndex), v.you!.hole.map(cardIndex), context);
      scenarios.push(ranges.rivals.find((r) => r.seat.isBigBlind)!.weights);
    }
    expect(scenarios[0]).not.toEqual(scenarios[1]);
  });

  it("records a short raise and a capped call separately, including reopening rights", async () => {
    const { play, snapshot } = await start(4);
    play("raise", 152);
    play("call");
    play("raise", 200);
    play("call");
    play("call");
    expect(snapshot().line[2]).toMatchObject({ type: "raise", fullRaise: false, allIn: true });
    expect(snapshot().line[4]).toMatchObject({ type: "call", canRaise: false, paid: 48, allIn: true });
  });

  it("keeps learning after folding, carries across hands and separates a takeover", async () => {
    const { room, play, actor, snapshot } = await start();
    const folded = play("fold");
    const id = play("raise", 8);
    play("fold");
    expect(snapshot().profiles.get(folded)?.vpip?.hits).toBe(0);
    expect(snapshot().profiles.get(id)?.pfr?.hits).toBe(1);
    expect(room.rematch("continue").ok).toBe(true);
    expect(snapshot().line).toEqual([]);
    room.convertToAi(id);
    expect(snapshot().profiles.get(id)).toEqual({});
    while (actor() !== id) play("call");
    play("fold");
    while (room.getPhase() === "playing") play("fold");
    expect(snapshot().profiles.get(id)?.vpip).toMatchObject({ count: 1, hits: 0 });
    room.convertToHuman(id, "new name");
    expect(snapshot().profiles.get(id)?.vpip).toMatchObject({ count: 1, hits: 1 });
    expect((await start()).snapshot().profiles.size).toBe(0);
  });

  it("does not assign a mixed-control hand to the returning player", async () => {
    const { room, play, snapshot } = await start(2);
    const id = play("call");
    play("check");
    room.convertToAi(id);
    play("check");
    play("raise", 6);
    play("fold");
    room.convertToHuman(id);
    expect(snapshot().profiles.get(id)).toBeUndefined();
  });

  it("calibrates one public hand only once and only against the board at betting time", () => {
    const v = projectHoldemView(table(), null);
    const id = v.currentPlayerId!;
    const deck = buildDeck();
    Object.assign(v, { street: "flop", currentBet: 0, minRaiseTo: 2, potTotal: 20,
      board: [deck[0], deck[17], deck[33]] });
    const action: HoldemAction = { playerId: id, type: "raise", payload: { toAmount: 15 } };
    const shown = { playerId: id, hole: [deck[12], deck[24]] };
    const events: Event[] = [{ type: "holdem/handEnded", payload: {
      reason: "showdown", showdown: [shown, shown], pots: [{}, {}],
    } }];
    const observer = createHoldemObserver();
    observer.record(v, action, [], 1, "human");
    const a = observer.snapshot().line[0];
    expect(observer.snapshot().profiles.size).toBe(0);
    const other = v.seats.find((s) => s.id !== id)!.id;
    const call = { playerId: other, type: "call" } as const;
    observer.record(v, call, events, 2, "ai");
    observer.record(v, call, events, 2, "ai");
    const profile = observer.snapshot().profiles.get(id)!;
    expect(profile.aggression).toMatchObject({ count: 1, hits: 1 });
    expect(profile["shown-flop-large"]).toMatchObject({ count: 1, hits: 1 });
    expect(shownShift(profile, a)).toBeGreaterThan(0);
    expect(shownShift(profile, a)).toBeLessThan(0.01);
    expect(shownShift(profile, { ...a, street: "river" })).toBe(0);
    expect(shownShift(profile, { ...a, size: 0.3 })).toBe(0);
    expect(observer.snapshot().profiles.get(other)?.["shown-flop-large"]).toBeUndefined();
    const actions = createHoldemObserver("actions");
    actions.record(v, action, events, 1, "human");
    expect(actions.snapshot().profiles.get(id)).toEqual({ aggression: profile.aggression });
    expect(JSON.stringify(profile)).not.toContain("hole");
  });

  it("shrinks small samples, caps the response and reverses after a change of style", () => {
    const v = projectHoldemView(table(), null), id = v.currentPlayerId!;
    const observer = createHoldemObserver();
    const adjust = () => adjustment(observer.snapshot().profiles.get(id), "foldRaise", 0.5);
    const opener = v.seats.find((s) => s.id !== id)!.id;
    let small = 0, mature = 0;
    for (let hand = 1; hand <= 50; hand++) {
      v.handNumber = hand;
      observer.record(v, { type: "raise", playerId: opener, payload: { toAmount: 6 } }, [], 1, "ai");
      const action = { type: hand <= 25 && hand % 5 ? "fold" : "call", playerId: id } as const;
      const events = [{ type: "holdem/handEnded", payload: { reason: "fold" } }];
      observer.record({ ...v, currentBet: 6 }, action, events, 2, "human");
      observer.record({ ...v, currentBet: 6 }, action, events, 2, "human");
      expect(Math.abs(adjust())).toBeLessThanOrEqual(0.24);
      if (hand === 5) small = adjust();
      if (hand === 25) mature = adjust();
    }
    expect(small).toBeGreaterThan(0);
    expect(mature).toBeGreaterThan(small);
    expect(adjust()).toBeLessThan(0);
    expect(observer.snapshot().profiles.get(id)?.foldRaise?.count).toBe(50);
  });

  it("does not use private cards to infer the public range", () => {
    const state = table(), id = state.players[0].id;
    const v = projectHoldemView(state, id);
    const context = createHoldemObserver().snapshot();
    const one = buildRanges(v, [], [0, 1], context);
    const two = buildRanges(v, [], [2, 3], context);
    expect(one.own.weights).toEqual(two.own.weights);
    expect(one.visible).toHaveLength(1225);
    expect(one.visible.some(({ a, b }) => a < 2 || b < 2)).toBe(false);
    expect(one.own.weights[keyOf(0, 1)]).toBeGreaterThan(0);
  });
});
