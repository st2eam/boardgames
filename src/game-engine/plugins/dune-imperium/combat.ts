import { factions, text, type Effect } from "./catalog";
import { makerSpaces } from "./board";
import { advanceTactics, advanceInfluence, applyEffect, drawCards, strength, units, type Forces } from "./effects";
import { cardById, describeEffect } from "./library";
import type { DuneState, Player } from "./state";

export function startRound(state: DuneState) {
  state.phase = "actions";
  state.currentPlayerId = state.players[state.first].id;
  state.turn = "choose";
  delete state.turnStarted;
  state.occupants = {};
  state.passes = 0;
  for (const player of state.players) {
    player.agents = player.swordmaster ? 3 : 2;
    player.swords = 0;
    delete player.commanderSwords;
    player.recruited = player.newCommanders = player.spiceGained = 0;
    player.battleAgent = player.spentPersuasion = 0;
    player.persuasion = 0;
    player.revealed = false;
    player.empowered = player.recalledSpy = false;
    player.recruitedCommander = false;
    player.exhausted = [];
    drawCards(state, player, 5);
    // Round setup is outside the active turn, so Suspensor Suits does not fire.
    if (player.leader === "187" && state.twistedIntrigueDeck.length) {
      player.intrigues.push(state.twistedIntrigueDeck.pop()!);
    }
    if (state.conflict.location && state.control[state.conflict.location] === player.id &&
      player.garrison + player.deployed + player.memories < 12) {
      state.tasks.push({ type: "defend", count: 1, owner: player.id });
    }
  }
}

function awardSymbol(player: Player, symbol: string) {
  const index = symbol === "★" ? -1 : player.symbols.indexOf(symbol);
  if (index >= 0) {
    player.symbols.splice(index, 1);
    player.points++;
  } else player.symbols.push(symbol);
}

function scoreWildcards(player: Player) {
  while (player.symbols.length >= 2 && player.symbols.includes("★")) {
    player.symbols.splice(player.symbols.indexOf("★"), 1);
    const regular = player.symbols.findIndex(symbol => symbol !== "★");
    player.symbols.splice(Math.max(regular, 0), 1);
    player.points++;
  }
}

/** The battlefield preview and settlement use the same public combat information. */
export function conflictStandings<T extends Forces>(state: { players: T[]; conflict: DuneState["conflict"] }) {
  const participants = state.players.filter(units).sort((a, b) => strength(b) - strength(a));
  return participants.map(player => {
    const power = strength(player);
    const position = participants.findIndex(other => strength(other) === power);
    const tied = participants.some(other => other !== player && strength(other) === power);
    const rank = position + Number(tied);
    // Ties drop one tier. In a three-seat match third prize is only for tied runners-up.
    const eligible = rank < 2 || (rank === 2 && (tied || state.players.length === 4));
    return { player, power, position, tied, rank, multiplier: player.sandworms ? 2 : 1,
      reward: eligible ? state.conflict.rewards[rank] : undefined };
  });
}

function resolveConflict(state: DuneState) {
  const { symbol, location } = state.conflict;
  const results = conflictStandings(state);
  state.settlementStart = {
    round: state.round, conflict: state.conflict,
    standings: results.map(({ player, power, rank, reward, multiplier }) => ({
      id: player.id, power, rank, reward, multiplier,
      changes: { water: player.water, solari: player.solari, spice: player.spice, points: player.points, garrison: player.garrison },
    })),
  };
  for (const { player, rank, reward, multiplier } of results) {
    if (!reward) continue;
    const before = state.tasks.length;
    for (let i = 0; i < multiplier; i++) applyEffect(state, player, reward);
    for (const task of state.tasks.slice(before)) {
      task.owner = player.id;
      if (task.type === "influence" && task.count === 2) task.source = "distinct";
    }
    if (rank === 0) {
      player.victories.push(state.conflict.name.en);
      awardSymbol(player, player.technologies.includes("169") ? "◆" : symbol);
      if (player.technologies.includes("171")) drawCards(state, player, 1);
      if (location) state.control[location] = player.id;
    }
  }
  if (state.tasks.length) state.resolvingRewards = true;
  else finishRound(state);
}

