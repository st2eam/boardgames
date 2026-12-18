import type { PlayerId } from "@/game-engine/core";
import { CATEGORY_NAME } from "./handEval";
import { legalActions } from "./rules";
import type { HoldemState } from "./state";
import { cardCode } from "./cards";

function publicCard(c: { id: string; rank: number; suit: string }) {
  return {
    id: c.id,
    rank: c.rank,
    suit: c.suit,
    code: cardCode(c as never),
  };
}

export function projectHoldemView(
  state: HoldemState,
  viewerId: PlayerId | null,
) {
  const you = viewerId
    ? state.players.find((p) => p.id === viewerId)
    : null;
  const finished = state.phase === "finished";
  const committed = state.players.reduce((s, p) => s + p.handBet, 0);
  const potTotal =
    finished && state.lastAward
      ? state.lastAward.potTotal
      : finished && state.pots.length
        ? state.pots.reduce((s, p) => s + p.amount, 0)
        : committed;

  return {
    phase: state.phase,
    street: state.street,
    smallBlind: state.smallBlind,
    bigBlind: state.bigBlind,
    startingStack: state.startingStack,
    buttonIndex: state.buttonIndex,
    currentPlayerId: finished ? null : state.players[state.toActIndex]?.id ?? null,
    currentBet: state.currentBet,
    minRaiseTo: state.minRaiseTo,
    potTotal,
    pots: state.pots,
    board: state.board.map(publicCard),
    winners: state.winners,
    handNumber: state.handNumber ?? 1,
    lastAction: state.lastAction ?? null,
    lastAward: state.lastAward ?? null,
    legal: viewerId ? legalActions(state, viewerId) : [],
    you: you
      ? {
          id: you.id,
          hole: you.hole.map(publicCard),
          stack: you.stack,
          streetBet: you.streetBet,
          handBet: you.handBet,
          folded: you.folded,
          allIn: you.allIn,
          toCall: finished || you.folded
            ? 0
            : Math.min(you.stack, Math.max(0, state.currentBet - you.streetBet)),
        }
      : null,
    seats: state.players.map((p, index) => {
      const reveal =
        finished &&
        !p.folded &&
        (state.showdown?.some((s) => s.playerId === p.id) ?? false);
      const sd = state.showdown?.find((s) => s.playerId === p.id);
      const n = state.players.length;
      // Prefer persisted indices; fall back to standard seats from the button.
      const sbIdx =
        typeof state.smallBlindIndex === "number"
          ? state.smallBlindIndex
          : n === 2
            ? state.buttonIndex
            : (state.buttonIndex + 1) % n;
      const bbIdx =
        typeof state.bigBlindIndex === "number"
          ? state.bigBlindIndex
          : n === 2
            ? (state.buttonIndex + 1) % n
            : (state.buttonIndex + 2) % n;
      return {
        id: p.id,
        name: p.name,
        index,
        isButton: index === state.buttonIndex,
        isSmallBlind: index === sbIdx,
        isBigBlind: index === bbIdx,
        stack: p.stack,
        streetBet: p.streetBet,
        handBet: p.handBet,
        folded: p.folded,
        allIn: p.allIn,
        holeCount: p.hole.length,
        hole:
          p.id === viewerId || reveal
            ? p.hole.map(publicCard)
            // Deck IDs encode rank and suit. Only expose stable slot keys.
            : p.hole.map((_, slot) => ({ id: `hidden:${index}:${slot}` })),
        handCategory:
          sd != null
            ? CATEGORY_NAME[sd.score[0] as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8]
            : null,
        wonAmount: state.lastAward?.amounts[p.id] ?? 0,
      };
    }),
  };
}
