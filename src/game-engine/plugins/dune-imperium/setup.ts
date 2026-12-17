import { createRng } from "@/game-engine/core";
import type { Card, Expansion } from "./catalog";
import { imperiumCards, intrigueCards, reserveCards, startingDeck } from "./cards";
import { leaders } from "./leaders";
import { commanderSkills, contracts, technologies } from "./expansions";
import { conflictDeck } from "./conflicts";
import type { DuneConfig, DuneState, Player } from "./state";

const modules: Expansion[] = ["choam", "bloodlines", "technology"];

function newPlayer(id: string, name: string, deck: string[], points: number): Player {
  return {
    id, name, leader: null, water: 1, solari: 0, spice: 0, points, agents: 2,
    influence: { emperor: 0, guild: 0, fremen: 0, sisterhood: 0 },
    council: false, swordmaster: false, hooks: false, spies: [], garrison: 3,
    deployed: 0, sandworms: 0, swords: 0, persuasion: 0, revealed: false,
    commanders: 0, deployedCommanders: 0, reserveCommanders: 0, skills: [],
    contracts: [], technologies: [], completedContracts: 0, symbols: [], victories: [], revealedCards: [], memories: 0, removedSpies: 0, heldMarket: [], training: 0, battleAgent: 0,
    spentPersuasion: 0, recruited: 0, newCommanders: 0, personalContracts: [], spiceGained: 0, callToArms: false, noDeployment: false, completedThisTurn: 0, deployedThisTurn: 0, protectedTroops: 0,
    played: [], discard: [], deck, hand: [], intrigues: [], exhausted: [],
    recalledSpy: false, recruitedCommander: false, lastReveal: 0,
  };
}

export function createDuneState(config: DuneConfig): DuneState {
  const { playerIds, playerNames, seed } = config;
  if (![3, 4].includes(playerIds.length) || new Set(playerIds).size !== playerIds.length)
    throw new Error("Uprising requires three or four distinct seats");
  const enabledExpansions = modules.filter(id => config.enabledExpansions?.includes(id));
  const bloodlines = enabledExpansions.includes("bloodlines");
  if (enabledExpansions.includes("technology") && !bloodlines) throw new Error("Technology requires Bloodlines");
  const random = createRng(seed);
  const deck = (cards: Card[]) => random.shuffle(cards.filter(card =>
    card.requires?.every(id => enabledExpansions.includes(id)) ?? true
  ).flatMap(card => Array<string>(card.copies ?? 1).fill(card.id)));
  const first = random.int(0, playerIds.length - 1);
  const players = playerIds.map(id => newPlayer(id, playerNames[id] ?? id, deck(startingDeck),
    playerIds.length === 4 ? 1 : 0));
  const imperiumDeck = deck(imperiumCards);
  const reserveDeck = deck(reserveCards);
  const contractDeck = deck(contracts);
  const skillDeck = deck(commanderSkills);
  const technologyDeck = deck(technologies);
  const conflicts = conflictDeck(random, bloodlines);
  const commanders = bloodlines ? ["sardaukar", "dutifulService", "deliverSupplies", "highCouncil", "gatherSupport"] : [];
  if (bloodlines && players.length === 4) commanders.push("assemblyHall");
  return {
    phase: "leaders", round: 1, step: 0, players, first, seed, enabledExpansions,
    currentPlayerId: players[(first + players.length - 1) % players.length].id,
    leaders: deck(leaders), shuffleCount: 0,
    market: imperiumDeck.splice(0, 5), imperiumDeck, reserve: [...new Set(reserveDeck)].sort(), reserveDeck,
    intrigueDeck: deck(intrigueCards), intrigueDiscard: [], twistedIntrigueDeck: [], twistedIntrigueDiscard: [],
    contracts: contractDeck.splice(0, 2), contractDeck,
    skills: skillDeck.splice(0, 4), skillDeck, commanders,
    technologyStacks: [0, 1, 2].map(index => technologyDeck.filter((_, position) => position % 3 === index)),
    conflict: conflicts.shift()!, conflicts, occupants: {}, shieldWall: true,
    spiceBonus: { imperialBasin: 0, haggaBasin: 0, deepDesert: 0 }, control: {}, alliances: {},
    bankCommander: bloodlines, tasks: [], turn: "choose", passes: 0, ranking: [],
  };
}
