import { describe, it, expect } from "vitest";
import { finishRound } from "../combat";
import { activeLocations, locations, posts } from "../board";
import { createDuneState } from "../setup";
import { applyDuneAction, duneAction } from "../rules";
import { legalChoices } from "../choices";
import { current, advanceInfluence } from "../effects";
import { projectDuneView } from "../projectView";
import type { Choice, DuneState } from "../state";

function table() {
  const state = createDuneState({ seed: "uprising", playerIds: ["a", "b", "c"], playerNames: {} });
  state.phase = "actions";
  state.currentPlayerId = "a";
  state.players.forEach(player => player.leader = "180");
  return state;
}
function act(state: DuneState, fields: Partial<Choice>, manual = false) {
  const choices = legalChoices(state);
  const index = choices.findIndex(entry => Object.entries(fields).every(([key, value]) => entry[key as keyof Choice] === value));
  expect(index, JSON.stringify(fields)).toBeGreaterThanOrEqual(0);
  const action = duneAction(state.step, state.currentPlayerId!, choices, index);
  if (manual) action.payload.manual = true;
  const result = applyDuneAction(state, action);
  for (const key of Object.keys(state)) if (!(key in result.state)) Reflect.deleteProperty(state, key);
  Object.assign(state, result.state);
  return result.events;
}
describe("Uprising reference positions", () => {
  it("links precisely 13 posts to 22 spaces", () => {
    expect(posts).toHaveLength(13);
    expect(locations).toHaveLength(22);
    expect(locations.flatMap(place => place.posts)).toHaveLength(24);
    expect(locations.filter(place => place.posts.length === 2).map(place => place.id).sort()).toEqual(["researchStation","spiceRefinery"]);
  });
  it("keeps objective and conflict hidden during draft", () => {
    const state = table();
    state.phase = "leaders";
    const view = projectDuneView(state, "a");
    expect(view.conflict.rewards).toEqual([]);
    expect(view.firstPlayerId).toBe("");
  });
  it("counts physical copies separately from gallery faces", () => {
    for (const full of [true, false]) {
      const state = createDuneState({ seed: "supply", playerIds: ["a","b","c"], playerNames: {},
        enabledExpansions: full ? ["choam","technology","bloodlines"] : [] });
      expect(state.market.length + state.imperiumDeck.length).toBe(full ? 101 : 65);
      expect(state.intrigueDeck).toHaveLength(full ? 62 : 40);
      expect(state.skills.length + state.skillDeck.length).toBe(full ? 14 : 0);
    }
  });
  it("includes pre-placement mercenaries in combat deployment", () => {
    const state = table();
    Object.assign(current(state), { solari: 3, intrigues: ["128"], hand: ["duneTheDesertPlanet"] });
    act(state, { card: "128" });
    act(state, { location: "imperialBasin" });
    act(state, { type: "deploy", value: 4 });
    expect(state.players[0].deployed).toBe(4);
  });
  it("counts territory income and maker bonus toward the same contract", () => {
    const state = table();
    Object.assign(current(state), { contracts: ["508"], hand: ["duneTheDesertPlanet"] });
    state.control.imperialBasin = "a";
    state.spiceBonus.imperialBasin = 1;
    act(state, { location: "imperialBasin" });
    expect(state.players[0]).toMatchObject({ spice: 3, solari: 3, completedContracts: 1 });
  });
  it("immediately reveals new cards from Cunning", () => {
    const state = table();
    Object.assign(current(state), { intrigues: ["133"], deck: ["convincingArgument"] });
    act(state, { type: "reveal" });
    act(state, { card: "133" });
    expect(current(state)).toMatchObject({ persuasion: 2, hand: [], revealedCards: ["convincingArgument"] });
  });
  it("breaches before checking the summon", () => {
    const state = table();
    state.conflict.location = "imperialBasin";
    Object.assign(current(state), { intrigues: ["137"], water: 2 });
    act(state, { card: "137" });
    expect(state.shieldWall).toBe(false);
    expect(current(state)).toMatchObject({ water: 0, sandworms: 1 });
  });
  it("requires two separate spies for infiltration plus intelligence", () => {
    const state = table();
    state.occupants.researchStation = ["b"];
    Object.assign(current(state), { hand: ["reconnaissance"], spies: ["F","H"], water: 2 });
    act(state, { location: "researchStation", target: "H", intelligence: "F" });
    expect(current(state).hand).toHaveLength(3);
    expect(current(state).spies).toEqual([]);
  });
  it("checks another Fremen card instead of the influence track", () => {
    const state = table();
    current(state).hand = ["11"];
    current(state).influence.fremen = 2;
    act(state, { type: "reveal" });
    expect(legalChoices(state).some(action => ["deploy","mobilize"].includes(action.type))).toBe(false);
    const bonded = table();
    current(bonded).hand = ["11","23"];
    act(bonded, { type: "reveal" });
    act(bonded, { type: "mobilize" });
    expect(current(bonded).deployed).toBe(1);
  });
  it("allows a reenlisted commander in addition to two garrison troops", () => {
    const state = table();
    Object.assign(current(state), { reserveCommanders: 1, solari: 2, hand: ["duneTheDesertPlanet"] });
    act(state, { location: "imperialBasin" });
    act(state, { type: "reenlist" });
    expect(legalChoices(state).some(action => action.type === "deploy" && action.value === 3)).toBe(false);
    act(state, { type: "deploy", value: 2, target: "1" });
    expect(state.players[0]).toMatchObject({ deployed: 2, deployedCommanders: 1 });
  });
  it("requires two technologies to trigger Ixian Ambassador", () => {
    for (const count of [1,2]) {
      const state = table();
      Object.assign(current(state), { technologies: ["167","164"].slice(0,count), hand: ["106"] });
      act(state, { type: "reveal" });
      expect(legalChoices(state).some(action => action.type === "influence")).toBe(count === 2);
    }
  });
  it("removes points on losing an alliance and falling below two", () => {
    const state = table();
    const seat = current(state);
    advanceInfluence(state, seat, "guild", 4);
    advanceInfluence(state, seat, "guild", -3);
    expect(seat.points).toBe(0);
    expect(state.alliances.guild).toBeUndefined();
  });
  it("lets each opponent discard privately and returns control", () => {
    const state = table();
    current(state).hand = ["35"];
    current(state).intrigues = ["133"];
    current(state).spies = ["A"];
    state.players[1].hand = ["dagger"];
    state.players[2].hand = ["60"];
    act(state, { location: "dutifulService" });
    expect(state.currentPlayerId).toBe("b");
    expect(JSON.stringify(act(state, { type: "discard" }))).not.toContain("Dagger");
    expect(state.currentPlayerId).toBe("c");
    act(state, { type: "discard" });
    expect(state.currentPlayerId).toBe("a");
    expect(state.players[2].spice).toBe(2);
    act(state, { type: "pass" });
    expect(state.currentPlayerId).toBe("b");
  });
  it("stacks council and engineering discounts and charges the chosen card", () => {
    const state = table();
    state.technologyStacks = [["167"]];
    Object.assign(current(state), { intrigues: ["118"], hand: ["dagger"], council: true });
    act(state, { type: "playIntrigue", variant: "discount", slot: 0 });
    act(state, { type: "technology", value: 0 });
    expect(current(state)).toMatchObject({ technologies: ["167"], discard: ["dagger"], spice: 0 });
    expect(projectDuneView(state, "a").topCard).toBe(current(state).deck.at(-1));
    expect(projectDuneView(state, "b").topCard).toBeUndefined();
    expect(projectDuneView(state, null).topCard).toBeUndefined();
  });
  it("passes combat priority after the final troop retreats and Chani earns spice", () => {
    const state = table();
    state.phase = "combat";
    state.players[1].deployed = 1;
    Object.assign(current(state), { leader: "190", training: 2, deployed: 1, intrigues: ["110"] });
    act(state, { type: "playIntrigue", variant: "discount", value: 1 });
    expect(state.currentPlayerId).toBe("b");
    expect(state.players[0]).toMatchObject({ deployed: 0, training: 3, spice: 1 });
    act(state, { type: "pass" });
    expect(state.phase !== "combat" || state.resolvingRewards).toBe(true);
  });
  it("ends an empty combat and resets Chani’s track without carrying the surplus", () => {
    const state = table();
    state.phase = "combat";
    Object.assign(current(state), { leader: "190", training: 7, deployed: 2, intrigues: ["110"] });
    act(state, { type: "playIntrigue", value: 2 });
    expect(state.players[0]).toMatchObject({ water: 2, training: 0 });
    expect(state.round).toBe(2);
  });
  it("keeps the reserved market discount and purchase trigger separate", () => {
    const state = table();
    state.market = ["106"];
    Object.assign(current(state), { intrigues: ["138","143"], persuasion: 10 });
    act(state, { card: "143", slot: 0 });
    act(state, { card: "138" });
    expect(current(state).garrison).toBe(3);
    expect(projectDuneView(state, "b").heldMarket).toEqual([]);
    act(state, { type: "reveal" });
    act(state, { type: "buyCard", slot: state.market.length + state.reserve.length });
    expect(current(state)).toMatchObject({ garrison: 4, heldMarket: [], discard: ["106"] });
  });
  it("pays selected spy pairs for a third-level victory without losing influence", () => {
    const state = table();
    state.phase = "combat";
    state.conflicts = [];
    state.conflict = { ...state.conflict, rewards: [{ points: 1, ability: "paySpies" }, {}, {}] };
    Object.assign(current(state), { spies: ["A","F","H"], deployed: 1 });
    act(state, { type: "pass" });
    act(state, { type: "ability", target: "AH" });
    expect(state.players[0]).toMatchObject({ spies: ["F"], points: 2 });
  });
  it("uses the matching conflict icon only once and preserves wildcards until pass", () => {
    const state = table();
    state.phase = "endgame";
    Object.assign(current(state), { symbols: ["●","★","◆"], intrigues: ["157","159"] });
    act(state, { card: "157", target: "●" });
    expect(current(state)).toMatchObject({ points: 1, symbols: ["★","◆"] });
    act(state, { card: "159", target: "★" });
    act(state, { type: "pass" });
    expect(state.players[0]).toMatchObject({ points: 2, symbols: ["◆"] });
  });
  it("uses influence on a rival alliance for Shadow Alliance", () => {
    const state = table();
    state.phase = "endgame";
    current(state).intrigues = ["160"];
    current(state).influence.guild = 4;
    state.alliances.guild = "a";
    expect(legalChoices(state).some(choice => choice.card === "160")).toBe(false);
    state.alliances.guild = "b";
    act(state, { card: "160" });
    expect(current(state).points).toBe(1);
  });
  it("limits free acquisitions and replaces the exact market slot", () => {
    const state = table();
    state.market = ["538","11","11"];
    state.imperiumDeck = ["106"];
    Object.assign(current(state), { intrigues: ["148"], sandworms: 1 });
    expect(legalChoices(state).some(choice => choice.card === "148" && choice.slot === 0)).toBe(false);
    act(state, { card: "148", slot: 2 });
    expect(current(state).hand).toEqual(["11"]);
    expect(state.market).toEqual(["538","11","106"]);
  });
  it("charges entry first and lets the player choose whether faction or space resolves first", () => {
    const state = table();
    Object.assign(current(state), { hand: ["diplomacy"], water: 1 });
    act(state, { location: "desertTactics" }, true);
    expect(current(state)).toMatchObject({ water: 0, garrison: 3 });
    expect(current(state).influence.fremen).toBe(0);
    const reordered = JSON.parse(JSON.stringify(state)) as DuneState;
    act(reordered, { type: "resolve", taskIndex: 1 });
    expect(current(reordered).influence.fremen).toBe(1);
    expect(current(reordered).garrison).toBe(3);
    act(reordered, { type: "resolve" });
    expect(current(reordered)).toMatchObject({ water: 0, garrison: 4 });
    expect(legalChoices(reordered).some(choice => choice.type === "deploy" && choice.value === 3)).toBe(true);
  });
  it("allows purchases between individually ordered reveals and preserves the command total", () => {
    const state = table();
    state.market = ["11"];
    Object.assign(current(state), { hand: ["101","convincingArgument","convincingArgument"], council: true });
    act(state, { type: "reveal" }, true);
    expect(current(state).persuasion).toBe(2);
    act(state, { type: "buyCard", card: "11" });
    act(state, { type: "resolve", card: "convincingArgument" });
    act(state, { type: "resolve", card: "convincingArgument" });
    act(state, { type: "resolve", card: "101" });
    expect(current(state)).toMatchObject({ garrison: 5, persuasion: 6, spentPersuasion: 1 });
  });
  it("privately sorts three deck cards without revealing the selection to observers", () => {
    const state = table();
    current(state).hand = ["74"];
    current(state).deck = ["11","dagger","reconnaissance","signetRing"];
    act(state, { card: "74", location: "desertTactics" });
    expect(projectDuneView(state, "b").legal).toEqual([]);
    expect(legalChoices(state).filter(choice => choice.type === "ability")).toHaveLength(6);
    const events = act(state, { type: "ability", slot: 2, target: "0" });
    expect(JSON.stringify(events)).not.toContain("Signet");
    expect(current(state)).toMatchObject({ hand: ["signetRing"], deck: ["11"], discard: ["reconnaissance"] });
  });
  it("uses the visited faction for double influence and charges the discarded guild card", () => {
    const state = table();
    current(state).hand = ["75"];
    act(state, { card: "75", location: "deliverSupplies" });
    expect(state.players[0].influence.guild).toBe(2);
    const other = table();
    current(other).hand = ["12","60"];
    act(other, { card: "12", location: "deliverSupplies" });
    act(other, { type: "ability", card: "60" });
    expect(other.players[0].hand).toHaveLength(2);
    expect(other.players[0]).toMatchObject({ spice: 2, discard: ["60"] });
  });
  it("grants the next Sisterhood play all icons for this round only", () => {
    const state = table();
    Object.assign(current(state), { hand: ["85","14"], deck: ["dagger"] });
    act(state, { card: "85", location: "secrets" });
    state.currentPlayerId = "a";
    state.turn = "choose";
    act(state, { card: "14", location: "deliverSupplies" });
    expect(state.players[0].hand).toContain("dagger");
    expect(state.players[0].empowered).toBe(false);
  });
  it("passes with Litany without spending an agent", () => {
    const state = table();
    Object.assign(current(state), { hand: ["107"], deck: ["dagger"] });
    act(state, { type: "skipTurn" });
    expect(state.players[0]).toMatchObject({ played: ["107"], hand: ["dagger"], agents: 2 });
    expect(state.currentPlayerId).toBe("b");
  });
  it("tracks Chani's combat losses as a separate source after retreats", () => {
    const state = table();
    state.phase = "combat";
    Object.assign(current(state), { leader: "190", training: 2, deployed: 1 });
    state.conflict.rewards = [{ water: 1 }, {}, {}];
    act(state, { type: "pass" });
    expect(state.players[0]).toMatchObject({ deployed: 0, training: 3, spice: 1 });
  });
  it("grants temporary Emperor access without permanently changing the card", () => {
    const state = table();
    Object.assign(current(state), { hand: ["dagger"], intrigues: ["113"] });
    act(state, { variant: "invitation" });
    act(state, { location: "dutifulService" });
    expect(state.players[0].influence.emperor).toBe(1);
    expect(state.players[0].invitation).toBe(false);
  });
  it("moves the rival spy before placing the actor's spy and restores the turn", () => {
    const state = table();
    Object.assign(current(state), { intrigues: ["114"], hand: ["diplomacy"] });
    state.players[1].spies = ["A"];
    act(state, { location: "dutifulService" });
    act(state, { card: "114" });
    expect(state.currentPlayerId).toBe("b");
    act(state, { type: "spy", target: "B" });
    expect(state.currentPlayerId).toBe("a");
    act(state, { type: "spy", target: "A" });
    expect(state.players[1].spies).toEqual(["B"]);
    expect(state.players[0].spies).toEqual(["A"]);
  });
  it("takes one of three bank contracts without changing the public offers", () => {
    const state = table();
    state.contracts = ["511","512"];
    state.contractDeck = ["504","505","506","507"];
    Object.assign(current(state), { deployedThisTurn: 3, intrigues: ["111"] });
    act(state, { card: "111" });
    expect(legalChoices(state).map(choice => choice.card)).toEqual(["505","506","507"]);
    act(state, { card: "506" });
    expect(current(state).contracts).toEqual(["506"]);
    expect(state.contractDeck).toEqual(["504"]);
    expect(state.contracts).toEqual(["511","512"]);
  });
  it("keeps follow-up decisions with the reward recipient", () => {
    const state = table();
    state.currentPlayerId = "b";
    state.resumePlayer = "a";
    state.tasks = [{ type: "technology", count: 1, owner: "b" }];
    state.technologyStacks = [["167"]];
    current(state).spice = 2;
    act(state, { type: "technology", card: "167" });
    expect(state.currentPlayerId).toBe("b");
    act(state, { type: "influence", target: "guild" });
    expect(state.players[1].influence.guild).toBe(1);
    expect(state.currentPlayerId).toBe("a");
  });
});

