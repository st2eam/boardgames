import { createRng } from "@/game-engine/core";
import { canPay, canSummon, makerSpaces } from "./board";
import { factions, type Condition, type Effect, type Faction } from "./catalog";
import { cardById } from "./library";
import type { DuneState, Player, Task } from "./state";

export const units = (player: Player) => player.deployed + player.deployedCommanders + player.sandworms;
export const strength = (player: Player) =>
  units(player) ? (player.deployed + player.deployedCommanders) * 2 + player.sandworms * 3 + player.swords : 0;
export const current = (state: DuneState) => state.players.find(player => player.id === state.currentPlayerId)!;
export const randomSource = (state: DuneState) => createRng(state.seed + "/draw/" + state.shuffleCount++);

export function removeOne(items: string[], id: string) {
  const index = items.indexOf(id);
  if (index >= 0) items.splice(index, 1);
  return index >= 0;
}

export function drawCards(state: DuneState, player: Player, count: number) {
  for (let i = 0; i < count; i++) {
    if (!player.deck.length && player.discard.length) {
      player.deck = randomSource(state).shuffle(player.discard);
      player.discard = [];
    }
    if (!player.deck.length) break;
    player.hand.push(player.deck.pop()!);
  }
}

function intrigue(state: DuneState, player: Player) {
  if (!state.intrigueDeck.length && state.intrigueDiscard.length) {
    state.intrigueDeck = randomSource(state).shuffle(state.intrigueDiscard);
    state.intrigueDiscard = [];
  }
  if (state.intrigueDeck.length) player.intrigues.push(state.intrigueDeck.pop()!);
}

export function advanceInfluence(state: DuneState, player: Player, faction: Faction, count = 1) {
  const old = player.influence[faction];
  const level = Math.min(6, old + count);
  player.influence[faction] = level;
  if (old < 2 && level >= 2) player.points++;
  if (level < 4) return;
  if (old < 4) {
    if (faction === "emperor") recruit(player, 2);
    if (faction === "guild") player.solari += 3;
    if (faction === "sisterhood") intrigue(state, player);
    if (faction === "fremen") player.water++;
  }
  const holder = state.players.find(other => other.id === state.alliances[faction]);
  if (!holder || holder.influence[faction] < level) {
    if (holder) holder.points--;
    state.alliances[faction] = player.id;
    player.points++;
    completeContracts(state, player, "alliance");
  }
}

export function recruit(player: Player, amount: number) {
  player.garrison += Math.min(amount, Math.max(0, 12 - player.garrison - player.deployed));
}

function matches(state: DuneState, player: Player, condition?: Condition): boolean {
  if (!condition) return true;
  switch (condition) {
    case "alliance": return Object.values(state.alliances).includes(player.id);
    case "unit": return units(player) > 0;
    case "maker": return makerSpaces.includes(state.lastLocation ?? "");
    case "spy": return player.recalledSpy;
    case "council": return player.council;
    case "command": return player.persuasion >= 6;
    case "contract": return player.completedContracts > 0;
    case "twoContracts": return player.completedContracts >= 2;
    case "fourContracts": return player.completedContracts >= 4;
    case "sandworm": return player.sandworms > 0;
    case "commander": return player.deployedCommanders > 0;
    case "technology": return player.technologies.length > 0;
    case "threeTechnology": return player.technologies.length >= 3;
    case "threeWater": return player.water >= 3;
    case "twoSpies": return player.spies.length >= 2;
    case "threeUnits": return units(player) >= 3;
    case "sixStrength": return strength(player) >= 6;
    case "spiceMustFlowPair":
      return [...player.hand, ...player.played, ...player.discard, ...player.deck].filter(id => id === "538").length >= 2;
    default: return player.influence[condition] >= 2;
  }
}

export function applicable(state: DuneState, player: Player, effect?: Effect): effect is Effect {
  return !!effect && matches(state, player, effect.condition) && canPay(player, effect) &&
    (!effect.sandworm || canSummon(state, effect.sandworm));
}

export function queue(state: DuneState, type: Task["type"], count: number, location?: string) {
  if (count > 0) state.tasks.push({ type, count, ...(location ? { location } : {}) });
}

/** Battle icons and a combat space share the same two existing garrison slots. */
export function combineDeployment(state: DuneState, reinforcements: number, location?: string) {
  const granted = state.tasks.some(task => task.type === "deploy");
  if (!granted && !location) return;
  state.tasks = state.tasks.filter(task => task.type !== "deploy");
  queue(state, "deploy", 2 + reinforcements, location);
}

export function completeContracts(state: DuneState, player: Player, trigger: string) {
  for (const id of [...player.contracts]) {
    if (cardById(id).location !== trigger) continue;
    removeOne(player.contracts, id);
    player.completedContracts++;
    applyEffect(state, player, cardById(id).acquire);
  }
}

export function applyEffect(state: DuneState, player: Player, effect?: Effect, source?: string) {
  if (!applicable(state, player, effect)) return;
  for (const key of ["spice", "water", "solari", "swords", "persuasion", "points"] as const) {
    player[key] += effect[key] ?? 0;
  }
  if (effect.troops) recruit(player, effect.troops);
  if (effect.sandworm) player.sandworms += effect.sandworm;
  if (effect.draw) drawCards(state, player, effect.draw);
  for (let i = 0; i < (effect.intrigue ?? 0); i++) intrigue(state, player);
  for (const key of factions) if (effect[key]) advanceInfluence(state, player, key, effect[key]);
  if (effect.contract) {
    if (state.contracts.length) queue(state, "contract", effect.contract);
    else player.solari += 2 * effect.contract;
  }
  for (const type of ["influence", "spy", "trash", "recall", "deploy"] as const) {
    if (effect[type]) queue(state, type, effect[type]);
  }
  if (effect.trashSelf && source) removeOne(player.played, source);
  if (effect.signet && player.leader) applyEffect(state, player, cardById(player.leader).agent);
  if (effect.bonus) applyEffect(state, player, effect.bonus, source);
}
