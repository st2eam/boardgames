import { describe, expect, it } from "vitest";
import { imperiumCards } from "../cards";
import { legalChoices } from "../choices";
import { applyEffect, current } from "../effects";
import { cardById } from "../library";
import { createDuneState } from "../setup";
import { projectDuneView } from "../projectView";
import { act } from "./act";

function table(...hand: string[]) {
  const state = createDuneState({ seed: "reference", playerIds: ["a","b","c"], playerNames: {},
    enabledExpansions: ["bloodlines","choam"] });
  state.phase = "actions";
  state.currentPlayerId = "a";
  state.players.forEach(p => { p.leader = "196"; });
  state.commanders = [];
  current(state).hand = hand;
  return state;
}

describe("Imperium action and reveal windows", () => {
  it("previews only the viewer's reveal including conditional icons and passive income", () => {
    const state = table("30", "49", "184", "dagger");
    const seat = current(state);
    Object.assign(seat, { persuasion: 1, council: true, swordmaster: true, spies: ["A", "B"],
      completedContracts: 2, deployedCommanders: 1, skills: ["commanderCharismatic"] });
    state.occupants.assemblyHall = ["a"];
    const before = structuredClone(state);
    const view = projectDuneView(state, "a");
    expect(view.persuasionOnReveal).toBe(13);
    expect(view.players[0].persuasion).toBe(1);
    expect(projectDuneView(state, null).persuasionOnReveal).toBeUndefined();
    expect(projectDuneView(state, "b").players[0].persuasion).toBe(1);
    expect(state).toEqual(before);
    seat.spies.pop();
    expect(projectDuneView(state, "a").persuasionOnReveal).toBe(11);
    act(state, { type: "reveal" });
    expect(projectDuneView(state, "a").persuasionOnReveal).toBeUndefined();
    expect(current(state).persuasion).toBe(11);
  });

  it.each(imperiumCards.map(card => [card.id, card.name.en] as const))("%s %s resolves in either mode", id => {
    for (const manual of [false,true]) for (const reveal of [false,true]) {
      const state = table(id, "15", "19", "23", "dagger");
      Object.assign(current(state), { solari: 7, spice: 5, water: 3, spies: ["A","C","J"],
        deployed: 2, deployedCommanders: 1, contracts: ["511","508"], completedContracts: 4 });
      const action = legalChoices(state).find(c => reveal ? c.type === "reveal" : c.card === id && c.type === "sendAgent");
      if (!action) {
        expect(reveal).toBe(false);
        expect(["11","25","107"]).toContain(id);
        if (id === "107") act(state, { type: "skipTurn" });
        continue;
      }
      act(state, { type: action.type, card: action.card, location: action.location }, manual);
      for (let step = 0; state.tasks.length; step++) {
        expect(step).toBeLessThan(50);
        const choices = legalChoices(state);
        const choice = choices.find(c => !["playIntrigue","buyCard","useTechnology","reenlist"].includes(c.type));
        expect(choice).toBeDefined();
        act(state, { type: choice!.type, card: choice!.card, taskIndex: choice!.taskIndex });
      }
      for (const player of state.players) {
        expect(Math.min(player.spice, player.solari, player.water, player.garrison, player.deployed)).toBeGreaterThanOrEqual(0);
        expect(player.garrison + player.deployed + player.memories).toBeLessThanOrEqual(12);
      }
    }
  });

  it.each(["14","56","58","64","78","87"])("checks a second Bene Gesserit card rather than influence for %s", id => {
    function play(withSister: boolean) {
      const state = table();
      const player = current(state);
      player.played = withSister ? [id,"19"] : [id];
      player.influence.sisterhood = withSister ? 0 : 5;
      applyEffect(state, player, cardById(id).agent, id);
      return { player, options: legalChoices(state) };
    }
    const alone = play(false), together = play(true);
    if (id === "14") {
      expect(alone.player.hand).toEqual([]);
      expect(together.player.hand).toEqual(["14"]);
    } else if (id === "56" || id === "78") {
      expect([alone.player.garrison,together.player.garrison]).toEqual([3,5]);
    } else if (id === "87") {
      expect(alone.options.some(c => c.effect?.sisterhood)).toBe(false);
      expect(together.options.some(c => c.effect?.sisterhood)).toBe(true);
    } else expect([alone.player.hand.length,together.player.hand.length]).toEqual([0,1]);
  });

  it.each(["19","22"])("pays the second independent influence benefit during the Agent turn for %s", id => {
    const state = table();
    current(state).influence[id === "19" ? "fremen" : "guild"] = 2;
    applyEffect(state, current(state), cardById(id).agent, id);
    expect(current(state)).toMatchObject({ spice: 1, water: 1, solari: 0 });
  });

  it.each([true,false])("replaces the normal faction step only on paying both cards, manual = %s", manual => {
    const state = table("66","15");
    act(state, { card: "66", location: "deliverSupplies" }, manual);
    if (manual) act(state, { card: "66" });
    const keep = structuredClone(state);
    act(keep, { target: "skip" });
    expect(keep.players[0]).toMatchObject({ influence: { guild: 1 }, played: ["66"], hand: ["15"] });
    act(state, { card: "15" });
    expect(state.players[0]).toMatchObject({ influence: { guild: 2 }, played: [], hand: [] });
    expect(state.players[0].intrigues).toHaveLength(1);
  });

  it.each([true,false])("checks Command once after spending persuasion and recalling spies, manual = %s", manual => {
    const state = table("64","101");
    state.market = ["11","11"];
    current(state).spies = ["A","F"];
    act(state, { type: "reveal" }, manual);
    if (manual) {
      act(state, { card: "101" });
      act(state, { card: "64" });
    }
    expect(current(state)).toMatchObject({ persuasion: 3, garrison: 3 });
    act(state, { type: "buyCard", card: "11" });
    act(state, { type: "ability", target: "AF" });
    expect(current(state)).toMatchObject({ persuasion: 5, spentPersuasion: 1, garrison: 5 });
    act(state, { type: "buyCard", card: "11" });
    expect(current(state).garrison).toBe(5);
    expect(state.pendingCommand).toBeUndefined();
  });

  it("requires an actual spy recall and respects the printed two-spy cost", () => {
    const state = table("25","64");
    current(state).spies = ["A","C","F"];
    act(state, { type: "reveal" });
    act(state, { target: "A" });
    act(state, { target: "CF" });
    expect(current(state)).toMatchObject({ persuasion: 7, spies: [], recalledSpy: true });
    expect(current(state).intrigues).toHaveLength(1);
  });

  it("buys to hand with Solari and refills the exact market slot", () => {
    const state = table("73");
    state.market = ["11","15","11"];
    state.imperiumDeck = ["23"];
    current(state).solari = 1;
    act(state, { location: "dutifulService" });
    act(state, { card: "11", slot: 2 });
    expect(state.market).toEqual(["11","15","23"]);
    expect(current(state)).toMatchObject({ solari: 0, hand: ["11"], persuasion: 0 });
  });

  it("charges two discards and five Solari without revealing hand choices in the log", () => {
    const state = table("69","92","60");
    current(state).solari = 5;
    act(state, { location: "dutifulService" });
    const events = act(state, { card: "92", target: "60" });
    expect(current(state)).toMatchObject({ solari: 3, spice: 2, points: 1, hand: [] });
    expect(JSON.stringify(events)).not.toContain("Corrupt Bureaucrat");
  });

  it("only permits the worm alternative with hooks, water and an open battlefield", () => {
    const state = table("71");
    state.conflict.location = "arrakeen";
    current(state).hooks = true;
    act(state, { type: "reveal" });
    expect(legalChoices(state).some(c => c.effect?.sandworm)).toBe(false);
    state.shieldWall = false;
    const worm = legalChoices(state).find(c => c.effect?.sandworm);
    expect(worm?.effect?.water).toBe(-1);
    const dry = structuredClone(state);
    current(dry).water = 0;
    expect(legalChoices(dry).some(c => c.effect?.sandworm)).toBe(false);
    act(state, { type: "ability" });
    expect(current(state).persuasion).toBe(2);
  });
});