describe("Esmar Tuek and Tuek’s Sietch", () => {
  const location = "tueksSietch";
  function draft(leader = "188") {
    const state = createDuneState({
      seed: "tueks-sietch", playerIds: ["a", "b", "c"], playerNames: {}, enabledExpansions: ["bloodlines"],
    });
    state.first = 0;
    state.currentPlayerId = "c";
    act(state, { card: "199" });
    act(state, { card: "194" });
    act(state, { card: leader });
    return state;
  }

  it("adds the shared Maker space only when Esmar is drafted, with no linked spy post", () => {
    const absent = draft("180");
    current(absent).hand = ["duneTheDesertPlanet"];
    expect(activeLocations(absent)).toHaveLength(22);
    expect(legalChoices(absent).some(choice => choice.location === location)).toBe(false);
    finishRound(absent);
    expect(absent.spiceBonus[location]).toBeUndefined();
    const state = draft();
    expect(current(state)).toMatchObject({ leader: "188", solari: 0 });
    expect(activeLocations(projectDuneView(state, "c"))).toHaveLength(23);
    expect(activeLocations(state).at(-1)).toMatchObject({ id: location, access: "spiceTrade", combat: true, posts: [] });
    expect(state.spiceBonus[location]).toBe(0);
    finishRound(state);
    expect(state.spiceBonus[location]).toBe(1);
    finishRound(state);
    expect(state.spiceBonus[location]).toBe(2);
  });

  it("collects bonus spice with a draw and grants Esmar Solari and a combat deployment", () => {
    const state = draft();
    state.spiceBonus[location] = 2;
    Object.assign(current(state), { hand: ["duneTheDesertPlanet"], deck: ["dagger"] });
    expect(legalChoices(state).filter(choice => choice.location === location).map(choice => choice.variant)).toEqual(["spice","draw"]);
    act(state, { location, variant: "draw" });
    expect(current(state)).toMatchObject({ hand: ["dagger"], solari: 1, spice: 2 });
    expect(state.spiceBonus[location]).toBe(0);
    act(state, { type: "deploy", value: 2 });
    expect(state.players[0].deployed).toBe(2);
    finishRound(state);
    expect(state.spiceBonus[location]).toBe(0);
  });

  it("gives Esmar a private intrigue on an opponent visit and blocks further entry", () => {
    const state = draft();
    state.currentPlayerId = "b";
    state.intrigueDeck = ["133"];
    state.spiceBonus[location] = 2;
    Object.assign(current(state), { hand: ["duneTheDesertPlanet"], contracts: ["508"] });
    const events = act(state, { location, variant: "spice" });
    expect(current(state)).toMatchObject({ spice: 3, hand: [], completedContracts: 1, intrigues: [] });
    expect(projectDuneView(state, "a").intrigues).toEqual(["133"]);
    expect(projectDuneView(state, "b").players[0].intrigueCount).toBe(1);
    expect(JSON.stringify(events)).not.toContain("Cunning");
    act(state, { type: "skip" });
    state.currentPlayerId = "c";
    Object.assign(current(state), { hand: ["signetRing"], spies: ["J","K","L"] });
    expect(legalChoices(state).some(choice => choice.location === location)).toBe(false);
  });

  it.each([true, false])("lets Esmar place spice before harvesting, manual = %s", manual => {
    const state = draft();
    current(state).hand = ["signetRing"];
    act(state, { location, variant: "spice" }, manual);
    if (manual) act(state, { type: "resolve", card: "signetRing" });
    act(state, { type: "ability", target: "place" });
    expect(state.spiceBonus[location]).toBe(1);
    const restored = JSON.parse(JSON.stringify(state)) as DuneState;
    act(restored, { type: "resolve" });
    expect(current(restored)).toMatchObject({ spice: 2, solari: 1 });
    expect(restored.spiceBonus[location]).toBe(0);
    expect(legalChoices(restored).some(choice => choice.type === "resolve")).toBe(false);
  });

  it("can leave the extra spice behind instead, even on an occupied space", () => {
    const state = draft();
    current(state).hand = ["signetRing"];
    act(state, { location, variant: "spice" });
    act(state, { type: "resolve" });
    act(state, { type: "ability", target: "place" });
    expect(current(state).spice).toBe(1);
    finishRound(state);
    expect(state.spiceBonus[location]).toBe(1);
  });

  it("removes exactly one bonus from a nonempty Maker pile, including the Sietch", () => {
    const state = draft();
    state.spiceBonus.deepDesert = 2;
    state.spiceBonus[location] = 1;
    current(state).hand = ["signetRing"];
    act(state, { location: "spiceRefinery", variant: "normal" });
    const targets = legalChoices(state).filter(choice => choice.type === "ability").map(choice => choice.target);
    expect(targets).toEqual(["place", "deepDesert", location]);
    act(state, { type: "ability", target: "deepDesert" });
    expect(current(state).spice).toBe(1);
    expect(state.spiceBonus).toMatchObject({ deepDesert: 1, tueksSietch: 1 });
  });
});
