import { describe, expect, it } from "vitest";
import { text } from "../catalog";
import { act } from "./act";
import { legalChoices } from "../choices";
import { advanceTurn, reveal } from "../combat";
import { advanceInfluence, applyEffect, completeContracts, current, drawCards, strength } from "../effects";
import { applyDuneAction, duneAction } from "../rules";
import { createDuneState } from "../setup";
import type { DuneState } from "../state";

function readyTable() {
  const state = createDuneState({
    seed: "rule-examples", playerIds: ["red", "blue", "green"], playerNames: {},
    enabledExpansions: ["choam", "bloodlines", "technology"],
  });
  state.phase = "actions";
  state.first = 0;
  state.currentPlayerId = "red";
  state.players.forEach((player, index) => {
    player.leader = ["198", "194", "195"][index];
    player.symbols = [];
  });
  return state;
}

function resolveFinalBattle(state: DuneState) {
  state.phase = "combat";
  state.conflicts = [];
  state.conflict = {
    name: text("测试冲突", "Test battle"), symbol: "◆", location: "arrakeen", level: 3,
    rewards: [{ points: 2, spice: 2 }, { solari: 2 }, { water: 1 }],
  };
  for (let turns = 0; turns < state.players.length && state.phase === "combat"; turns++) {
    advanceTurn(state, current(state));
  }
  expect(state.phase).toBe("endgame");
}

function chooseCard(state: DuneState, id: string) {
  const choices = legalChoices(state);
  const index = choices.findIndex(choice => choice.card === id);
  expect(index, id).toBeGreaterThanOrEqual(0);
  return applyDuneAction(state, duneAction(state.step, current(state).id, choices, index)).state;
}

