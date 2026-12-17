import { describe, expect, it } from "vitest";
import { legalChoices } from "../choices";
import { applyEffect, current, gainSpice } from "../effects";
import { createDuneState } from "../setup";
import { act } from "./act";

function setup(bloodlines = false) {
  return createDuneState({ seed: "punchboard", playerIds: ["a","b","c"], playerNames: {},
    enabledExpansions: bloodlines ? ["choam", "bloodlines"] : ["choam"] });
}

function turn() {
  const state = setup(true);
  state.phase = "actions";
  state.currentPlayerId = "a";
  state.commanders = [];
  state.players.forEach(p => { p.leader = "199"; });
  return state;
}

// Row-major, following the five rows below the Ix tokens in the physical photo.
const faces = [
  "506", "507", "508", "509",
  "510", "514", "503", "508",
  "505", "513", "512", "511",
  "518", "517", "515", "502",
  "501", "504", "516", "506",
];

describe("CHOAM supply and eligibility", () => {
  it.each([false,true])("matches each physical token without Shaddam, Bloodlines = %s", bloodlines => {
    const state = setup(bloodlines);
    for (const card of ["194","195","199"]) act(state, { card });
    const extras = bloodlines ? ["519","520","521","522","523","524","525","526"] : [];
    expect(state.contracts).toHaveLength(2);
    expect([...state.contracts,...state.contractDeck].sort()).toEqual([...faces,...extras].sort());
    expect(state.players.every(p => !p.personalContracts.length)).toBe(true);
  });

  it.each([0,1,2])("reserves exactly two for Shaddam even with %i already face up", visible => {
    const state = setup();
    const others = faces.filter(id => !["502","503"].includes(id));
    const arranged = [...others.slice(0, 2-visible), "502", "503", ...others.slice(2-visible)];
    state.contracts = arranged.splice(0,2);
    state.contractDeck = arranged;
    const owner = current(state).id;
    act(state, { card: "202" });
    expect(state.contracts).toHaveLength(2);
    expect([...state.contracts,...state.contractDeck].sort()).toEqual(others.sort());
    state.phase = "actions";
    state.tasks = [{ type: "contract", count: 1 }];
    expect(legalChoices(state).some(c => c.card === "502")).toBe(false);
    state.currentPlayerId = owner;
    expect(current(state)).toMatchObject({ contracts: [], personalContracts: ["502","503"] });
    const row = [...state.contracts];
    act(state, { card: "502" });
    expect(state.contracts).toEqual(row);
    expect(current(state)).toMatchObject({ contracts: ["502"], personalContracts: ["503"] });
  });

  it("replenishes one identical token at a time and pays only the excess icons", () => {
    const state = turn();
    state.contracts = ["506","506"];
    state.contractDeck = [];
    applyEffect(state, current(state), { contract: 3 });
    act(state, { card: "506" });
    expect(state.contracts).toEqual(["506"]);
    act(state, { card: "506" });
    act(state, { variant: "empty" });
    expect(current(state)).toMatchObject({ contracts: ["506","506"], solari: 2 });
  });

  it("fulfills both Espionage copies but excludes one acquired after entry", () => {
    const state = turn();
    Object.assign(current(state), { contracts: ["506","506"], hand: ["108"], spice: 1 });
    act(state, { location: "espionage" }, true);
    state.contracts = ["506"];
    applyEffect(state, current(state), { contract: 1 });
    act(state, { card: "506", type: "contract" });
    act(state, { card: "506", type: "resolve" });
    act(state, { card: "108", type: "resolve" });
    act(state, { card: "506", type: "resolve" });
    expect(current(state)).toMatchObject({ solari: 6, contracts: ["506"], completedContracts: 2 });
    expect(current(state).intrigues).toHaveLength(1);
  });

  it("requires a Maker visit even when gaining enough spice before entry", () => {
    const state = turn();
    Object.assign(current(state), { contracts: ["508","508","507"], hand: ["94"] });
    gainSpice(state, current(state), 3);
    expect(current(state).completedContracts).toBe(0);
    const other = structuredClone(state);
    act(other, { location: "acceptContract" });
    expect(current(other).completedContracts).toBe(0);
    act(state, { location: "imperialBasin" });
    expect(current(state)).toMatchObject({ spice: 4, completedContracts: 3, solari: 10 });
  });

  it("leaves newly accepted Harvest tokens for a later turn", () => {
    const state = turn();
    Object.assign(current(state), { contracts: ["508"], hand: ["183"] });
    state.contracts = ["508"];
    act(state, { location: "imperialBasin" });
    act(state, { type: "contract", card: "508" });
    gainSpice(state, current(state), 3);
    gainSpice(state, current(state), 1);
    expect(current(state)).toMatchObject({ contracts: ["508"], completedContracts: 1, solari: 3 });
  });

  it("completes an owned contract with CHOAM Demands without taking a new one", () => {
    const state = turn();
    const row = [...state.contracts];
    Object.assign(current(state), { contracts: ["512","506"], hand: ["90"], technologies: ["163"], deck: ["dagger"] });
    act(state, { location: "arrakeen" }, true);
    act(state, { card: "90" });
    act(state, { target: "512" });
    expect(state.contracts).toEqual(row);
    expect(current(state)).toMatchObject({ contracts: ["506"], completedContracts: 1, hand: ["dagger"], water: 2 });
    expect(legalChoices(state).some(c => c.card === "512")).toBe(false);
  });

  it.each(["182","183"])("allows the four-contract trash option on %s", card => {
    const state = turn();
    Object.assign(current(state), { completedContracts: 4, hand: [card] });
    act(state, { type: "reveal" });
    act(state, { target: "trash" });
    expect(current(state)).toMatchObject({ points: 1, played: [], spice: 0 });
  });
});
