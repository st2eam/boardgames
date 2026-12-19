import { createRng } from "@/game-engine/core";
import { board, canPay, canSummon, makerSpaces } from "./board";
import { text, factions, type Condition, type Effect, type Faction } from "./catalog";
import { cardById } from "./library";
import type { DuneState, Player, Task } from "./state";

export type Forces = Pick<Player, "deployed" | "deployedCommanders" | "sandworms" | "battleAgent" | "swords">;
export const units = (player: Forces) => player.deployed + player.deployedCommanders + player.sandworms + Number(!!player.battleAgent);
export const strength = (player: Forces) =>
  units(player) ? (player.deployed + player.deployedCommanders) * 2 + player.sandworms * 3 + player.swords + player.battleAgent : 0;
export const current = (state: DuneState) => state.players.find(player => player.id === state.currentPlayerId)!;
export const randomSource = (state: DuneState) => createRng(state.seed + "/draw/" + state.shuffleCount++);

const fixedEffectKeys = new Set<keyof Effect>([
  "water", "solari", "spice", "persuasion", "swords", "points", "troops",
]);

/** Direct numeric effects do not open another decision. */
export function isFixedEffect(effect?: Effect) {
  if (!effect) return false;
  const keys = Object.keys(effect) as (keyof Effect)[];
  return keys.length > 0 && keys.every(key => fixedEffectKeys.has(key));
}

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
      state.tasks.push({ type: "navigate", count: 1, source: next, sourceLeader: player.leader ?? undefined, slot, faction });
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
  if (player.leader === "186" && old < 3 && player.spiceGained >= 3) drawCards(state, player, 1);
  settleHarvest(state, player);
}

export function settleHarvest(state: DuneState, player: Player) {
  if (!state.harvestContracts?.length) return;
  for (const threshold of [3, 4]) {
    if (player.spiceGained < threshold) continue;
    const trigger = threshold === 3 ? "harvestThree" : "harvestFour";
    const due: string[] = state.harvestContracts.filter(id => cardById(id).location === trigger);
    state.harvestContracts = state.harvestContracts.filter(id => !due.includes(id));
    completeContracts(state, player, trigger, due);
  }
}

// Retreating returns troops to their garrison. Losses return them to supply.
// Neither a sandworm nor a fighting Agent can pay a troop cost.
export function retreatOptions(player: Player, minimum: number, maximum: number) {
  const options = [];
  for (let total = minimum; total <= Math.min(maximum, player.deployed + player.deployedCommanders); total++) {
    for (let commanders = Math.max(0, total - player.deployed); commanders <= Math.min(total, player.deployedCommanders); commanders++) {
      const troops = total - commanders;
      const label = text("撤退" + [troops && troops + "名士兵", commanders && commanders + "名指挥官"].filter(Boolean).join("、"),
        "Retreat " + [troops && troops + (troops === 1 ? " troop" : " troops"), commanders && commanders + (commanders === 1 ? " commander" : " commanders")].filter(Boolean).join(" + "));
      options.push({ label, value: total, retreatCommanders: commanders });
    }
  }
  return options;
}

export function leaveConflict(state: DuneState, player: Player, troops: number, commanders: number) {
  player.deployed -= troops;
  player.deployedCommanders -= commanders;
  if (!player.deployedCommanders && player.commanderSwords) {
    player.swords -= player.commanderSwords;
    delete player.commanderSwords;
  }
  if (troops || commanders) advanceTactics(state, player, troops + commanders);
}

export function retreatTroops(state: DuneState, player: Player, total: number, commanders = 0) {
  leaveConflict(state, player, total - commanders, commanders);
  player.garrison += total - commanders;
  player.commanders += commanders;
}

/** Chani starts on the 1–4 player mark. Ignore excess movement on a reset. */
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
// A combat icon opens one common window. Independent "deploy up to N"
// effects (such as Detonation) retain their own printed limit.
export function allowDeployment(state: DuneState, player: Player, recruitsOnly = false) {
  if (player.noDeployment) return;
  if (state.garrisonAllowance === undefined) state.garrisonAllowance = recruitsOnly ? 0 : 2;
  else if (!recruitsOnly && !state.combatIconUsed) state.garrisonAllowance = 2;
  if (!recruitsOnly) state.combatIconUsed = true;
  refreshDeployment(state, player);
}

export function refreshDeployment(state: DuneState, player: Player) {
  if (state.garrisonAllowance === undefined || player.noDeployment) return;
  const count = state.garrisonAllowance + player.recruited + player.newCommanders;
  const pending = state.tasks.find(task => task.type === "deploy" && task.source === "combat");
  if (pending) pending.count = count;
  else if (count) state.tasks.push({ type: "deploy", count, source: "combat" });
}

export function completeContracts(state: DuneState, player: Player, trigger: string, eligible = [...player.contracts]) {
  for (const id of eligible) {
    if (cardById(id).location !== trigger || !removeOne(player.contracts, id)) continue;
    player.completedContracts++;
    player.completedThisTurn++;
    if (player.technologies.includes("163")) drawCards(state, player, 1);
    applyEffect(state, player, cardById(id).acquire);
  }
}

export function hasOtherSister(player: Player) {
  return player.played.filter(id => cardById(id).factions?.includes("sisterhood")).length >= 2;
}

