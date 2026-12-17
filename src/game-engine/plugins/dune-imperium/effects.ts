import { createRng } from "@/game-engine/core";
import { board, canPay, canSummon, makerSpaces } from "./board";
import { factions, type Condition, type Effect, type Faction } from "./catalog";
import { cardById } from "./library";
import type { DuneState, Player, Task } from "./state";

export const units = (player: Player) => player.deployed + player.deployedCommanders + player.sandworms + Number(!!player.battleAgent);
export const strength = (player: Player) =>
  units(player) ? (player.deployed + player.deployedCommanders) * 2 + player.sandworms * 3 + player.swords + player.battleAgent : 0;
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
    const id = player.deck.pop()!;
    if (state.phase === "actions" && state.turn === "reveal" && player.id === state.currentPlayerId) {
      player.played.push(id);
      player.revealedCards.push(id);
      applyEffect(state, player, cardById(id).reveal, id);
    } else player.hand.push(id);
  }
}

function intrigue(state: DuneState, player: Player) {
  if (!state.intrigueDeck.length && state.intrigueDiscard.length) {
    state.intrigueDeck = randomSource(state).shuffle(state.intrigueDiscard);
    state.intrigueDiscard = [];
  }
  if (state.intrigueDeck.length) {
    player.intrigues.push(state.intrigueDeck.pop()!);
    suspensorSuits(state, player);
  }
}

export function suspensorSuits(state: DuneState, player: Player) {
  if (!player.technologies.includes("178") || state.phase !== "actions" || player.id !== state.currentPlayerId) return;
  if (player.garrison + player.deployed + player.memories >= 12) return;
  if (player.noDeployment) recruit(player, 1);
  else player.deployed++;
}

export function advanceInfluence(state: DuneState, player: Player, faction: Faction, count = 1) {
  const old = player.influence[faction];
  const level = Math.max(0, Math.min(6, old + count));
  player.influence[faction] = level;
  if (old < 2 && level >= 2) {
    player.points++;
    const next = player.navigation?.course.shift();
    if (next) {
      const slot = (player.navigationPlayed ??= []).push(next);
      state.tasks.push({ type: "navigate", count: 1, source: next, slot, faction });
    }
    if (player.leader === "196" && faction === "emperor") intrigue(state, player);
    if (player.leader === "198" && faction === "sisterhood") gainSpice(state, player, 2);
  }
  if (old >= 2 && level < 2) player.points--;
  if (level < old && state.alliances[faction] === player.id) {
    const best = Math.max(...state.players.map(seat => seat.influence[faction]));
    if (level >= 4 && level === best) return;
    delete state.alliances[faction];
    player.points--;
    if (best < 4) return;
    const candidates = state.players.filter(seat => seat.influence[faction] === best);
    if (candidates.length > 1) state.tasks.push({ type: "alliance", count: 1, owner: player.id, source: faction });
    else awardAlliance(state, candidates[0], faction);
    return;
  }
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
    awardAlliance(state, player, faction);
  }
}

export function awardAlliance(state: DuneState, player: Player, faction: Faction) {
  state.alliances[faction] = player.id;
  player.points++;
  completeContracts(state, player, "alliance");
}

export function gainSpice(state: DuneState, player: Player, amount: number) {
  player.spice += amount;
  if (amount <= 0 || state.phase !== "actions" || player.id !== (state.resumePlayer ?? state.currentPlayerId)) return;
  const old = player.spiceGained;
  player.spiceGained += amount;
  if (old < 3 && player.spiceGained >= 3) {
    if (player.leader === "186") drawCards(state, player, 1);
    completeContracts(state, player, "harvestThree");
  }
  if (old < 4 && player.spiceGained >= 4) completeContracts(state, player, "harvestFour");
}

/** Chani starts on the 1–4 player mark. Ignore excess movement on a reset. */
export function retreatTroops(state: DuneState, player: Player, amount: number) {
  player.deployed -= amount;
  player.garrison += amount;
  advanceTactics(state, player, amount);
}

export function advanceTactics(state: DuneState, player: Player, amount: number) {
  if (player.leader !== "190") return;
  const position = player.training + amount;
  if (player.training < 3 && position >= 3) gainSpice(state, player, 1);
  if (position >= 8) player.water++;
  player.training = position >= 8 ? 0 : position;
}

export function commanderCost(player: Player) {
  return 2 - Number(player.technologies.includes("174")) - Number(!!player.honorGuard);
}

export function recruit(player: Player, amount: number) {
  const added = Math.min(amount, Math.max(0, 12 - player.garrison - player.deployed - player.memories));
  player.garrison += added;
  player.recruited += added;
}

