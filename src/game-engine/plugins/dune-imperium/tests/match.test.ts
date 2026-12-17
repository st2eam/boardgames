import { describe, expect, it } from "vitest";
import { stableHash } from "@/game-engine/core";
import type { Expansion } from "../catalog";
import { createDuneState } from "../setup";
import { chooseDuneAction } from "../opponents";
import { projectDuneView } from "../projectView";
import { dunePlugin } from "../plugin";
import { checkDuneVictory, applyDuneAction, validateDuneAction } from "../rules";
import type { DuneState } from "../state";
import { act } from "./act";

const combinations: Expansion[][] = [
  [], ["choam"], ["bloodlines"], ["bloodlines", "choam"], ["bloodlines", "technology"],
  ["bloodlines", "technology", "choam"],
];

function match(seed: string, count: number, enabledExpansions: Expansion[]) {
  const playerIds = ["a", "b", "c", "d"].slice(0, count);
  return createDuneState({ seed, playerIds, playerNames: {}, enabledExpansions });
}

function simulate(initial: DuneState, manual = false) {
  let state = initial;
  while (!checkDuneVictory(state)) {
    const id = state.currentPlayerId!;
    const view = projectDuneView(state, id);
    const action = chooseDuneAction(view, id);
    if (manual && ["sendAgent","reveal"].includes(action.type)) action.payload.manual = true;
    if (validateDuneAction(state, action) !== true) throw new Error("Rejected " + state.seed + " step " + state.step);
    state = applyDuneAction(state, action).state;
    if (state.step > 1200 || state.round > 10) throw new Error("Stalled " + state.seed);
    for (const player of state.players) {
      const numbers = [player.spice, player.water, player.solari, player.agents, player.garrison, player.deployed,
        player.points, player.persuasion, player.commanders, player.reserveCommanders, player.deployedCommanders];
      if (!numbers.every(n => Number.isSafeInteger(n) && n >= 0) || player.garrison + player.deployed + player.memories > 12 ||
          player.sandworms < 0 || player.spies.length + player.removedSpies > 3 || player.technologies.length !== new Set(player.technologies).size)
        throw new Error("Invariant failed " + state.seed + " step " + state.step);
    }
  }
  return state;
}

describe("Uprising full matches", () => {
  const runs = process.env.DUNE_SWEEP === "full" ? 100 : 2;
  for (const seats of [3, 4]) {
    for (const expansions of combinations) {
      const name = seats + " seats / " + (expansions.join("+") || "base");
      it(name + " / " + runs + " seeded games", () => {
        for (let n = 0; n < runs; n++) {
          const end = simulate(match(name + "/" + n, seats, expansions), n % 2 === 1);
          expect(end.ranking).toHaveLength(seats);
          expect(new Set(end.ranking).size).toBe(seats);
          expect(end.round === 10 || end.players.some(player => player.points >= 10)).toBe(true);
          expect(end.currentPlayerId).toBeNull();
        }
      }, 120000);
    }
  }

  it.each([3, 4])("finishes a %i-seat match with a computer plotting and flying a course", seats => {
    const initial = match("navigator-" + seats, seats, combinations[5]);
    act(initial, { card: "186" });
    const end = simulate(initial, seats === 4);
    const navigator = end.players.find(player => player.leader === "186")!;
    expect(end.ranking).toHaveLength(seats);
    expect(navigator.navigation?.candidates).toEqual([]);
    expect(navigator.navigationPlayed?.length).toBeGreaterThan(0);
    expect(new Set([...navigator.navigationPlayed!, ...navigator.navigation!.course]).size).toBe(4);
  });

  it("replays identically after restoring a saved state", () => {
    const initial = match("replay", 4, combinations[5]);
    const serialized = dunePlugin.serialize(initial);
    const end = simulate(initial);
    expect(stableHash(simulate(dunePlugin.deserialize(serialized)))).toEqual(stableHash(end));
    expect(dunePlugin.serialize(initial)).toBe(serialized);
  });

  it("refuses invalid setup, stale references, mismatched actions and other seats", () => {
    expect(() => match("bad", 2, [])).toThrow();
    expect(() => match("bad", 3, ["technology"])).toThrow();
    const state = match("actions", 3, []);
    const id = state.currentPlayerId!;
    const action = chooseDuneAction(projectDuneView(state, id), id);
    expect(validateDuneAction(state, { ...action, playerId: "intruder" })).not.toBe(true);
    expect(validateDuneAction(state, { ...action, type: "buyCard" })).not.toBe(true);
    expect(validateDuneAction(state, { ...action, payload: { ...action.payload, step: 28 } })).not.toBe(true);
    expect(validateDuneAction(state, { ...action, payload: { ...action.payload, index: -1 } })).not.toBe(true);
  });

  it("keeps each seat's private information and random stream out of opponent views and events", () => {
    const state = match("secret-seed", 3, combinations[5]);
    const actor = state.currentPlayerId!;
    const other = state.players.find(player => player.id !== actor)!;
    other.hand = ["secret-hand"];
    other.intrigues = ["secret-intrigue"];
    other.deck = ["secret-deck"];
    state.imperiumDeck = ["secret-market"];
    const view = projectDuneView(state, actor);
    const { events } = applyDuneAction(state, chooseDuneAction(view, actor));
    expect(JSON.stringify([view, events, projectDuneView(state, null)])).not.toContain("secret-");
    expect(projectDuneView(state, other.id).legal).toEqual([]);
    expect(projectDuneView(state, other.id).hand).toEqual(["secret-hand"]);
  });
});
