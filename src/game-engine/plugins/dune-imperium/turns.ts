import { loseTroops } from "./troops";
import { navigationCards } from "./navigationCards";
import { isTwistedIntrigue, twistedIntrigues } from "./twistedIntrigues";
import { resolveTwisted } from "./twistedEffects";
import { discardCard, resolveAbility } from "./abilities";
import { board, makerSpaces, optionsAt } from "./board";
import { accessNames, factions, text, type Effect, type Faction } from "./catalog";
import { advanceTurn, reveal, startRound } from "./combat";
import { settleHarvest, commanderCost, retreatTroops, suspensorSuits, awardAlliance, gainSpice, onTrash, recruit, advanceInfluence, applyEffect, allowDeployment, completeContracts, drawCards, isFixedEffect, queue, randomSource, removeOne } from "./effects";
import { cardById, describeEffect } from "./library";
import type { Choice, DuneState, Player, Task } from "./state";

function replenish(row: string[], deck: string[], id: string, index = row.indexOf(id)) {
  if (deck.length) row.splice(index, 1, deck.pop()!);
  else row.splice(index, 1);
}

function isAutomaticSpaceBenefit(state: DuneState, player: Player, location: string, effect: Effect) {
  const place = board[location];
  if (!isFixedEffect(effect) || makerSpaces(state).includes(location)) return false;
  if (["imperialPrivilege", "secrets", "sietchTabr", "swordmaster", "highCouncil"].includes(location)) return false;
  if (place.access === "sisterhood" && player.leader === "200") return false;
  if (["sisterhood", "fremen"].includes(place.access) && player.leader === "201") return false;
  return true;
}

function sendAgent(state: DuneState, player: Player, choice: Choice, manual: boolean) {
  const place = board[choice.location!];
  const effect = optionsAt(state, player, place).find(([key]) => key === choice.variant)![1];
  const card = cardById(choice.card!);
  const occupants = state.occupants[place.id] ??= [];
  player.agents--;
  state.turn = "agent";
  state.lastLocation = place.id;
  // Only promises held on entry can qualify, even when a later choice
  // acquires another physical copy with the same face.
  const onEntry = player.contracts.filter(id => cardById(id).location === place.id);
  if (makerSpaces(state).includes(place.id)) {
    state.harvestContracts = player.contracts.filter(id => cardById(id).location?.startsWith("harvest"));
    settleHarvest(state, player);
  }
  removeOne(player.hand, card.id);
  player.played.push(card.id);
  if (choice.target) {
    removeOne(player.spies, choice.target);
    player.recalledSpy = true;
    if (!occupants.length) drawCards(state, player, 1);
  }
  if (choice.intelligence) {
    removeOne(player.spies, choice.intelligence);
    drawCards(state, player, 1);
  }
  occupants.push(player.id);
  if (place.id === "tueksSietch") {
    const esmar = state.players.find(seat => seat.leader === "188")!;
    applyEffect(state, esmar, esmar === player ? { solari: 1 } : { intrigue: 1 });
  }
  const controller = state.players.find(other => other.id === state.control[place.id]);
  if (controller) {
    if (place.id === "imperialBasin") gainSpice(state, controller, 1);
    else controller.solari++;
  }
  const faction = factions.find(key => key === place.access);
  const double = faction && (card.id === "62" || card.id === "75");
  if (card.agent?.signet && player.leader === "202") player.noDeployment = true;
  if (player.empowered && card.factions?.includes("sisterhood")) {
    player.empowered = false;
    drawCards(state, player, 1);
  }
  const benefits = { ...effect };
  // Entry is paid exactly once, even when the seat sequences the benefits.
  for (const key of ["solari","water","spice"] as const) {
    const cost = benefits[key];
    if (cost && cost < 0) {
      player[key] += cost;
      delete benefits[key];
    }
  }
  const influence = faction && card.id !== "66" && (double ? 2 : benefits[faction]);
  if (faction) delete benefits[faction];
  const agent = card.agent && (card.id !== "62" || faction);
  // Even in quick play Esmar can add the spice before collecting it or leave
  // it for a future visitor. Both orders use the same once-only space task.
  const smuggling = place.id === "tueksSietch" && card.agent?.signet && player.leader === "188";
  if (manual || smuggling) {
    if (smuggling && !manual) takeAgentBenefit(state, player, card.id);
    const pending: Task[] = [{ type: "resolve", count: 1, location: place.id, variant: choice.variant, effect: benefits,
      label: text("地点 · " + place.name.zh, "Space · " + place.name.en) }];
    if (faction && influence) {
      const name = accessNames[faction];
      pending.push({ type: "resolve", count: 1, effect: { [faction]: influence },
        label: text(name.zh + "影响力 +" + influence, name.en + " influence +" + influence) });
    }
    if (agent && manual) pending.push({ type: "resolve", count: 1, variant: "agent", source: card.id, effect: card.agent,
      label: text(card.name.zh + " · " + describeEffect(card.agent!, "zh"), card.name.en + " · " + describeEffect(card.agent!, "en")) });
    for (const id of onEntry) {
      const face = cardById(id);
      pending.push({ type: "resolve", count: 1, variant: "contracts", source: id,
        label: text("完成契约 · " + face.name.zh, "Fulfill · " + face.name.en) });
    }
    if (pending.length === 1 && pending[0].location && isAutomaticSpaceBenefit(state, player, pending[0].location, pending[0].effect!)) {
      takeSpaceBenefit(state, player, pending[0].location, pending[0].effect!, pending[0].variant);
    } else {
      state.tasks.push(...pending);
    }
  } else {
    takeSpaceBenefit(state, player, place.id, benefits, choice.variant);
    if (faction && influence) advanceInfluence(state, player, faction, influence);
    completeContracts(state, player, place.id, onEntry);
    if (agent) takeAgentBenefit(state, player, card.id);
  }
  if (state.commanders.includes(place.id)) queue(state, "commander", 1, place.id);
  if (player.reservedTechnology || state.technologyStacks.some(stack => stack.length)) queue(state, "technology", 1);
  if (place.combat) allowDeployment(state, player);
}

