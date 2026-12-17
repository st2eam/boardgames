import type { Choice, DuneState } from "./state";

function unchanged(before: string[], after: string[]) {
  return before.length === after.length && before.every((card, index) => card === after[index]);
}

// These prompts disclose hidden choices even if nothing has left a deck yet.
const reveals = new Set(["inspectTop", "sortThree", "bank", "twistedDevious", "reserveTech"]);

export function checkpoint(before: DuneState, after: DuneState, choice: Choice) {
  if (before.phase === "leaders" || before.phase === "finished" || before.phase !== after.phase ||
    before.currentPlayerId !== after.currentPlayerId || before.round !== after.round ||
    before.resumePlayer !== after.resumePlayer || before.resolvingRewards !== after.resolvingRewards ||
    before.shuffleCount !== after.shuffleCount || before.passes !== after.passes ||
    (before.turn !== after.turn && after.turn === "choose") ||
    ["pass", "skipTurn", "reveal", "playIntrigue", "chooseLeader", "navigate"].includes(choice.type)) return;
  if (after.tasks.some(task => reveals.has(task.source ?? "") || task.owner && task.owner !== before.currentPlayerId)) return;
  for (const key of ["imperiumDeck","intrigueDeck","twistedIntrigueDeck","contractDeck","skillDeck",
    "intrigueDiscard","twistedIntrigueDiscard","market","contracts","skills"] as const) {
    if (!unchanged(before[key], after[key])) return;
  }
  if (before.technologyStacks.some((stack, i) => !unchanged(stack, after.technologyStacks[i]))) return;
  for (const [index, player] of before.players.entries()) {
    const next = after.players[index];
    if (!unchanged(player.deck, next.deck) || !unchanged(player.intrigues, next.intrigues) ||
        !unchanged(player.heldMarket, next.heldMarket) || !unchanged(player.revealedCards, next.revealedCards) ||
        !unchanged(player.hand, next.hand) || !unchanged(player.played, next.played) ||
        player.reservedTechnology !== next.reservedTechnology) return;
  }
  // Never chain snapshots. The input and its collections remain immutable.
  const snapshot = { ...before };
  delete snapshot.undoSnapshot;
  return snapshot;
}
