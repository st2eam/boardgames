import { describe, expect, it } from "vitest";
import { legalChoices } from "../choices";
import { advanceTurn, finishRound } from "../combat";
import { current, strength } from "../effects";
import { projectDuneView } from "../projectView";
import { createDuneState } from "../setup";
import { isTwistedIntrigue, twistedIntrigues } from "../twistedIntrigues";
import { applyDuneAction, duneAction } from "../rules";
import { act } from "./act";

function draft(leader = "187") {
  const state = createDuneState({
    seed: "piter", playerIds: ["a", "b", "c"], playerNames: {}, enabledExpansions: ["bloodlines", "technology"],
  });
  state.first = 0;
  state.currentPlayerId = "c";
  act(state, { card: "199" });
  act(state, { card: "194" });
  state.players[0].technologies = ["178"];
  act(state, { card: leader });
  return state;
}

function position(...intrigues: string[]) {
  const state = draft();
  const player = current(state);
  player.intrigues = intrigues;
  player.technologies = [];
  player.deck = ["reconnaissance"];
  player.hand = ["dagger"];
  state.intrigueDeck = ["133"];
  return state;
}

describe("Piter De Vries", () => {
  it("shuffles one of each at draft and draws privately every round, outside the Suspensor Suits window", () => {
    expect(draft("180").twistedIntrigueDeck).toEqual([]);
    const state = draft();
    const cards = [...current(state).intrigues, ...state.twistedIntrigueDeck];
    expect(cards).toHaveLength(12);
    expect(new Set(cards).size).toBe(12);
    expect(new Set(cards)).toEqual(new Set(twistedIntrigues.map(card => card.id)));
    expect(state.intrigueDeck.some(isTwistedIntrigue)).toBe(false);
    expect(state.twistedIntrigueDeck).toEqual(draft().twistedIntrigueDeck);
    expect(current(state).deployed).toBe(0);
    expect(projectDuneView(state, "a").intrigues).toEqual([cards[0]]);
    for (const viewer of ["b", null]) {
      const view = projectDuneView(state, viewer);
      expect(view.players[0].intrigueCount).toBe(1);
      expect(JSON.stringify(view)).not.toContain("twisted");
    }
    finishRound(state);
    expect(state.players[0].intrigues).toEqual([cards[0], cards.at(-1)]);
    expect(state.twistedIntrigueDeck).toHaveLength(10);
  });

  it("keeps an exchanged twisted card out of the reshuffled normal supply", () => {
    const state = position("twistedWithdrawn");
    state.tasks = [{ type: "exchange", count: 1 }];
    state.intrigueDeck = [];
    state.intrigueDiscard = ["133"];
    act(state, { type: "exchange" });
    expect(current(state).intrigues).toEqual(["133"]);
    expect(state.twistedIntrigueDiscard).toEqual(["twistedWithdrawn"]);
  });

  it("lets a rival steal and use a twisted intrigue without disclosing the draw", () => {
    const state = position("twistedSadistic","twistedShrewd","twistedDevious","twistedControlled");
    state.currentPlayerId = "b";
    current(state).hand = ["diplomacy"];
    const events = act(state, { location: "secrets" });
    expect(state.players[0].intrigues).toHaveLength(3);
    const stolen = current(state).intrigues.find(isTwistedIntrigue)!;
    expect(stolen).toBeDefined();
    expect(JSON.stringify(events)).not.toContain(stolen);
    expect(projectDuneView(state, "c").intrigues).toEqual([]);
    if (stolen === "twistedShrewd") {
      state.phase = "combat";
      current(state).deployed = 2;
    }
    act(state, { type: "playIntrigue", card: stolen });
    expect(state.twistedIntrigueDiscard).toEqual([stolen]);
  });

  it("Ambitious requires three actual troops and an opposing lead in the chosen faction", () => {
    const state = position("twistedAmbitious");
    Object.assign(current(state), { garrison: 1, deployed: 1, sandworms: 2 });
    state.players[1].influence.guild = 2;
    expect(legalChoices(state).some(c => c.type === "playIntrigue")).toBe(false);
    current(state).commanders = 1;
    expect(legalChoices(state).filter(c => c.type === "playIntrigue")).toHaveLength(1);
    act(state, { card: "twistedAmbitious" });
    expect(current(state)).toMatchObject({ influence: { guild: 1 }, garrison: 0, deployed: 0, commanders: 0, reserveCommanders: 1, sandworms: 2 });
  });

  it("Calculating counts types, not pieces", () => {
    const state = position("twistedCalculating");
    Object.assign(current(state), { deployed: 4, deployedCommanders: 2, sandworms: 1 });
    act(state, { card: "twistedCalculating" });
    expect(current(state).solari).toBe(3);
  });

  it.each(["keepTop", "drawTop", "discardTop"])("Controlled keeps the top card private through %s", target => {
    const state = position("twistedControlled");
    current(state).solari = 1;
    act(state, { card: "twistedControlled" });
    expect(legalChoices(state).map(c => c.target)).toEqual(["keepTop", "discardTop", "drawTop"]);
    expect(projectDuneView(state, "a").topCard).toBe("reconnaissance");
    expect(projectDuneView(state, "b").topCard).toBeUndefined();
    const events = act(state, { target });
    expect(JSON.stringify(events)).not.toContain("Reconnaissance");
    expect(current(state).solari).toBe(Number(target !== "drawTop"));
    const zone = target === "keepTop" ? "deck" : target === "drawTop" ? "hand" : "discard";
    expect(current(state)[zone]).toContain("reconnaissance");
    expect(projectDuneView(state, "a").topCard).toBeUndefined();
  });

  it("Controlled grants one sword in combat without exposing a card", () => {
    const state = position("twistedControlled");
    state.phase = "combat";
    current(state).deployed = 1;
    act(state, { card: "twistedControlled" });
    expect(current(state).swords).toBe(1);
    expect(state.tasks).toEqual([]);
  });

  it("Devious can trash only from hand or deploy two, excluding the Signet recruit", () => {
    const state = position("twistedDevious");
    current(state).discard = ["diplomacy"];
    expect(legalChoices(state).filter(c => c.variant === "trashHand").map(c => c.target)).toEqual(["dagger"]);
    const copy = structuredClone(state);
    act(copy, { variant: "trashHand" });
    expect(current(copy).hand).toEqual([]);
    expect(current(copy).discard).toEqual(["diplomacy"]);
    Object.assign(current(state), { garrison: 2, protectedTroops: 1, commanders: 2 });
    act(state, { variant: "deployGarrison" });
    expect(legalChoices(state).some(c => c.value === 2)).toBe(false);
    act(state, { type: "deploy", value: 1, target: "1" });
    expect(current(state)).toMatchObject({ deployed: 1, deployedCommanders: 1, garrison: 1 });
  });

  it("Discerning offers an unconditional draw only with an alliance", () => {
    const state = position("twistedDiscerning");
    expect(legalChoices(state).filter(c => c.type === "playIntrigue")).toHaveLength(1);
    const copy = structuredClone(state);
    act(copy, { card: "twistedDiscerning" });
    expect(current(copy).discard).toEqual(["dagger"]);
    state.alliances.emperor = "a";
    act(state, { card: "twistedDiscerning", target: undefined });
    expect(current(state).hand).toEqual(["dagger", "reconnaissance"]);
  });

  it.each([["133", 2], ["twistedDevious", 1]] as const)("Insidious gives %s only to the chosen rival", (target, spice) => {
    const state = position("twistedInsidious", target);
    const options = legalChoices(state).filter(c => c.card === "twistedInsidious");
    expect(options.map(c => c.slot)).toEqual([1, 2]);
    const events = act(state, { card: "twistedInsidious", target, slot: 2 });
    expect(JSON.stringify(events)).not.toMatch(/Cunning|Devious/);
    expect(current(state).spice).toBe(spice);
    expect(current(state).intrigues).toEqual([]);
    expect(projectDuneView(state, "c").intrigues).toEqual([target]);
    expect(projectDuneView(state, "b").intrigues).toEqual([]);
  });

  it("Resourceful grants three access icons for one turn without bypassing thresholds", () => {
    const state = position("twistedResourceful");
    current(state).hand = ["convincingArgument"];
    act(state, { card: "twistedResourceful" });
    const spaces = legalChoices(state).map(c => c.location);
    expect(spaces).toEqual(expect.arrayContaining(["arrakeen", "imperialBasin", "assemblyHall"]));
    expect(spaces).not.toContain("sietchTabr");
    expect(spaces).not.toContain("secrets");
    advanceTurn(state, current(state));
    expect(state.players[0].extraAccess).toBeUndefined();
  });

  it("Sadistic pays with a troop, never retreats it, then draws", () => {
    const state = position("twistedSadistic");
    Object.assign(current(state), { garrison: 0, deployed: 1, training: 2, leader: "190" });
    act(state, { card: "twistedSadistic" });
    expect(current(state)).toMatchObject({ garrison: 0, deployed: 0, spice: 1, hand: ["dagger","reconnaissance"] });
  });

  it("Shrewd cannot pay from the garrison and passes priority after losing the last fighter", () => {
    const state = position("twistedShrewd");
    state.phase = "combat";
    state.players[1].deployed = 1;
    current(state).sandworms = 1;
    expect(legalChoices(state).some(c => c.type === "playIntrigue")).toBe(false);
    Object.assign(current(state), { deployed: 1, sandworms: 0 });
    act(state, { card: "twistedShrewd" });
    expect(state.currentPlayerId).toBe("b");
    expect(state.players[0]).toMatchObject({ garrison: 3, deployed: 0, spice: 1 });
  });

  it("Sinister can split the cost and drops commander strength when the last commander is lost", () => {
    const state = position("twistedSinister");
    state.phase = "combat";
    Object.assign(current(state), { deployed: 1, deployedCommanders: 1, garrison: 1, commanderSwords: 2, swords: 3 });
    const index = legalChoices(state).findIndex(c => c.losses?.garrison && c.losses.deployedCommanders);
    expect(index).toBeGreaterThanOrEqual(0);
    const result = applyDuneAction(state, duneAction(state.step, "a", legalChoices(state), index));
    const player = current(result.state);
    expect(player).toMatchObject({ solari: 1, intrigues: ["133"], reserveCommanders: 1, garrison: 0 });
    expect(strength(player)).toBe(3);
  });

  it.each(["133", "twistedShrewd"])("Unnatural trashes %s and recruits only for a regular intrigue", target => {
    const state = position("twistedUnnatural", target);
    state.intrigueDeck = ["121"];
    act(state, { card: "twistedUnnatural" });
    expect(current(state).intrigues).toEqual(["121"]);
    expect(current(state).garrison).toBe(target === "133" ? 4 : 3);
    expect(state.intrigueDiscard).toEqual([]);
    expect(state.twistedIntrigueDiscard).toEqual(["twistedUnnatural"]);
  });

  it("Withdrawn passes without revealing or spending an agent, only as the first action", () => {
    const state = position("twistedWithdrawn", "twistedSadistic");
    const copy = structuredClone(state);
    act(copy, { card: "twistedSadistic" });
    expect(legalChoices(copy).some(c => c.card === "twistedWithdrawn")).toBe(false);
    act(state, { card: "twistedWithdrawn" });
    expect(state.currentPlayerId).toBe("b");
    expect(state.players[0]).toMatchObject({ agents: 2, revealed: false, hand: ["dagger"] });
  });
});