function matches(state: DuneState, player: Player, condition?: Condition): boolean {
  if (!condition) return true;
  switch (condition) {
    case "fourGarrison": return player.garrison + player.commanders >= 4;
    case "completedThisTurn": return player.completedThisTurn > 0;
    case "deployedThree": return player.deployedThisTurn >= 3;
    case "gainedSpice": return player.spiceGained > 0;
    case "guildThree": return player.influence.guild >= 3;
    case "sisterhoodThree": return player.influence.sisterhood >= 3;
    case "rivalAlliance": return factions.some(faction => player.influence[faction] >= 4 &&
      !!state.alliances[faction] && state.alliances[faction] !== player.id);
    case "emperorThree": return player.influence.emperor >= 3;
    case "enemyWorm": return state.players.some(other => other !== player && other.sandworms > 0);
    case "landsraadAgent": return Object.entries(state.occupants).some(([id, seats]) => board[id]?.access === "landsraad" && seats.includes(player.id));
    case "twoTechnology": return player.technologies.length >= 2;
    case "twoSpice": return player.spiceGained >= 2;
    case "swordmaster": return player.swordmaster;
    case "bond": return player.played.filter(id => cardById(id).factions?.includes("fremen")).length >= 2;
    case "alliance": return Object.values(state.alliances).includes(player.id);
    case "unit": return units(player) > 0;
    case "maker": return makerSpaces(state).includes(state.lastLocation ?? "");
    case "spy": return player.recalledSpy;
    case "council": return player.council;
    case "command": return player.spentPersuasion + player.persuasion >= 6;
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
    (!effect.sandworm || canSummon(state, player));
}

export function queue(state: DuneState, type: Task["type"], count: number, location?: string) {
  if (count > 0) state.tasks.push({ type, count, ...(location ? { location } : {}) });
}

/** Battle icons and a combat space share the same two existing garrison slots. */
export function combineDeployment(state: DuneState, reinforcements: number, location?: string) {
  const granted = state.tasks.some(task => task.type === "deploy");
  if (!granted && !location) return;
  const player = current(state);
  state.tasks = state.tasks.filter(task => task.type !== "deploy");
  if (!player.noDeployment) queue(state, "deploy", 2 + reinforcements + player.newCommanders, location);
}

export function completeContracts(state: DuneState, player: Player, trigger: string) {
  for (const id of [...player.contracts]) {
    if (cardById(id).location !== trigger) continue;
    removeOne(player.contracts, id);
    player.completedContracts++;
    player.completedThisTurn++;
    if (player.technologies.includes("163")) drawCards(state, player, 1);
    applyEffect(state, player, cardById(id).acquire);
  }
}

export function applyEffect(state: DuneState, player: Player, effect?: Effect, source?: string) {
  if (!applicable(state, player, effect)) return;
  if (effect.spice) gainSpice(state, player, effect.spice);
  for (const key of ["water", "solari", "swords", "persuasion", "points"] as const) {
    player[key] += effect[key] ?? 0;
  }
  if (effect.troops) recruit(player, effect.troops);
  if (effect.sandworm) {
    if (player.leader === "193") {
      for (let i = 0; i < effect.sandworm; i++) applyEffect(state, player, { trash: 1, spice: 1, intrigue: 1 });
    } else player.sandworms += effect.sandworm;
  }
  if (effect.ability === "wormDraw") drawCards(state, player, player.sandworms);
  else if (effect.ability === "contractIncome") player.persuasion += player.completedContracts;
  else if (effect.ability === "fremenIncome")
    player.persuasion += 2 * player.played.filter(id => id !== "70" && cardById(id).factions?.includes("fremen")).length;
  else if (effect.ability === "swordBonus")
    player.swords += player.revealedCards.filter(id => id !== "63" && cardById(id).reveal?.swords).length;
  else if (effect.ability === "shigawire") player.empowered = true;
  else if (effect.ability === "doubleCover") state.tasks.push({ type: "spy", count: 2, source: "deep" });
  else if (effect.ability === "discardOthers") {
    const index = state.players.indexOf(player);
    for (let offset = 1; offset < state.players.length; offset++) {
      const other = state.players[(index + offset) % state.players.length];
      if (other.hand.length) state.tasks.push({ type: "discard", count: 1, owner: other.id });
    }
  } else if (effect.ability === "cover" || effect.ability === "deep") state.tasks.push({ type: "spy", count: 1, source: effect.ability });
  else if (effect.ability) state.tasks.push({ type: "ability", count: 1, source: effect.ability });
  if (effect.mobilize) queue(state, "mobilize", 1);
  if (effect.draw) drawCards(state, player, effect.draw);
  for (let i = 0; i < (effect.intrigue ?? 0); i++) intrigue(state, player);
  for (const key of factions) if (effect[key]) advanceInfluence(state, player, key, effect[key]);
  if (effect.contract) {
    if (state.contracts.length) queue(state, "contract", effect.contract);
    else player.solari += 2 * effect.contract;
  }
  for (const type of ["influence", "spy", "trash", "recall", "deploy"] as const) {
    if (effect[type]) {
      queue(state, type, effect[type]);
      if (type === "spy" && source === "20") state.tasks.at(-1)!.source = "factions";
    }
  }
  if (effect.trashSelf && source && removeOne(player.played, source)) onTrash(state, player, source);
  if (effect.signet && player.leader) applyEffect(state, player, cardById(player.leader).agent);
  if (effect.bonus) applyEffect(state, player, effect.bonus, source);
}

export function onTrash(state: DuneState, player: Player, id: string) {
  if (id === "537" || id === "538") {
    state.reserveDeck.push(id);
    if (!state.reserve.includes(id)) state.reserve.push(id);
  }
  if (player.leader === "189") player.solari++;
  if (id === "15") intrigue(state, player);
  if (id === "96") recruit(player, 2);
  if (id === "83" && state.bankCommander) {
    state.bankCommander = false;
    player.commanders++;
    player.newCommanders++;
    queue(state, "skill", 1);
  }
}
