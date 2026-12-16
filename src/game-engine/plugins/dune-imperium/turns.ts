import { board, makerSpaces, optionsAt } from "./board";
import type { Faction } from "./catalog";
import { advanceTurn, reveal, startRound } from "./combat";
import { advanceInfluence, applyEffect, combineDeployment, completeContracts, drawCards, queue, randomSource, removeOne } from "./effects";
import { cardById } from "./library";
import type { Choice, DuneState, Player } from "./state";

function replenish(row: string[], deck: string[], id: string) {
  const index = row.indexOf(id);
  if (deck.length) row.splice(index, 1, deck.pop()!);
  else row.splice(index, 1);
}

function sendAgent(state: DuneState, player: Player, choice: Choice) {
  const place = board[choice.location!];
  const effect = optionsAt(state, player, place).find(([key]) => key === choice.variant)![1];
  const card = cardById(choice.card!);
  const occupants = state.occupants[place.id] ??= [];
  player.agents--;
  state.turn = "agent";
  state.lastLocation = place.id;
  removeOne(player.hand, card.id);
  player.played.push(card.id);
  if (choice.target) {
    removeOne(player.spies, choice.target);
    player.recalledSpy = true;
    if (!occupants.length) drawCards(state, player, 1);
  }
  occupants.push(player.id);
  const controller = state.players.find(other => other.id === state.control[place.id]);
  if (controller) controller[place.id === "imperialBasin" ? "spice" : "solari"]++;
  const previous = player.garrison;
  const oldSpice = player.spice;
  applyEffect(state, player, effect);
  if (place.id === "swordmaster") {
    player.swordmaster = true;
    player.agents++;
  }
  if (place.id === "highCouncil") player.council = true;
  if (place.id === "sietchTabr") {
    if (choice.variant === "breach") state.shieldWall = false;
    else player.hooks = true;
  }
  if (place.id === "secrets") {
    for (const other of state.players) {
      if (other === player || other.intrigues.length < 4) continue;
      const index = randomSource(state).int(0, other.intrigues.length - 1);
      player.intrigues.push(...other.intrigues.splice(index, 1));
    }
  }
  if (makerSpaces.includes(place.id)) {
    player.spice += state.spiceBonus[place.id];
    state.spiceBonus[place.id] = 0;
    const amount = player.spice - oldSpice;
    if (amount >= 3) completeContracts(state, player, "harvestThree");
    if (amount >= 4) completeContracts(state, player, "harvestFour");
  }
  applyEffect(state, player, card.agent, card.id);
  completeContracts(state, player, place.id);
  if (state.commanders.includes(place.id)) queue(state, "commander", 1, place.id);
  if (state.technologyStacks.some(stack => stack.length)) queue(state, "technology", 1);
  combineDeployment(state, player.garrison - previous, place.combat ? place.id : undefined);
}

function resolveTask(state: DuneState, player: Player, choice: Choice) {
  const task = state.tasks.shift()!;
  if (choice.type === "skip") return;
  const id = choice.card!;
  switch (task.type) {
    case "influence": advanceInfluence(state, player, choice.target as Faction); break;
    case "spy": player.spies.push(choice.target!); break;
    case "contract": {
      if (choice.target) removeOne(player.intrigues, choice.target);
      replenish(state.contracts, state.contractDeck, id);
      if (!cardById(id).location) {
        player.completedContracts++;
        applyEffect(state, player, cardById(id).acquire);
      } else player.contracts.push(id);
      break;
    }
    case "deploy": {
      const troops = choice.value!;
      const commanders = Number(choice.target);
      player.garrison -= troops;
      player.deployed += troops;
      player.commanders -= commanders;
      player.deployedCommanders += commanders;
      return;
    }
    case "recall":
      removeOne(state.occupants[choice.location!], player.id);
      player.agents++;
      break;
    case "trash":
      removeOne(player[choice.target as "hand" | "discard" | "played"], id);
      break;
    case "commander": {
      player.solari -= 2;
      player.commanders++;
      removeOne(state.commanders, choice.location!);
      const deployment = state.tasks.find(entry => entry.type === "deploy" && entry.location === choice.location);
      if (deployment) deployment.count++;
      state.tasks.unshift({ type: "skill", count: 1 });
      break;
    }
    case "skill":
      replenish(state.skills, state.skillDeck, id);
      player.skills.push(id);
      break;
    case "technology": {
      const stack = state.technologyStacks.find(pile => pile[0] === id)!;
      stack.shift();
      player.spice -= choice.value!;
      player.technologies.push(id);
      applyEffect(state, player, cardById(id).acquire);
      break;
    }
  }
  if (--task.count > 0) state.tasks.unshift(task);
}

function buy(state: DuneState, player: Player, id: string) {
  const card = cardById(id);
  player.persuasion -= card.cost!;
  if (state.reserve.includes(id)) {
    removeOne(state.reserveDeck, id);
    if (!state.reserveDeck.includes(id)) removeOne(state.reserve, id);
  } else replenish(state.market, state.imperiumDeck, id);
  player.discard.push(id);
  applyEffect(state, player, card.acquire);
  if (id === "538") completeContracts(state, player, "spiceMustFlow");
}

/** Only called with a freshly enumerated action on the host's new state. */
export function playChoice(state: DuneState, player: Player, choice: Choice) {
  if (state.tasks.length) {
    resolveTask(state, player, choice);
    return;
  }
  switch (choice.type) {
    case "chooseLeader": {
      player.leader = choice.card!;
      removeOne(state.leaders, player.leader);
      applyEffect(state, player, cardById(player.leader).acquire);
      break;
    }
    case "sendAgent": sendAgent(state, player, choice); break;
    case "reveal": reveal(state, player); break;
    case "pass": advanceTurn(state, player); break;
    case "playIntrigue": {
      const card = cardById(choice.card!);
      const timing = state.phase === "endgame" ? "endgame" : state.phase === "combat" ? "combat" : "agent";
      removeOne(player.intrigues, card.id);
      applyEffect(state, player, card[timing]);
      state.intrigueDiscard.push(card.id);
      if (state.phase === "combat") state.passes = 0;
      break;
    }
    case "useTechnology":
      player.exhausted.push(choice.card!);
      applyEffect(state, player, cardById(choice.card!).round);
      break;
    case "reenlist":
      player.reserveCommanders--;
      player.commanders++;
      player.recruitedCommander = true;
      player.solari -= 2;
      break;
    case "buyCard": buy(state, player, choice.card!); break;
  }
}

// A leader may claim a contract during setup. Finish that decision before changing seats.
export function finishDraftStep(state: DuneState, player: Player) {
  if (state.phase !== "leaders" || state.tasks.length) return;
  const position = state.players.indexOf(player);
  if (position === state.first) startRound(state);
  else state.currentPlayerId = state.players[(position + state.players.length - 1) % state.players.length].id;
}
