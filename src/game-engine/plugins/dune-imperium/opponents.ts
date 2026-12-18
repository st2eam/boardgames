import type { AiSeat } from "@/game-engine/ai";
import { board } from "./board";
import { factions, type Effect, type Faction } from "./catalog";
import { cardById } from "./library";
import { duneAction } from "./rules";
import type { Choice, DuneView, PublicPlayer } from "./state";

function evaluate(effect: Effect | undefined, player: PublicPlayer): number {
  if (!effect) return 0;
  const total = (effect.points ?? 0) * 18 + (effect.persuasion ?? 0) * 1.7 +
    (effect.water ?? 0) * (player.water ? 2 : 3.3) + (effect.spice ?? 0) * 1.6 +
    (effect.solari ?? 0) * (player.swordmaster ? 0.65 : 1.15) +
    (effect.troops ?? 0) * (player.garrison >= 5 ? 0.5 : 1.5) + (effect.intrigue ?? 0) * 3 +
    (effect.draw ?? 0) * 2 + (effect.spy ?? 0) * 2 + (effect.deploy ?? 0) + (effect.swords ?? 0) +
    (effect.contract ?? 0) * 2.5 + (effect.recall ?? 0) * 4 + (effect.sandworm ?? 0) * 8 +
    (effect.influence ?? 0) * 4 + Number(!!effect.signet) * 2 + evaluate(effect.bonus, player) * 0.45;
  return effect.condition ? total * 0.65 : total;
}

function influenceValue(player: PublicPlayer, faction: Faction, view: DuneView) {
  const level = player.influence[faction];
  const holder = view.players.find(other => other.id === view.alliances[faction]);
  if (level === 6) return 0;
  if (level === 1 || (level >= 3 && (!holder || (holder !== player && level >= holder.influence[faction])))) return 12;
  if (level === 3) return 6;
  return level === 0 ? 4 : 2;
}

