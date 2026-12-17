import { reveal } from "./combat";
import { playChoice } from "./turns";
import type { Choice, DuneState, Player } from "./state";

/** One private estimate per legal action index. Never run the host's turn
 * advancement or satisfy an optional choice in a preview. */
export function dispatchEstimates(state: DuneState, self: Player | undefined, legal: Choice[]) {
  if (!self || !legal.some(move => move.type === "sendAgent")) return;
  const seat = state.players.indexOf(self);
  // Exclude hidden draws, reshuffles, and rival private cards before simulation.
  const base: DuneState = {
    ...state, undoSnapshot: undefined, imperiumDeck: [], intrigueDeck: [], intrigueDiscard: [],
    contractDeck: [], skillDeck: [], conflicts: [], seed: "preview",
    players: state.players.map(p => ({
      ...p, deck: [], discard: [], hand: p === self ? p.hand : [],
      intrigues: p === self ? p.intrigues : [], personalContracts: p === self ? p.personalContracts : [],
    })),
  };
  const estimates: Record<number, number> = {};
  legal.forEach((choice, index) => {
    if (choice.type !== "sendAgent") return;
    const copy = structuredClone(base);
    const player = copy.players[seat];
    playChoice(copy, player, choice);
    copy.tasks = [];
    reveal(copy, player);
    estimates[index] = player.persuasion;
  });
  return estimates;
}
