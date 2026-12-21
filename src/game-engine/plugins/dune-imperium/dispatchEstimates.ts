import { board, optionsAt } from "./board";
import { factions } from "./catalog";
import { reveal } from "./combat";
import { isFixedEffect, strength } from "./effects";
import { cardById } from "./library";
import { playChoice } from "./turns";
import type { Choice, DuneState, DispatchEstimate, Player } from "./state";

// All branches start at the same public information boundary. Never advance
// turns, consult a shuffled deck or make an optional decision for the player.
export function dispatchEstimates(state: DuneState, self: Player | undefined, legal: Choice[]) {
  if (!self?.leader || self.id !== state.currentPlayerId || state.phase !== "actions" ||
      !legal.some(c => c.type === "sendAgent" || c.type === "resolve")) return;
  const seat = state.players.indexOf(self);
  const base: DuneState = {
    ...state, undoSnapshot: undefined, imperiumDeck: [], intrigueDeck: [], intrigueDiscard: [],
    twistedIntrigueDeck: [], twistedIntrigueDiscard: [], contractDeck: [], skillDeck: [], conflicts: [], seed: "preview",
    technologyStacks: state.technologyStacks.map(stack=>stack.slice(0,1)),
    players: state.players.map(p => ({
      ...p, deck: [], discard: [], hand: p === self ? p.hand : [], heldMarket: p === self ? p.heldMarket : [],
      intrigues: p === self ? p.intrigues : [], personalContracts: p === self ? p.personalContracts : [],
    })),
  };
  const dispatchPersuasion: Record<number,number> = {};
  const estimates: Record<number,DispatchEstimate> = {};
  legal.forEach((choice,index)=>{
    if (choice.type !== "sendAgent" && choice.type !== "resolve") return;
    const copy = structuredClone(base);
    const player = copy.players[seat];
    const send = choice.type === "sendAgent";
    const effect = send ? optionsAt(copy,player,board[choice.location!]).find(([id])=>id===choice.variant)?.[1]
      : copy.tasks[choice.taskIndex ?? 0]?.effect;
    const cost: DispatchEstimate["cost"] = {};
    if (send) for (const key of ["water","spice","solari"] as const) {
      if ((effect?.[key] ?? 0)<0) cost[key] = effect![key];
    }
    playChoice(copy,player,choice,true);
    // Include only mandatory independent space, influence and fixed card
    // effects. Once a real task is chosen, project just that task.
    if (send) {
      const automatic = copy.tasks.filter(task=>task.type==="resolve" &&
        (task.location || (task.effect && isFixedEffect(task.effect)) || (!task.variant && !task.source)));
      for (const task of automatic) {
        const taskIndex = copy.tasks.indexOf(task);
        if (taskIndex>=0) playChoice(copy,player,{type:"resolve",taskIndex,label:task.label!},true);
      }
    }
    const gain: DispatchEstimate["gain"] = {};
    for (const key of ["spice","solari","water","garrison","points","swords","sandworms","commanders"] as const) {
      const amount = player[key] - self[key] - (key==="spice" || key==="water" || key==="solari" ? cost[key] ?? 0 : 0);
      if (amount) gain[key]=amount;
    }
    for (const key of factions) {
      const amount = player.influence[key] - self.influence[key];
      if (amount) gain[key]=amount;
    }
    for (const key of ["hooks","council"] as const) {
      if (player[key] && !self[key]) gain[key]=1;
    }
    const pending = !!(copy.tasks.length || effect?.draw || effect?.intrigue || choice.intelligence ||
      (choice.target && !state.occupants[choice.location!]?.length) ||
      (send && cardById(choice.card!).agent?.draw));
    // Project a reveal of only the remaining known hand. Unresolved tasks
    // stay marked as conditional, never feed their rewards into the totals.
    if (!player.revealed) reveal(copy,player,true);
    if (send) dispatchPersuasion[index]=player.persuasion;
    estimates[index]={cost,gain,persuasion:player.persuasion,strength:strength(player),pending:pending || !!copy.tasks.length};
  });
  return {dispatchPersuasion: Object.keys(dispatchPersuasion).length ? dispatchPersuasion : undefined, estimates};
}