export function finishRound(state: DuneState) {
  delete state.resolvingRewards;
  const result = state.settlementStart;
  if (result) {
    for (const row of result.standings) {
      const player = state.players.find(seat => seat.id === row.id)!;
      for (const key of ["water","solari","spice","points","garrison"] as const)
        row.changes[key] = player[key] - row.changes[key]!;
    }
    if (result.conflict.location) result.controller = state.control[result.conflict.location];
    state.previousRound = result;
    delete state.settlementStart;
  }
  state.scoreHistory ??= Object.fromEntries(state.players.map(player => [player.id, []]));
  for (const player of state.players) state.scoreHistory[player.id].push(player.points);
  for (const player of state.players) {
    player.battleAgent = 0;
    advanceTactics(state, player, player.deployed + player.deployedCommanders);
    player.reserveCommanders += player.deployedCommanders;
    player.deployed = player.deployedCommanders = player.sandworms = 0;
  }
  for (const space of makerSpaces(state)) if (!state.occupants[space]?.length) state.spiceBonus[space]++;
  if (state.players.some(player => player.points >= 10) || !state.conflicts.length) {
    state.phase = "endgame";
    for (const player of state.players) {
      if (!player.intrigues.some(id => ["115","157","158","159"].includes(id))) scoreWildcards(player);
      if (player.technologies.includes("163") && player.completedContracts >= 4) player.points++;
      if (player.technologies.includes("170")) {
        const before = state.tasks.length;
        for (const faction of factions) {
          if (player.influence[faction] <= 1) advanceInfluence(state, player, faction);
        }
        // Panopticon can start a navigation decision before scoring returns to first seat.
        for (const task of state.tasks.slice(before)) task.owner = player.id;
      }
    }
    state.currentPlayerId = state.players[state.first].id;
    state.passes = 0;
  } else {
    state.round++;
    state.first = (state.first + 1) % state.players.length;
    state.conflict = state.conflicts.shift()!;
    startRound(state);
  }
}

function nextSeat(state: DuneState, from: number, eligible: (seat: Player) => boolean) {
  for (let shift = 1; shift <= state.players.length; shift++) {
    const candidate = state.players[(from + shift) % state.players.length];
    if (eligible(candidate)) return candidate.id;
  }
  return null;
}

/** A retreat can remove the last participating unit before priority is passed. */
export function checkCombatPriority(state: DuneState) {
  if (state.phase !== "combat" || state.resolvingRewards || state.tasks.length) return;
  const index = state.players.findIndex(player => player.id === state.currentPlayerId);
  if (index >= 0 && units(state.players[index])) return;
  state.currentPlayerId = nextSeat(state, index, other => !!units(other));
  if (!state.currentPlayerId) resolveConflict(state);
}