function applyPrintedAbility(state: DuneState, player: Player, ability: string) {
  switch (ability) {
    case "makerKeeper":
      if (player.influence.sisterhood >= 2) player.water++;
      if (player.influence.fremen >= 2) gainSpice(state, player, 1);
      return;
    case "wheelsWithinWheels":
      if (player.influence.emperor >= 2) player.solari += 2;
      if (player.influence.guild >= 2) gainSpice(state, player, 1);
      return;
    case "paracompass":
      player.persuasion += Number(player.council) * 2 + Number(player.swordmaster);
      return;
    case "makerSpy":
      if (makerSpaces(state).some(id => board[id].posts.some(post => player.spies.includes(post)))) gainSpice(state, player, 2);
      return;
    case "weirdingWoman":
      if (hasOtherSister(player) && removeOne(player.played, "14")) player.hand.push("14");
      return;
    case "elders": case "darkness": case "highPlaces":
      if (hasOtherSister(player)) {
        const benefits = { elders: { troops: 2 }, darkness: { draw: 1, trash: 1 }, highPlaces: { draw: 1, spy: 1 } };
        applyEffect(state, player, benefits[ability]);
      }
      return;
    case "futures":
      if (hasOtherSister(player)) {
        applyEffect(state, player, { troops: 2, influence: 1 });
        return;
      }
      break;
  }
  state.tasks.push({ type: "ability", count: 1, source: ability });
}

// Later choices can raise total persuasion after a Command card was resolved.
// Remove the queue first so nested draws and effects cannot pay it twice.
export function resolvePendingCommand(state: DuneState, player: Player) {
  if (!state.pendingCommand || player.id !== state.currentPlayerId || !matches(state, player, "command")) return;
  const pending = state.pendingCommand;
  delete state.pendingCommand;
  for (const { effect, source } of pending) applyEffect(state, player, effect, source);
}

export function applyEffect(state: DuneState, player: Player, effect?: Effect, source?: string) {
  if (effect?.condition === "command" && state.phase === "actions" && state.turn === "reveal" &&
      player.id === state.currentPlayerId && !matches(state, player, "command")) {
    (state.pendingCommand ??= []).push({ effect, source });
    return;
  }
  if (!applicable(state, player, effect)) return;
  const firstTask = state.tasks.length;
  if (effect.spice) gainSpice(state, player, effect.spice);
  for (const key of ["water", "solari", "swords", "persuasion", "points"] as const) {
    player[key] += effect[key] ?? 0;
  }
  if (effect.troops) recruit(player, effect.troops);
  if (effect.sandworm) {
    if (player.leader === "193") {
      for (let i = 0; i < effect.sandworm; i++) applyEffect(state, player, { trash: 1, spice: 1, intrigue: 1 }, player.leader);
    } else player.sandworms += effect.sandworm;
  }
  if (effect.ability === "deployRecruits") allowDeployment(state, player, true);
  else if (effect.ability === "emperorSwords")
    player.swords += player.revealedCards.filter(id => cardById(id).factions?.includes("emperor")).length;
  else if (effect.ability === "holyWar") {
    const start = state.players.indexOf(player);
    const posts = board[state.lastLocation!].posts;
    for (let offset = 1; offset < state.players.length; offset++) {
      const rival = state.players[(start + offset) % state.players.length];
      if (rival.garrison || rival.deployed || rival.commanders || rival.deployedCommanders)
        state.tasks.push({ type: "loseTroop", count: 1, owner: rival.id });
      for (const post of rival.spies) if (posts.includes(post))
        state.tasks.push({ type: "spy", count: 1, source: "move", owner: rival.id, excluded: post });
    }
  } else if (effect.ability === "wormDraw") drawCards(state, player, player.sandworms);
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
  else if (effect.ability) applyPrintedAbility(state, player, effect.ability);
  if (effect.mobilize) queue(state, "mobilize", 1);
  if (effect.draw) drawCards(state, player, effect.draw);
  for (let i = 0; i < (effect.intrigue ?? 0); i++) intrigue(state, player);
  for (const key of factions) if (effect[key]) advanceInfluence(state, player, key, effect[key]);
  if (effect.contract) {
    if (state.contracts.length || player.personalContracts.length) queue(state, "contract", effect.contract);
    else player.solari += 2 * effect.contract;
  }
  if (effect.deploy && !player.noDeployment) {
    if (source === "131") queue(state, "deploy", effect.deploy);
    else allowDeployment(state, player);
  }
  for (const type of ["influence", "spy", "trash", "recall"] as const) {
    if (effect[type]) {
      queue(state, type, effect[type]);
      if (type === "spy" && source === "20") state.tasks.at(-1)!.source = "factions";
    }
  }
  if (effect.trashSelf && source && removeOne(player.played, source)) onTrash(state, player, source);
  if (effect.signet && player.leader) applyEffect(state, player, cardById(player.leader).agent, player.leader);
  if (effect.bonus) applyEffect(state, player, effect.bonus, source);
  // Effects append tasks. Preserve the origin of nested effects and leave
  // unrelated choices already waiting in the same event bar untouched.
  if (source && source === player.leader) {
    for (const task of state.tasks.slice(firstTask)) task.sourceLeader ??= source;
  }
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