describe("Dune influence and action tasks", () => {
  it("only transfers the alliance on a strict lead, with a single new-alliance reward", () => {
    const state = readyTable();
    const [red, blue] = state.players;
    blue.contracts = ["519"];
    advanceInfluence(state, red, "guild", 2);
    expect(red.points).toBe(1);
    advanceInfluence(state, red, "guild", 2);
    advanceInfluence(state, blue, "guild", 4);
    expect(state.alliances.guild).toBe("red");
    expect([red.points, blue.points, blue.completedContracts]).toEqual([2, 1, 0]);
    advanceInfluence(state, blue, "guild", 1);
    expect(state.alliances.guild).toBe("blue");
    expect([red.points, blue.points, blue.completedContracts]).toEqual([1, 2, 1]);
    advanceInfluence(state, blue, "guild", 2);
    expect(blue.influence.guild).toBe(6);
    expect(blue.solari).toBe(5);
    expect(blue.garrison).toBe(5);
  });

  it("settles all contracts matching one action once and retains unrelated contracts", () => {
    const state = readyTable();
    const player = current(state);
    player.contracts = ["511", "512", "513"];
    completeContracts(state, player, "arrakeen");
    completeContracts(state, player, "arrakeen");
    expect(player.contracts).toEqual(["513"]);
    expect([player.completedContracts, player.garrison, player.water]).toEqual([2, 4, 2]);
    expect(state.tasks).toEqual([{ type: "spy", count: 1 }]);
  });

  it("settles an immediate contract, refills the public row and leaves the host input unchanged", () => {
    const state = readyTable();
    state.contracts = ["501", "511"];
    state.contractDeck = ["512"];
    state.tasks = [{ type: "contract", count: 1 }];
    const next = chooseCard(state, "501");
    expect(next.contracts).toEqual(["512", "511"]);
    expect(current(next)).toMatchObject({ solari: 2, completedContracts: 1, contracts: [] });
    expect(current(state)).toMatchObject({ solari: 0, completedContracts: 0, contracts: [] });
    expect(state.contracts).toEqual(["501", "511"]);
  });

  it("requires and privately trashes an intrigue before resolving the exchange contract", () => {
    const state = readyTable();
    const red = current(state);
    state.tasks = [{ type: "contract", count: 1 }];
    state.contracts = ["520"];
    state.intrigueDeck = ["110"];
    red.hand = [];
    expect(legalChoices(state).some(choice => choice.type === "contract")).toBe(false);
    red.intrigues = ["109", "111"];
    const choices = legalChoices(state);
    const index = choices.findIndex(choice => choice.card === "520" && choice.target === "109");
    expect(index).toBeGreaterThanOrEqual(0);
    const result = applyDuneAction(state, duneAction(state.step, red.id, choices, index));
    expect(current(result.state)).toMatchObject({ completedContracts: 1, intrigues: ["111", "110"] });
    expect(current(result.state).hand).toHaveLength(1);
    expect(JSON.stringify(result.events)).not.toMatch(/109|灵活战术|Adaptive Tactics/);
  });

  it("shares the two garrison slots between a battle icon and a combat space", () => {
    const state = readyTable();
    const red = current(state);
    red.garrison = 5;
    red.influence.emperor = 2;
    red.hand = ["97", "15"];
    red.spice = 5;
    state.technologyStacks = [];
    const choices = legalChoices(state);
    const index = choices.findIndex(choice => choice.location === "heighliner");
    expect(index).toBeGreaterThanOrEqual(0);
    const next = applyDuneAction(state, duneAction(state.step, red.id, choices, index)).state;
    expect(current(next).garrison).toBe(5);
    act(next, { type: "resolve", card: "97" });
    act(next, { type: "resolve" });
    expect(next.tasks.filter(task => task.type === "deploy")).toMatchObject([{ count: 7 }]);
    const extra = chooseCard(next, "15");
    expect(extra.tasks.filter(task => task.type === "deploy")).toMatchObject([{ count: 8 }]);
  });

  it("resolves a pending task before ordinary actions and skips capped or occupied choices", () => {
    const state = readyTable();
    const player = current(state);
    player.influence.guild = 6;
    state.players[1].spies = ["A"];
    applyEffect(state, player, { influence: 1, spy: 1 });
    expect(legalChoices(state).filter(choice => choice.type === "influence").map(choice => choice.target).sort()).toEqual(["emperor", "fremen", "sisterhood"]);
    state.tasks.shift();
    const choices = legalChoices(state);
    expect(choices.some(choice => choice.type === "skip")).toBe(true);
    expect(choices.map(choice => choice.target)).not.toContain("A");
    player.spies = ["B", "C", "D"];
    expect(legalChoices(state).filter(choice => choice.type === "spy").every(option => player.spies.includes(option.variant!))).toBe(true);
  });

  it("lets an adjacent spy bypass an opposing agent but not a missing access icon or payment", () => {
    const state = readyTable();
    const player = current(state);
    state.occupants.researchStation = ["blue"];
    player.hand = ["reconnaissance", "dagger"];
    const moves = () => legalChoices(state).filter(choice => choice.location === "researchStation");
    player.water = 2;
    expect(moves()).toHaveLength(0);
    player.spies = ["F"];
    expect(moves()).toMatchObject([{ card: "reconnaissance", target: "F" }]);
    player.water = 1;
    expect(moves()).toHaveLength(0);
  });

  it("discounts only the top technology of each stack and never pays the buyer", () => {
    const state = readyTable();
    const player = current(state);
    state.technologyStacks = [["164", "179"], ["176"], []];
    state.tasks.push({ type: "technology", count: 1 });
    player.spice = 1;
    const available = () => legalChoices(state).filter(choice => choice.type === "technology");
    expect(available()).toEqual([]);
    player.council = true;
    expect(available()).toMatchObject([{ card: "176", value: 1 }]);
    state.technologyStacks[0].shift();
    player.spice = 0;
    expect(available()).toMatchObject([{ card: "179", value: 0 }]);
  });

  it("charges the quoted technology price and requires a reveal choice", () => {
    const state = readyTable();
    const player = current(state);
    state.technologyStacks = [["165", "179"], [], []];
    state.tasks = [{ type: "technology", count: 1 }];
    player.council = true;
    player.spice = 3;
    const bought = chooseCard(state, "165");
    expect(current(bought)).toMatchObject({ spice: 2, garrison: 4, technologies: ["165"] });
    expect(bought.technologyStacks[0]).toEqual(["179"]);
    expect(bought.shieldWall).toBe(false);
    current(bought).influence.guild = 1;
    reveal(bought, current(bought));
    const choices = legalChoices(bought);
    const index = choices.findIndex(option => option.effect?.guild === -1);
    const activated = applyDuneAction(bought, duneAction(bought.step, "red", choices, index)).state;
    expect(current(activated)).toMatchObject({ spice: 2, swords: 3, influence: { guild: 0 } });
  });
});

