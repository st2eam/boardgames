import { describe, it, expect } from "vitest";
import { legalChoices } from "../choices";
import { current, strength } from "../effects";
import { createDuneState } from "../setup";
import { act } from "./act";

function table() {
  const state = createDuneState({ seed: "commander", playerIds: ["a","b","c"], playerNames: {},
    enabledExpansions: ["bloodlines","choam"] });
  state.phase = "actions";
  state.currentPlayerId = "a";
  state.players.forEach(p => { p.leader = "196"; });
  return state;
}

describe("Commanders and concurrent benefits", () => {
  it("returns retreating commanders to garrison, keeping skill strength until the last leaves", () => {
    const state = table();
    state.phase = "combat";
    state.players[1].deployed = 2;
    Object.assign(current(state), { deployed: 1, deployedCommanders: 2, commanderSwords: 2, swords: 3, intrigues: ["146","449"] });
    act(state, { card: "146", value: 1, retreatCommanders: 1 });
    expect(strength(current(state))).toBe(7);
    act(state, { type: "spy" });
    act(state, { card: "449", value: 1, retreatCommanders: 1 });
    expect(current(state)).toMatchObject({ deployed: 1, commanders: 2, swords: 1, reserveCommanders: 0 });
    expect(strength(current(state))).toBe(3);
    expect(state.tasks[0].type).toBe("contract");
  });

  it("charges mixed troops as one retreat and excludes worms and fighting agents", () => {
    const state = table();
    state.phase = "combat";
    Object.assign(current(state), { leader: "190", training: 7, deployed: 1, deployedCommanders: 2,
      sandworms: 1, battleAgent: 2, intrigues: ["150","126"] });
    act(state, { card: "150", value: 3, retreatCommanders: 2 });
    expect(current(state)).toMatchObject({ training: 0, garrison: 4, commanders: 2, water: 2, spice: 3 });
    expect(legalChoices(state).some(choice => choice.card === "126")).toBe(false);
  });

  it("lets an enemy retreat a commander without losing it to supply", () => {
    const state = table();
    current(state).hand = ["95"];
    Object.assign(state.players[1], { deployedCommanders: 1, leader: "190", training: 2 });
    act(state, { location: "imperialBasin" });
    act(state, { type: "ability", target: "b" });
    expect(state.players[1]).toMatchObject({ commanders: 1, deployedCommanders: 0, spice: 1, training: 3 });
  });

  it("lets each opponent pay Holy War separately, move spies, then restore the active seat", () => {
    const state = table();
    Object.assign(current(state), { hand: ["100"], solari: 2 });
    Object.assign(state.players[1], { spies: ["B"], deployedCommanders: 1, garrison: 0 });
    act(state, { location: "deliverSupplies" });
    expect(state.currentPlayerId).toBe("b");
    act(state, { type: "loseTroop" });
    expect(state.players[1]).toMatchObject({ deployedCommanders: 0, reserveCommanders: 1 });
    act(state, { type: "spy", target: "C" });
    expect(state.currentPlayerId).toBe("c");
    act(state, { type: "loseTroop" });
    expect(state.players[2].garrison).toBe(2);
    expect(state.players[1].spies).toEqual(["C"]);
    expect(state.currentPlayerId).toBe("a");
  });

  it("can keep Disruption Tactics without opening deployment", () => {
    const state = table();
    current(state).hand = ["95"];
    act(state, { type: "reveal" });
    act(state, { target: "skip" });
    expect(current(state).played).toContain("95");
    expect(legalChoices(state).some(c => c.type === "deploy")).toBe(false);
  });

  it("shares the garrison cap across separately resolved icons and late recruits", () => {
    const state = table();
    Object.assign(current(state), { hand: ["95","100","11"], garrison: 6, commanders: 1 });
    act(state, { type: "reveal" }, true);
    act(state, { card: "95" });
    act(state, { target: "trash" });
    act(state, { type: "deploy", value: 2 });
    act(state, { card: "100" });
    const options = legalChoices(state).filter(c => c.type === "deploy");
    expect(options.length).toBeGreaterThan(0);
    expect(options.every(choice => Math.max(0, (choice.value ?? 0) - current(state).recruited) +
      Math.max(0, Number(choice.target ?? 0) - current(state).newCommanders) <= state.garrisonAllowance!)).toBe(true);
    act(state, { type: "deploy", value: 1 });
    expect(current(state).deployed).toBe(3);
  });

  it("limits Sardaukar Coordination to recruits, including a late commander", () => {
    const state = table();
    Object.assign(current(state), { hand: ["51"], solari: 2 });
    act(state, { location: "dutifulService" });
    expect(legalChoices(state).some(c => c.type === "deploy")).toBe(false);
    act(state, { type: "commander" });
    act(state, { type: "skill" });
    expect(legalChoices(state).filter(c => c.type === "deploy").map(c => [c.value,c.target])).toEqual([[0,"1"]]);
  });

  it("does not grant a second garrison allowance when technology follows a Combat space", () => {
    const state = table();
    Object.assign(current(state), { hand: ["duneTheDesertPlanet"], garrison: 6, technologies: ["173"], intrigues: ["131"] });
    act(state, { location: "imperialBasin" });
    act(state, { type: "deploy", value: 2 });
    act(state, { type: "useTechnology", card: "173" });
    expect(legalChoices(state).some(c => c.type === "deploy")).toBe(false);
    act(state, { type: "playIntrigue", card: "131", variant: undefined });
    act(state, { type: "deploy", value: 4 });
    expect(state.players[0].deployed).toBe(6);
  });
});