function score(choice: Choice, player: PublicPlayer, view: DuneView) {
  const card = choice.card ? cardById(choice.card) : undefined;
  const rivals = view.players.filter(other => other.id !== player.id);
  const opposition = Math.max(...rivals.map(other => other.strength));
  const pressure = Math.max(...rivals.map(other => other.points)) >= 8 || view.round >= 8;
  switch (choice.type) {
    case "plotCourse": {
      const slot = (view.navigation?.course.length ?? 0) + 1;
      if (choice.card === "navigation4") return slot === 1 ? 12 : 1;
      if (choice.card === "navigation3") return slot === 4 ? 10 : 0;
      if (choice.card === "navigation8") return 6;
      if (choice.card === "navigation9") return slot >= 3 ? 8 : 2;
      return 3;
    }
    case "undoCourse": return -100;
    case "confirmCourse": return 10;
    case "navigate":
      if (choice.variant === "decline") return 0;
      if (choice.variant === "acquire") return 15;
      if (choice.card === "navigation5") return cardById(choice.target!).cost ? -2 : 2;
      if (choice.card === "navigation10") return player.influence[choice.target as Faction] === 2 && view.navigation?.course.length ? 3 : -1;
      return evaluate(choice.effect, player);
    case "sendAgent": {
      const space = board[choice.location!];
      if (space.id === "swordmaster") return 40;
      if (space.id === "highCouncil" && !player.council && !pressure) return 22;
      const influence = factions.find(id => space.access === id);
      let score = evaluate(space.effect, player) + evaluate(card?.agent, player) - 0.8 * evaluate(card?.reveal, player);
      if (influence) score += influenceValue(player, influence, view);
      if (space.combat && player.garrison && player.strength <= opposition) score += pressure ? 8 : 4;
      if (space.id === "sietchTabr" && !player.hooks) score += 5;
      if (player.contracts.some(id => cardById(id).location === space.id)) score += 6;
      if (view.commanders.includes(space.id) && player.solari >= 2) score += 3;
      if (choice.variant === "worms") score += 10;
      if (choice.variant === "breach" && player.hooks) score += 2;
      if (choice.variant === "refine" && !player.swordmaster) score += 2;
      if (space.id === "tueksSietch") {
        if (choice.variant === "draw") score += player.agents > 1 ? 0.7 : -0.5;
        if (player.leader === "188") score += 1;
        else if (rivals.some(other => other.leader === "188")) score -= 1.4;
      }
      if (choice.intelligence) score += 1.5;
      if (choice.target && !view.occupants[space.id]?.length) score += 1.5;
      return score + 1.4 * (view.spiceBonus[space.id] ?? 0);
    }
    case "chooseLeader": return evaluate(card?.agent, player) + evaluate(card?.passive, player) + 0.4 * evaluate(card?.acquire, player);
    case "buyCard": {
      if (card?.id === "538") return 45;
      const synergy = card?.access?.some(icon => view.hand.some(id => cardById(id).access?.includes(icon))) ? 1 : 0;
      const power = evaluate(card?.reveal, player) + evaluate(card?.agent, player) + (card?.cost ?? 0) * 0.5;
      return evaluate(card?.acquire, player) + (pressure ? 0.3 : 1) * power + synergy;
    }
    case "deploy": {
      const amount = choice.value! + Number(choice.target);
      const target = Math.max(0, Math.ceil((opposition + 1 - player.strength) / 2));
      const desired = pressure ? target + 3 : target + 1;
      return Math.min(desired, amount) * 2 - Math.max(0, amount - desired) + Number(choice.target) * 1.6;
    }
    case "playIntrigue": {
      if (view.phase === "endgame") return 40;
      const effect = choice.effect ?? card?.[view.phase === "combat" ? "combat" : "agent"];
      if (choice.losses) {
        const fighting = (choice.losses.deployed ?? 0) + (choice.losses.deployedCommanders ?? 0);
        const cost = fighting * (player.strength > opposition ? 3 : 1) +
          (choice.losses.garrison ?? 0) + (choice.losses.commanders ?? 0) * 2;
        const faction = factions.find(key => effect?.[key]);
        return (faction ? influenceValue(player, faction, view) : evaluate(effect, player)) - cost;
      }
      if (choice.variant === "trashHand") return cardById(choice.target!).cost ? -1 : 2;
      if (choice.variant === "deployGarrison") return player.strength <= opposition ? 5 : 1;
      if (view.phase === "combat") return player.strength > opposition + 2 ? -1 : 10 + evaluate(effect, player) -
        (choice.variant === "withdraw" ? 2 * choice.value! : 0);
      return 4 + evaluate(effect, player);
    }
    case "influence": return influenceValue(player, choice.target as Faction, view);
    case "technology": return 3 + evaluate(card?.acquire, player) + evaluate(card?.passive, player) + evaluate(card?.round, player);
    case "contract": return evaluate(card?.acquire, player) + (card?.location ? 0 : 4);
    case "skill": return 1 + evaluate(card?.combat, player) + evaluate(card?.reveal, player);
    case "commander": case "reenlist": case "useTechnology": return 5;
    case "trash": return card?.id === "dagger" || card?.id === "duneTheDesertPlanet" ? 4 : -1;
    case "spy": return Object.values(board).filter(place => place.posts.includes(choice.target!)).length;
    case "recall": return choice.location === "assemblyHall" ? 0 : 2;
    case "ability":
      if (choice.target === "skip") return 0;
      if (choice.target === "destroy") return -5;
      return choice.effect ? evaluate(choice.effect, player) : 1;
    case "defend": return 4;
    case "mobilize": return player.strength <= opposition + 2 ? 3 : 0;
    case "retreat": return player.strength > opposition + 2 ? 2 : -1;
    case "discard": return (card?.id === "60" || card?.id === "92" ? 4 : 0) - evaluate(card?.reveal, player);
    case "reveal": return -0.5;
    default: return 0;
  }
}

/** Looks exclusively at the same projected view that a human seat receives. */
export function chooseDuneAction(view: DuneView, id: string) {
  const player = view.players.find(seat => seat.id === id);
  if (!player || !view.legal.length || view.currentPlayerId !== id) throw new Error("No legal move for this seat");
  let best = -Infinity;
  let index = 0;
  for (let i = 0; i < view.legal.length; i++) {
    const value = score(view.legal[i], player, view);
    if (value > best) { index = i; best = value; }
  }
  return duneAction(view.step, id, view.legal, index, false);
}

export function createDuneSeat(id: string): AiSeat {
  return { id, async think(view) { return { action: chooseDuneAction(view as DuneView, id) }; } };
}
