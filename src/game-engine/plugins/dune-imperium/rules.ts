import type { Event, ValidationError, VictoryResult } from "@/game-engine/core";
import { text, type Text } from "./catalog";
import { legalChoices } from "./choices";
import { advanceTurn, conflictStandings } from "./combat";
import { current } from "./effects";
import { describeEffect } from "./library";
import type { Choice, DuneAction, DuneState } from "./state";
import { finishDraftStep, playChoice } from "./turns";

function matchChoice(state: DuneState, action: DuneAction) {
  if (state.phase === "finished" || action.playerId !== state.currentPlayerId ||
      action.payload?.step !== state.step || !Number.isSafeInteger(action.payload.index)) return;
  const choice = legalChoices(state)[action.payload.index];
  return choice?.type === action.type ? choice : undefined;
}

export function validateDuneAction(state: DuneState, action: DuneAction): true | ValidationError {
  return matchChoice(state, action) ? true : { error: "Illegal or outdated choice", code: "invalid_choice" };
}

export function duneAction(step: number, playerId: string, choices: Choice[], index: number): DuneAction {
  return { type: choices[index].type, playerId, payload: { step, index } };
}

export interface PublicLog { playerId?: string; label: Text }

export function applyDuneAction(state: DuneState, action: DuneAction) {
  const choice = matchChoice(state, action);
  if (!choice) throw new Error("Illegal or outdated choice");
  const next = structuredClone(state);
  const player = current(next);
  next.step++;
  playChoice(next, player, choice);
  finishDraftStep(next, player);
  // Avoid making a player confirm a void option, e.g. a closed or unaffordable tech market.
  while (next.tasks.length) {
    const choices = legalChoices(next);
    if (choices.length !== 1 || choices[0].type !== "skip") break;
    next.tasks.shift();
    finishDraftStep(next, player);
  }
  if (next.phase === "actions" && next.turn === "agent" && !next.tasks.length &&
    legalChoices(next).every(move => move.type === "pass")) advanceTurn(next, player);
  const events: Event<"dune/public", PublicLog>[] = [];
  const log = (label: Text, playerId?: string) => events.push({
    type: "dune/public", payload: { label, ...(playerId ? { playerId } : {}) }, actionSeq: next.step,
  });
  const publicLabel = choice.type === "contract" && choice.target
    ? text("完成了换取阴谋的契约", "Completed the intrigue exchange contract")
    : choice.type === "trash" && choice.target === "hand"
      ? text("销毁了1张手牌", "Trashed a card from hand") : choice.label;
  log(publicLabel, player.id);
  if (state.round !== next.round || (state.phase !== "endgame" && next.phase === "endgame")) {
    for (const { player: seat, power, rank, reward } of conflictStandings(state)) {
      const multiplier = seat.sandworms ? " ×2" : "";
      const icon = rank === 0 ? " · " + state.conflict.symbol : "";
      log(text(
        `战力 ${power} · ${reward ? describeEffect(reward, "zh") + multiplier + icon : "无奖励"}`,
        `Strength ${power} · ${reward ? describeEffect(reward, "en") + multiplier + icon : "No prize"}`,
      ), seat.id);
    }
    for (const seat of next.players) {
      log(text("轮末 " + seat.points + " 分", "Round total " + seat.points + " VP"), seat.id);
    }
    if (next.phase !== "endgame") log(text("第 " + next.round + " 轮", "Round " + next.round));
  }
  if (next.phase === "finished") log(text("赢得对局", "Won the match"), next.ranking[0]);
  return { state: next, events };
}

export function checkDuneVictory(state: DuneState): VictoryResult | null {
  return state.phase === "finished" ? { kind: "ranking", ranking: state.ranking, winners: [state.ranking[0]] } : null;
}