describe("Dune conflict and final scoring", () => {
  it("requires hooks, a breached shield at protected sites, and enough water to summon", () => {
    const state = readyTable();
    const player = current(state);
    player.hand = ["duneTheDesertPlanet"];
    state.conflict.location = "arrakeen";
    const spaces = () => legalChoices(state).filter(choice => choice.variant === "worms").map(choice => choice.location);
    player.water = 3;
    expect(spaces()).toEqual([]);
    player.hooks = true;
    expect(spaces()).toEqual([]);
    state.shieldWall = false;
    expect(spaces().sort()).toEqual(["deepDesert", "haggaBasin"]);
    player.water = 1;
    expect(spaces()).toEqual(["haggaBasin"]);
    player.water = 0;
    expect(spaces()).toEqual([]);
  });

  it("permits summons beyond the four physical worms", () => {
    const state = readyTable();
    const [red, blue, green] = state.players;
    state.shieldWall = false;
    red.hooks = true;
    red.water = 3;
    red.hand = ["duneTheDesertPlanet"];
    red.intrigues = ["137"];
    blue.sandworms = 2;
    green.sandworms = 1;
    const summons = () => legalChoices(state).filter(choice => choice.variant === "worms" || choice.card === "137");
    expect(summons().map(choice => choice.type)).toContain("playIntrigue");
    expect(summons().map(choice => choice.location)).toContain("haggaBasin");
    expect(summons().map(choice => choice.location)).toContain("deepDesert");
    green.sandworms++;
    expect(summons().map(choice => choice.location)).toContain("deepDesert");
    expect(legalChoices(state).some(choice => choice.location === "haggaBasin" && choice.variant === "normal")).toBe(true);
  });

  it("doubles rewards just once even with two worms, and pairs one symbol after victory", () => {
    const state = readyTable();
    const [red, blue, green] = state.players;
    state.shieldWall = false;
    red.sandworms = 2;
    red.symbols = ["◆"];
    red.deployedCommanders = 1;
    blue.deployed = 3;
    green.swords = 20;
    expect([strength(red), strength(blue), strength(green)]).toEqual([8, 6, 0]);
    resolveFinalBattle(state);
    expect([red.points, red.spice, blue.solari, green.water]).toEqual([5, 4, 2, 1]);
    expect(state.control.arrakeen).toBe(red.id);
    expect(red.symbols).toEqual([]);
    expect([red.sandworms, red.deployedCommanders, red.reserveCommanders]).toEqual([0, 0, 1]);
  });

  it("saves the wildcard until final scoring so it cannot trigger game end", () => {
    const state = readyTable();
    state.phase = "combat";
    const red = current(state);
    red.points = 9;
    red.symbols = ["▲"];
    red.deployed = 1;
    state.conflict = { ...state.conflict, symbol: "★", rewards: [{ spice: 1 }, {}, {}] };
    advanceTurn(state, red);
    expect(state.round).toBe(2);
    expect(red.points).toBe(9);
    expect(red.symbols).toEqual(["▲", "★"]);
    red.deployed = 1;
    resolveFinalBattle(state);
    expect(red.points).toBe(12);
    expect(red.symbols).toHaveLength(1);
  });

  it("reports combat strength and prizes before clearing the battlefield", () => {
    const state = readyTable();
    state.phase = "combat";
    current(state).sandworms = 1;
    state.conflict = { ...state.conflict, symbol: "◆", rewards: [{ spice: 2 }, {}, {}] };
    const { events } = applyDuneAction(state, duneAction(state.step, "red", legalChoices(state), 0));
    expect(events.map(event => event.payload.label.en)).toContain("Strength 3 · spice +2 ×2 · ◆");
  });

  it("drops tied leaders to second without awarding a control flag or combat symbols", () => {
    const state = readyTable();
    const [red, blue, green] = state.players;
    red.deployed = blue.deployed = 2;
    green.deployed = 1;
    resolveFinalBattle(state);
    expect([red.solari, blue.solari, green.water]).toEqual([2, 2, 1]);
    expect(state.control).toEqual({});
    expect(state.players.every(player => !player.symbols.length && !player.points)).toBe(true);
  });

  it("awards third tier to both players tied for second in a three-seat match", () => {
    const state = readyTable();
    const [red, blue, green] = state.players;
    red.deployed = 2;
    blue.deployed = green.deployed = 1;
    resolveFinalBattle(state);
    expect([red.points, blue.water, green.water]).toEqual([2, 2, 2]);
  });

  it.each(["points", "spice", "solari", "water", "garrison", "lastReveal"] as const)(
    "breaks a final tie by %s before lower-priority fields",
    field => {
      const state = readyTable();
      state.phase = "endgame";
      const order = ["points", "spice", "solari", "water", "garrison", "lastReveal"] as const;
      const [red, blue, green] = state.players;
      for (const key of order.slice(order.indexOf(field) + 1)) red[key] = 9;
      blue[field] += 1;
      green[field] += 2;
      for (const player of state.players) advanceTurn(state, player);
      expect(state.ranking).toEqual(["green", "blue", "red"]);
      expect(state.currentPlayerId).toBeNull();
    },
  );
});

