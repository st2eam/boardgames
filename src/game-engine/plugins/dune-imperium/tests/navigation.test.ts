import { describe, expect, it } from "vitest";
import { legalChoices } from "../choices";
import { advanceInfluence, current, gainSpice } from "../effects";
import { navigationCards } from "../navigationCards";
import { chooseDuneAction } from "../opponents";
import { projectDuneView } from "../projectView";
import { applyDuneAction } from "../rules";
import { createDuneState } from "../setup";
import { act } from "./act";

function draft() {
  const state = createDuneState({ seed: "navigation", playerIds: ["a","b","c"], playerNames: {},
    enabledExpansions: ["bloodlines", "choam"] });
  state.first = 0;
  state.currentPlayerId = "c";
  act(state, { card: "199" });
  act(state, { card: "194" });
  act(state, { card: "186" });
  return state;
}

function position(...numbers: number[]) {
  const state = draft();
  const plan = current(state).navigation!;
  plan.course = numbers.map(n => "navigation" + n);
  plan.candidates = [];
  state.tasks = [];
  state.phase = "actions";
  return state;
}

describe("Steersman Y’rkoon", () => {
  it("deals five distinct cards, allows correction and hides the route through setup and save/restore", () => {
    const state = draft();
    expect(navigationCards).toHaveLength(10);
    const offered = current(state).navigation!.candidates;
    expect(new Set(offered).size).toBe(5);
    expect(current(draft()).navigation!.candidates).toEqual(offered);
    expect(current(state).deck).not.toContain("signetRing");
    expect(current(state).water).toBe(0);
    expect(current(state).hand).toHaveLength(0);
    const events = act(state, { card: offered[0] });
    expect(legalChoices(state).some(move => move.card === offered[0])).toBe(false);
    expect(JSON.stringify(events)).not.toContain(navigationCards.find(c => c.id === offered[0])!.name.en);
    act(state, { type: "undoCourse" });
    const order = offered.slice(1).reverse();
    for (const card of order) act(state, { type: "plotCourse", card });
    expect(legalChoices(state).map(move => move.type)).toEqual(["confirmCourse", "undoCourse"]);
    expect(projectDuneView(state, "b").navigation).toBeUndefined();
    const restored = structuredClone(state);
    act(restored, { type: "confirmCourse" });
    expect(restored.phase).toBe("actions");
    expect(current(restored).hand).toHaveLength(5);
    expect(current(restored).deck).toHaveLength(4);
    expect(projectDuneView(restored, "a").navigation).toEqual({ course: order, candidates: [] });
    expect(JSON.stringify(projectDuneView(restored, null))).not.toContain(order[0]);
  });

  it("lets a computer commit a route without looping or needing other players' private information", () => {
    let state = draft();
    for (let step = 0; step < 5; step++) {
      const view = projectDuneView(state, "a");
      state = applyDuneAction(state, chooseDuneAction(view, "a")).state;
    }
    expect(state.phase).toBe("actions");
    expect(current(state).navigation?.course).toHaveLength(4);
  });

  it("triggers on upward crossings only and consumes at most four, including repeat faction visits", () => {
    const state = position(8, 7, 6, 3);
    advanceInfluence(state, current(state), "guild", 3);
    expect(projectDuneView(state, "b").players[0].navigationPlayed).toEqual(["navigation8"]);
    act(state, { card: "navigation8" });
    expect(current(state)).toMatchObject({ water: 1, spice: 1 });
    advanceInfluence(state, current(state), "guild", -1);
    expect(state.tasks).toEqual([]);
    for (const id of [7, 6, 3, 0]) {
      advanceInfluence(state, current(state), "guild", -1);
      advanceInfluence(state, current(state), "guild");
      if (id) act(state, { card: "navigation" + id });
    }
    expect(current(state).navigationPlayed).toHaveLength(4);
    expect(state.tasks).toEqual([]);
    act(state, { type: "reveal" });
    expect(current(state)).toMatchObject({ persuasion: 1, solari: 2 });
  });

  it("keeps overlapping rewards in order and restricts Diplomacy to another eligible faction", () => {
    const state = position(1, 8);
    current(state).solari = 2;
    advanceInfluence(state, current(state), "guild", 2);
    advanceInfluence(state, current(state), "emperor", 2);
    const options = legalChoices(state).filter(move => move.type === "navigate");
    expect(options.map(move => move.card)).toEqual(["navigation1", "navigation1"]);
    expect(options.map(move => move.target)).toEqual([undefined, "emperor"]);
    act(state, { target: "emperor" });
    act(state, { card: "navigation8" });
    expect(current(state)).toMatchObject({ water: 1, spice: 0, solari: 0, influence: { emperor: 3 } });
  });

  it("offers a spy or a paid recall and draws only once at three cumulative spice", () => {
    const state = position(2);
    Object.assign(current(state), { spies: ["B"], deck: ["dagger", "diplomacy"] });
    gainSpice(state, current(state), 1);
    advanceInfluence(state, current(state), "emperor", 2);
    const copy = structuredClone(state);
    act(copy, { card: "navigation2", target: undefined });
    expect(copy.tasks[0].type).toBe("spy");
    act(state, { card: "navigation2", target: "B" });
    gainSpice(state, current(state), 3);
    expect(current(state)).toMatchObject({ spies: [], recalledSpy: true, spice: 6, hand: ["diplomacy"] });
    expect(current(state).intrigues).toHaveLength(1);
  });

  it("uses the real reserve, acquisition and contract effects when spending water in slot one", () => {
    const state = position(4);
    Object.assign(current(state), { water: 1, contracts: ["517"] });
    advanceInfluence(state, current(state), "emperor", 2);
    const dry = structuredClone(state);
    current(dry).water = 0;
    expect(legalChoices(dry).some(move => move.variant === "acquire")).toBe(false);
    act(state, { variant: "acquire" });
    expect(current(state)).toMatchObject({ discard: ["538"], water: 0, solari: 3, points: 2, completedContracts: 1 });
    expect(state.reserveDeck.filter(card => card === "538")).toHaveLength(9);
  });

  it("does not grant first or fourth slot bonuses to cards placed elsewhere", () => {
    const state = position(3, 4);
    current(state).water = 1;
    advanceInfluence(state, current(state), "emperor", 2);
    act(state, { card: "navigation3" });
    advanceInfluence(state, current(state), "guild", 2);
    expect(legalChoices(state).some(move => move.variant === "acquire")).toBe(false);
    act(state, { card: "navigation4" });
    act(state, { type: "reveal" });
    expect(current(state)).toMatchObject({ persuasion: 0, solari: 2, spice: 1 });
  });

  it.each([["dagger", 0], ["11", 2]] as const)("checks the printed cost of the trashed card %s", (target, spice) => {
    const state = position(5);
    current(state).hand = [target];
    advanceInfluence(state, current(state), "guild", 2);
    const events = act(state, { target, variant: "hand" });
    expect(current(state)).toMatchObject({ hand: [], spice });
    expect(JSON.stringify(events)).not.toMatch(/Dagger|Unswerving/);
  });

  it("includes the recruits in the current deployment allowance", () => {
    const state = position(6);
    Object.assign(current(state), { water: 1, solari: 3, hand: ["diplomacy"] });
    current(state).influence.fremen = 1;
    act(state, { location: "desertTactics" });
    act(state, { card: "navigation6", variant: "pay" });
    expect(current(state)).toMatchObject({ solari: 0, recruited: 4 });
    act(state, { type: "deploy", value: 6 });
    expect(state.players[0].deployed).toBe(6);
  });

  it("checks alliance ownership and allows the five-spice point alternative", () => {
    const state = position(7, 9);
    state.alliances.guild = "a";
    current(state).spice = 4;
    advanceInfluence(state, current(state), "emperor", 2);
    act(state, { card: "navigation7" });
    expect(current(state).intrigues).toHaveLength(1);
    advanceInfluence(state, current(state), "fremen", 2);
    expect(legalChoices(state).filter(c => c.type === "navigate")).toHaveLength(2);
    const draw = structuredClone(state);
    act(draw, { card: "navigation9" });
    expect(current(draw).hand).toHaveLength(1);
    act(state, { card: "navigation9", variant: "pay" });
    expect(current(state)).toMatchObject({ points: 3, spice: 0 });
  });

  it("lets the Panopticon owner navigate before the first player scores", () => {
    const state = position(8);
    state.first = 1;
    state.turn = "reveal";
    state.conflicts = [];
    state.players.forEach(player => { player.revealed = true; });
    current(state).technologies.push("170");
    current(state).influence.guild = 1;
    act(state, { type: "pass" });
    expect(state.phase).toBe("endgame");
    expect(state.currentPlayerId).toBe("a");
    act(state, { card: "navigation8" });
    expect(state.players[0]).toMatchObject({ water: 1, spice: 1 });
    expect(state.currentPlayerId).toBe("b");
  });

  it("can pay influence then regain it on the same track to reveal another card", () => {
    const state = position(10, 8);
    advanceInfluence(state, current(state), "guild", 2);
    act(state, { type: "navigate", target: "guild" });
    expect(current(state).influence.guild).toBe(1);
    act(state, { type: "influence", target: "guild" });
    act(state, { card: "navigation8" });
    expect(current(state)).toMatchObject({ water: 1, spice: 1, points: 1 });
  });
});
