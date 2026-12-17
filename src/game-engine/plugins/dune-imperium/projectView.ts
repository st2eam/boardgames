import { legalChoices, promptFor } from "./choices";
import { strength } from "./effects";
import type { DuneState, DuneView, Player, PublicPlayer } from "./state";

function publicSeat(player: Player): PublicPlayer {
  const {
    id, name, leader, spice, water, solari, points, influence, agents, swordmaster, council,
    hooks, spies, garrison, deployed, sandworms, swords, persuasion, revealed, commanders,
    deployedCommanders, reserveCommanders, skills, technologies, contracts, completedContracts,
    played, symbols, discard, revealedCards, victories, objective, removedSpies, memories, training, battleAgent, spentPersuasion,
  } = player;
  return {
    id, name, leader, spice, water, solari, points, influence, agents, swordmaster, council,
    hooks, spies, garrison, deployed, sandworms, swords, persuasion, revealed, commanders,
    deployedCommanders, reserveCommanders, skills, technologies, contracts, completedContracts,
    played, symbols, discard, revealedCards, victories, objective, removedSpies, memories, training, battleAgent, spentPersuasion, strength: strength(player), handCount: player.hand.length,
    navigationPlayed: player.navigationPlayed, lastReveal: player.lastReveal,
    deckCount: player.deck.length, intrigueCount: player.intrigues.length,
  };
}

export function projectDuneView(state: DuneState, viewer: string | null): DuneView {
  const self = state.players.find(player => player.id === viewer);
  const {
    phase, round, step, currentPlayerId, enabledExpansions, market, reserve, contracts, skills,
    conflict, shieldWall, occupants, control, spiceBonus, commanders, alliances, ranking,
  } = state;
  return {
    phase, round, step, currentPlayerId, enabledExpansions, market, reserve, contracts, skills,
    conflict: phase === "leaders" ? { name: { zh: "尚未揭开", en: "Hidden" }, level: 1, symbol: "", rewards: [] } : conflict,
    shieldWall, occupants, control, spiceBonus, commanders, alliances, ranking,
    previousRound: state.previousRound, scoreHistory: state.scoreHistory,
    personalContractAvailable: !!self?.personalContracts.length,
    canUndo: !!state.undoSnapshot && !!self && viewer === currentPlayerId,
    pendingChoice: self && viewer === currentPlayerId ? state.tasks[0]?.type : undefined,
    navigation: self?.navigation,
    heldMarket: self?.heldMarket,
    topCard: self && (self.technologies.includes("167") ||
      (self.id === state.currentPlayerId && state.tasks[0]?.source === "inspectTop")) ? self.deck.at(-1) : undefined,
    reservedTechnology: self?.reservedTechnology,
    technologySlots: state.technologyStacks.map(stack => stack[0] ?? null),
    firstPlayerId: phase === "leaders" ? "" : state.players[state.first].id, players: state.players.map(publicSeat),
    hand: self?.hand ?? [], intrigues: self?.intrigues ?? [],
    technologies: state.technologyStacks.flatMap(stack => stack.slice(0, 1)),
    prompt: promptFor(state), legal: self && self.id === currentPlayerId ? legalChoices(state) : [],
  };
}