function takeSpaceBenefit(state: DuneState, player: Player, location: string, effect: Effect, variant?: string) {
  const place = board[location];
  applyEffect(state, player, effect);
  if (place.id === "imperialPrivilege") queue(state, "exchange", 1);
  if (place.access === "sisterhood" && player.leader === "200") applyEffect(state, player, { ability: "awaken" }, player.leader);
  if (["sisterhood", "fremen"].includes(place.access) && player.leader === "201") applyEffect(state, player, { ability: "repeat" }, player.leader);
  if (place.id === "swordmaster") {
    player.swordmaster = true;
    player.agents++;
  }
  if (place.id === "highCouncil") player.council = true;
  if (place.id === "sietchTabr") {
    if (variant === "breach") state.shieldWall = false;
    else if (variant === "normal") player.hooks = true;
  }
  if (place.id === "secrets") {
    for (const other of state.players) {
      if (other === player || other.intrigues.length < (other.technologies.includes("166") ? 5 : 4)) continue;
      const index = randomSource(state).int(0, other.intrigues.length - 1);
      player.intrigues.push(...other.intrigues.splice(index, 1));
      suspensorSuits(state, player);
    }
  }
  if (makerSpaces(state).includes(place.id)) {
    gainSpice(state, player, state.spiceBonus[place.id]);
    for (const other of state.players) {
      if (other !== player && other.leader === "197" && other.spies.some(post => place.posts.includes(post))) other.spice++;
    }
    state.spiceBonus[place.id] = 0;
  }
}

function takeAgentBenefit(state: DuneState, player: Player, id: string) {
  const card = cardById(id);
  const recruited = player.recruited;
  applyEffect(state, player, card.agent, card.id);
  if (card.agent?.signet && player.leader === "187" && player.recruited > recruited) {
    player.protectedTroops++;
    player.recruited--;
  }
}