describe("Dune deck and reveal", () => {
  it("reshuffles only discards using the game seed and stops when the supply is empty", () => {
    function draw() {
      const state = readyTable();
      const player = current(state);
      player.hand = ["signetRing"];
      player.deck = ["dagger"];
      player.played = ["diplomacy"];
      player.discard = ["11", "12", "14"];
      drawCards(state, player, 10);
      expect(player.hand.slice(0, 2)).toEqual(["signetRing", "dagger"]);
      expect(player.hand.slice(2).sort()).toEqual(["11", "12", "14"]);
      expect(player.discard).toEqual([]);
      expect(player.deck).toEqual([]);
      expect(player.played).toEqual(["diplomacy"]);
      expect(state.shuffleCount).toBe(1);
      return player.hand;
    }
    expect(draw()).toEqual(draw());
  });

  it.each([["89", "49"], ["49", "89"]])("counts conditional persuasion before Command with %s then %s", (first, second) => {
    const state = readyTable();
    const player = current(state);
    player.council = true;
    player.swordmaster = true;
    player.hand = [first, second];
    reveal(state, player);
    expect(player.persuasion).toBe(6);
    expect(player.solari).toBe(3);
    expect(player.played).toEqual(["49"]);
  });

  it("includes technology and commander bonuses when checking the six persuasion threshold", () => {
    const state = readyTable();
    const player = current(state);
    player.deployedCommanders = 1;
    player.hand = ["convincingArgument", "convincingArgument"];
    player.technologies = ["179", "175"];
    player.skills = ["commanderCharismatic"];
    reveal(state, player);
    expect([player.persuasion, player.swords]).toEqual([6, 2]);
  });

  it("resolves revealed swords before the leader's strength bonus and then checks Command", () => {
    const state = readyTable();
    const player = current(state);
    player.leader = "199";
    player.deployed = 2;
    player.hand = ["89", "convincingArgument", "convincingArgument", "dagger", "dagger"];
    reveal(state, player);
    expect([strength(player), player.persuasion, player.solari]).toEqual([6, 6, 3]);
    expect(player.played).not.toContain("89");
  });
});