export function advanceTurn(state: DuneState, player: Player) {
  const position = state.players.indexOf(player);
  if (state.phase === "combat") {
    if (++state.passes === state.players.filter(units).length) resolveConflict(state);
    else state.currentPlayerId = nextSeat(state, position, other => !!units(other));
    return;
  }
  if (state.phase === "endgame") {
    scoreWildcards(player);
    if (++state.passes < state.players.length) {
      state.currentPlayerId = nextSeat(state, position, () => true);
      return;
    }
    state.phase = "finished";
    state.currentPlayerId = null;
    state.ranking = [...state.players].sort((a, b) =>
      b.points - a.points || b.spice - a.spice || b.solari - a.solari ||
      b.water - a.water || b.garrison - a.garrison || b.lastReveal - a.lastReveal
    ).map(seat => seat.id);
    return;
  }
  player.recruited = player.newCommanders = player.spiceGained = player.completedThisTurn = player.deployedThisTurn = 0;
  player.protectedTroops = 0;
  delete player.extraAccess;
  player.honorGuard = player.invitation = player.ignoreThreshold = false;
  player.noDeployment = player.recalledSpy = false;
  if (state.turn === "reveal") {
    player.spentPersuasion = 0;
    delete player.acquiredThisReveal;
    player.revealedCards = [];
    player.heldMarket = [];
    player.callToArms = false;
    player.discard.push(...player.played, ...player.hand);
    player.played = [];
    player.hand = [];
    player.persuasion = 0;
  }
  state.turn = "choose";
  delete state.turnStarted;
  delete state.lastLocation;
  delete state.harvestContracts;
  delete state.garrisonAllowance;
  delete state.combatIconUsed;
  delete state.pendingCommand;
  player.recruitedCommander = false;
  const next = nextSeat(state, position, other => !other.revealed);
  if (next) {
    state.currentPlayerId = next;
    return;
  }
  state.phase = "combat";
  state.passes = 0;
  for (const other of state.players) {
    if (other.deployedCommanders) {
      const before = other.swords;
      for (const skill of other.skills) applyEffect(state, other, cardById(skill).combat);
      other.commanderSwords = other.swords - before;
    }
  }
  state.currentPlayerId = nextSeat(state, state.first - 1, other => !!units(other));
  if (!state.currentPlayerId) resolveConflict(state);
}

export function reveal(state: DuneState, player: Player, manual = false) {
  state.turn = "reveal";
  player.acquiredThisReveal = [];
  player.revealed = true;
  player.lastReveal = state.step;
  player.revealedCards = [...player.hand];
  player.played.push(...player.hand);
  const cards = player.hand.map(cardById);
  player.hand = [];
  if (player.council) player.persuasion += 2;
  if (player.navigationPlayed?.[3] === "navigation3") player.persuasion++;
  if (state.occupants.assemblyHall?.includes(player.id)) player.persuasion++;
  // Resolve threshold bonuses only after all regular icons and passive effects.
  const deferred: { effect: Effect; source: string }[] = [];
  const pending: { effect: Effect; source: string }[] = [];
  const fixedKeys = ["water", "solari", "spice", "persuasion", "swords", "points", "troops"] as const;
  function splitFixed(effect: Effect) {
    if (effect.condition) return { fixed: undefined, special: effect };
    const fixed: Effect = {};
    const special: Effect = { ...effect };
    for (const key of fixedKeys) {
      if (effect[key] === undefined) continue;
      fixed[key] = effect[key];
      delete special[key];
    }
    return {
      fixed: Object.keys(fixed).length ? fixed : undefined,
      special: Object.keys(special).length ? special : undefined,
    };
  }
  function resolve(effect: Effect | undefined, source: string) {
    if (!effect) return;
    if (manual) {
      pending.push({ effect, source });
      return;
    }
    if (effect.condition === "command" || effect.condition === "sixStrength") {
      deferred.push({ effect, source });
    } else if (effect.bonus?.condition === "command") {
      applyEffect(state, player, { ...effect, bonus: undefined }, source);
      deferred.push({ effect: effect.bonus, source });
    } else applyEffect(state, player, effect, source);
  }
  for (const card of cards) resolve(card.reveal, card.id);
  for (const id of [player.leader!, ...player.technologies]) resolve(cardById(id).passive, id);
  if (player.deployedCommanders) for (const id of player.skills) resolve(cardById(id).reveal, id);
  if (manual) {
    // Direct numeric effects have no ordering decision. Settle every one now,
    // then leave only abilities and conditional effects in the choice queue.
    for (const { effect, source } of pending) {
      const { fixed, special } = splitFixed(effect);
      if (fixed) applyEffect(state, player, fixed, source);
      if (!special) continue;
      const name = cardById(source).name;
      state.tasks.push({ type: "resolve", count: 1, source, effect: special, variant: "reveal", label: text(
        name.zh + " · " + describeEffect(special, "zh"), name.en + " · " + describeEffect(special, "en"),
      ) });
    }
  }
  for (const condition of ["sixStrength", "command"]) {
    for (const { effect, source } of deferred) if (effect.condition === condition) applyEffect(state, player, effect, source);
  }
}