function resolveTask(state: DuneState, player: Player, choice: Choice) {
  const [task] = state.tasks.splice(choice.taskIndex ?? 0, 1);
  if (choice.type === "skip") return;
  const id = choice.card!;
  switch (task.type) {
    case "loseTroop": loseTroops(state, player, choice.losses!); break;
    case "plotCourse": {
      const plan = player.navigation!;
      if (choice.type === "confirmCourse") {
        plan.candidates = [];
        return;
      }
      if (choice.type === "undoCourse") plan.course.pop();
      else plan.course.push(id);
      state.tasks.unshift(task);
      return;
    }
    case "navigate": {
      if (choice.variant === "decline") return;
      if (id === "navigation2" && choice.target) {
        removeOne(player.spies, choice.target);
        player.recalledSpy = true;
      }
      if (id === "navigation3" && task.slot === 4 && state.turn === "reveal" && state.phase === "actions") player.persuasion++;
      if (id === "navigation5") {
        removeOne(player[choice.variant as "hand" | "played" | "discard"], choice.target!);
        onTrash(state, player, choice.target!);
      }
      if (id === "navigation10") {
        advanceInfluence(state, player, choice.target as Faction, -1);
        state.tasks.push({ type: "influence", count: 1, sourceLeader: task.sourceLeader });
      }
      applyEffect(state, player, choice.effect, task.sourceLeader);
      if (choice.variant === "acquire") buy(state, player, "538", undefined, true);
      return;
    }
    case "resolve":
      if (task.location) takeSpaceBenefit(state, player, task.location, task.effect!, task.variant);
      else if (task.variant === "agent") takeAgentBenefit(state, player, task.source!);
      else if (task.variant === "contracts") completeContracts(state, player, state.lastLocation!, [task.source!]);
      else applyEffect(state, player, task.effect, task.source);
      break;
    case "ability":
      resolveAbility(state, player, task.source!, choice);
      if (task.source === "price" && choice.card) buy(state, player, choice.card, choice.slot, true, true);
      if (task.source === "maneuver") {
        const faction = board[state.lastLocation!].access as Faction;
        advanceInfluence(state, player, faction, choice.card ? 2 : 1);
      }
      break;
    case "discard": discardCard(state, player, id); break;
    case "alliance": awardAlliance(state, state.players.find(seat => seat.id === choice.target)!, task.source as Faction); break;
    case "defend": player.deployed++; break;
    case "exchange":
      removeOne(player.intrigues, id);
      (isTwistedIntrigue(id) ? state.twistedIntrigueDiscard : state.intrigueDiscard).push(id);
      applyEffect(state, player, { intrigue: 1 });
      break;
    case "mobilize": case "retreat": {
      if (choice.type === "retreat") retreatTroops(state, player, 1, choice.retreatCommanders);
      else if (choice.target === "commander") {
        player.commanders--;
        player.deployedCommanders++;
        player.newCommanders = Math.max(0, player.newCommanders - 1);
      } else {
        player.recruited = Math.max(0, player.recruited - 1);
        player.deployed++;
        player.garrison--;
      }
      break;
    }
    case "influence":
      advanceInfluence(state, player, choice.target as Faction);
      if (task.source === "distinct") task.excluded = choice.target;
      break;
    case "spy":
      if (choice.variant) removeOne(player.spies, choice.variant);
      player.spies.push(choice.target!);
      if (task.source === "staban") {
        if (["E","G"].includes(choice.target!)) applyEffect(state, player, { ability: "tradeSpice" }, task.sourceLeader);
        if (["A","B","C","D"].includes(choice.target!)) applyEffect(state, player, { ability: "tradeSolari" }, task.sourceLeader);
      }
      break;
    case "contract": {
      if (choice.variant === "empty") {
        player.solari += 2;
        break;
      }
      if (choice.target) removeOne(player.intrigues, choice.target);
      if (task.source === "bank") state.contractDeck.splice(-3);
      else if (!removeOne(player.personalContracts, id)) replenish(state.contracts, state.contractDeck, id);
      if (!cardById(id).location) {
        player.completedContracts++;
        player.completedThisTurn++;
        if (player.technologies.includes("163")) drawCards(state, player, 1);
        applyEffect(state, player, cardById(id).acquire);
      } else player.contracts.push(id);
      break;
    }
    case "deploy": {
      const troops = choice.value!;
      const commanders = Number(choice.target);
      if (task.source === "combat") {
        const veterans = Math.max(0, troops - player.recruited) + Math.max(0, commanders - player.newCommanders);
        state.garrisonAllowance! -= veterans;
      }
      player.recruited = Math.max(0, player.recruited - troops);
      player.newCommanders = Math.max(0, player.newCommanders - commanders);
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
      onTrash(state, player, id);
      break;
    case "commander": {
      player.solari -= commanderCost(player);
      if (player.technologies.includes("172")) applyEffect(state, player, { ability: "blades" });
      player.commanders++;
      player.newCommanders++;
      removeOne(state.commanders, choice.location!);
      state.tasks.unshift({ type: "skill", count: 1 });
      break;
    }
    case "skill":
      replenish(state.skills, state.skillDeck, id);
      player.skills.push(id);
      break;
    case "technology": {
      if (player.reservedTechnology === id) delete player.reservedTechnology;
      else state.technologyStacks.find(pile => pile[0] === id)!.shift();
      player.spice -= choice.value!;
      if (id === "162") {
        removeOne(player.spies, choice.target!);
        player.removedSpies++;
      }
      if (id === "165") state.shieldWall = false;
      if (id === "169") {
        player.points += Math.floor(player.symbols.length / 2);
        player.symbols = player.symbols.length % 2 ? ["◆"] : [];
      }
      player.technologies.push(id);
      applyEffect(state, player, cardById(id).acquire);
      break;
    }
  }
  if (--task.count > 0) state.tasks.unshift(task);
}

function buy(state: DuneState, player: Player, id: string, slot?: number, free = false, intoHand = false) {
  const card = cardById(id);
  const held = slot !== undefined && slot >= state.market.length + state.reserve.length;
  const cost = free ? 0 : Math.max(0, card.cost! - Number(held));
  player.persuasion -= cost;
  player.spentPersuasion += cost;
  if (state.phase === "actions" && state.turn === "reveal" && player.revealed) {
    (player.acquiredThisReveal ??= []).push(id);
  }
  if (state.phase === "actions" && state.turn === "reveal" && player.callToArms) recruit(player, 1);
  if (held) removeOne(player.heldMarket, id);
  else if (state.reserve.includes(id)) {
    removeOne(state.reserveDeck, id);
    if (!state.reserveDeck.includes(id)) removeOne(state.reserve, id);
  } else replenish(state.market, state.imperiumDeck, id, slot);
  if (intoHand && state.turn === "reveal") {
    player.played.push(id);
    player.revealedCards.push(id);
    applyEffect(state, player, card.reveal, id);
  } else if (intoHand) player.hand.push(id);
  else player.discard.push(id);
  applyEffect(state, player, card.acquire);
  if (id === "538") {
    completeContracts(state, player, "spiceMustFlow");
    if (player.revealedCards.includes("43")) factions.forEach((faction, index) => {
      if (player.spies.includes("ABCD"[index])) advanceInfluence(state, player, faction);
    });
  }
}

/** Only called with a freshly enumerated action on the host's new state. */
export function playChoice(state: DuneState, player: Player, choice: Choice, manual = false) {
  if (state.tasks.length && !["playIntrigue","reenlist","buyCard","useTechnology"].includes(choice.type)) {
    resolveTask(state, player, choice);
    return;
  }
  switch (choice.type) {
    case "chooseLeader": {
      player.leader = choice.card!;
      removeOne(state.leaders, player.leader);
      if (player.leader === "187") {
        state.twistedIntrigueDeck = randomSource(state).shuffle(twistedIntrigues.map(card => card.id));
      }
      if (player.leader === "188") state.spiceBonus.tueksSietch = 0;
      if (player.leader === "197") removeOne(player.deck, "diplomacy");
      if (player.leader === "186") {
        removeOne(player.deck, "signetRing");
        player.water = 0;
        player.navigation = { candidates: randomSource(state).shuffle(navigationCards.map(card => card.id)).slice(0, 5), course: [] };
        state.tasks.push({ type: "plotCourse", count: 1 });
      }
      if (player.leader === "202") {
        for (const id of ["502", "503"]) {
          if (!removeOne(state.contractDeck, id)) {
            if (!state.contracts.includes(id)) throw new Error("Missing Sardaukar contract during draft");
            replenish(state.contracts, state.contractDeck, id);
          }
          player.personalContracts.push(id);
        }
      }
      applyEffect(state, player, cardById(player.leader).acquire, player.leader);
      break;
    }
    case "sendAgent": sendAgent(state, player, choice, manual); break;
    case "reveal": reveal(state, player, manual); break;
    case "skipTurn":
      removeOne(player.hand, "107");
      player.played.push("107");
      drawCards(state, player, 1);
      advanceTurn(state, player);
      break;
    case "pass": advanceTurn(state, player); break;
    case "playIntrigue": {
      const card = cardById(choice.card!);
      const timing = state.phase === "endgame" ? "endgame" : state.phase === "combat" ? "combat" : "agent";
      removeOne(player.intrigues, card.id);
      if (isTwistedIntrigue(card.id)) {
        state.twistedIntrigueDiscard.push(card.id);
        resolveTwisted(state, player, choice);
        if (card.id === "twistedWithdrawn") advanceTurn(state, player);
        if (state.phase === "combat") state.passes = 0;
        break;
      }
      if (card.id === "137" || choice.variant === "breach") state.shieldWall = false;
      if (choice.effect) {
        switch (choice.variant) {
          case "withdraw": retreatTroops(state, player, choice.value!, choice.retreatCommanders); break;
          case "discard": discardCard(state, player, choice.target!); break;
          case "invitation": player.invitation = true; break;
          case "ignoreThreshold": player.ignoreThreshold = true; break;
          case "honorGuard": player.honorGuard = true; break;
          case "trashDiscard":
            player.discard.splice(choice.slot!, 1);
            onTrash(state, player, choice.target!);
            break;
          case "bank": state.tasks.unshift({ type: "contract", count: 1, source: "bank" }); break;
          case "orders": {
            const posts = board[state.lastLocation!].posts;
            const index = state.players.indexOf(player);
            for (let offset = 1; offset < state.players.length; offset++) {
              const rival = state.players[(index + offset) % state.players.length];
              for (const post of rival.spies) if (posts.includes(post))
                state.tasks.push({ type: "spy", count: 1, source: "move", owner: rival.id, excluded: post });
            }
            state.tasks.push({ type: "spy", count: 1, source: "cover" });
            break;
          }
          case "flip":
            for (const symbol of choice.target!) removeOne(player.symbols, symbol);
            break;
          case "acquire": buy(state, player, choice.target!, choice.slot, true, card.id === "148" && player.sandworms > 0); break;
          case "recall":
            for (const post of choice.target!) removeOne(player.spies, post);
            player.recalledSpy = true;
            if (card.id === "136") state.shieldWall = false;
            break;
        }
        applyEffect(state, player, choice.effect);
        if (choice.variant === "landsraad") state.tasks.at(-1)!.source = "landsraad";
        if (choice.variant === "transfer") state.tasks.at(-1)!.excluded = choice.target;
      } else if (choice.variant === "discount") {
        if (card.id === "118") discardCard(state, player, player.hand[choice.slot!]);
        else retreatTroops(state, player, choice.value!, choice.retreatCommanders);
        state.tasks.push({ type: "technology", count: 1, source: "discount" });
      } else if (card.id === "143") {
        const id = state.market[choice.slot!];
        player.heldMarket.push(id);
        replenish(state.market, state.imperiumDeck, id, choice.slot);
      } else if (choice.variant === "cunning") applyEffect(state, player, { spice: -1, draw: 1, trash: 1 });
      else if (card.id === "138") player.callToArms = true;
      else if (choice.variant !== "breach") applyEffect(state, player, card[timing], card.id);
      if (card.id === "139" || (card.id === "118" && !choice.variant)) state.tasks.at(-1)!.source = "distinct";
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
      player.newCommanders++;
      player.commanders++;
      player.recruitedCommander = true;
      player.solari -= commanderCost(player);
      if (player.technologies.includes("172")) applyEffect(state, player, { ability: "blades" });
      break;
    case "buyCard": buy(state, player, choice.card!, choice.slot); break;
  }
}

// A leader may claim a contract during setup. Finish that decision before changing seats.
export function finishDraftStep(state: DuneState, player: Player) {
  if (state.phase !== "leaders" || state.tasks.length) return;
  const position = state.players.indexOf(player);
  if (position === state.first) {
    const objectives = state.players.length === 3 ? ["●", "▲", "◆"] : ["●", "●", "▲", "▲"];
    const others = randomSource(state).shuffle(objectives.slice(1));
    state.players.forEach((seat, index) => {
      seat.objective = index === state.first ? objectives[0] : others.pop()!;
      seat.symbols = [seat.objective];
    });
    startRound(state);
  }
  else state.currentPlayerId = state.players[(position + state.players.length - 1) % state.players.length].id;
}
