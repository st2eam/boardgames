import { canSummon } from "./board";
import { text, type Effect } from "./catalog";
import { hasOtherSister, removeOne, retreatOptions, retreatTroops, onTrash } from "./effects";
import { cardById } from "./library";
import type { Choice, DuneState, Player } from "./state";

// Optional payments must name their exact source. Keep these choices on the
// host so hands, spies and discard piles can be checked again at resolution.
export function imperiumChoices(state: DuneState, player: Player, source: string): Choice[] | undefined {
  const moves: Choice[] = [];
  const add = (zh: string, en: string, effect: Effect, fields: Partial<Choice> = {}) =>
    moves.push({ type: "ability", label: text(zh, en), effect, ...fields });
  switch (source) {
    case "network": case "recallPair":
      if (player.spies.length >= 2) player.spies.forEach((post, index) => {
        if (source === "network") add("召回 " + post + " 拿阴谋", "Recall " + post + " for intrigue", { intrigue: 1 }, { target: post });
        else for (const second of player.spies.slice(index + 1)) {
          const pair = post + second;
          add("召回 " + pair + " 得3说服力", "Recall " + pair + " for 3 persuasion", { persuasion: 3 }, { target: pair });
        }
      });
      break;
    case "undercover":
      add("放置间谍", "Place spy", { spy: 1 });
      add("获得2剑", "Gain 2 swords", { swords: 2 });
      return moves;
    case "calculus": case "maneuver": {
      const attack = source === "calculus";
      const zone = attack ? player.played : player.hand;
      const self = attack ? "42" : "66";
      if (!attack && !player.played.includes(self)) break;
      for (const card of new Set(zone)) {
        if (!cardById(card).factions?.includes("emperor")) continue;
        if (attack && card === self && zone.filter(id => id === self).length < 2) continue;
        const name = cardById(card).name;
        add("销毁" + name.zh + (attack ? "得3剑" : "和本牌，影响力改为+2"),
          "Trash " + name.en + (attack ? " for 3 swords" : " and this card for double influence"),
          attack ? { swords: 3 } : {}, { card });
      }
      break;
    }
    case "smugglersHaven":
      if (player.spice >= 4) add("付4香料换1分", "4 spice for a point", { spice: -4, points: 1 });
      break;
    case "junction": case "branchingPath": {
      const guild = source === "junction";
      if (state.alliances[guild ? "guild" : "sisterhood"] !== player.id || (guild && player.spice < 2)) break;
      for (const card of new Set(player.intrigues)) {
        const name = cardById(card).name;
        add("销毁" + name.zh + (guild ? "并付2香料得1分" : "得阴谋和2香料"),
          "Trash " + name.en + (guild ? " and pay 2 spice for 1 point" : " for intrigue and 2 spice"),
          guild ? { spice: -2, points: 1 } : { intrigue: 1, spice: 2 }, { card });
      }
      break;
    }
    case "shishakli":
      for (const target of ["hand","discard","played"] as const) for (const card of new Set(player[target])) {
        const name = cardById(card).name;
        const zone = { hand: "手牌", discard: "弃牌", played: "场上" }[target];
        add("销毁" + zone + "「" + name.zh + "」摸1牌", "Trash " + name.en + " (" + target + ") to draw",
          { draw: 1 }, { card, target });
      }
      break;
    case "tactician": case "commandCenter":
      for (const option of retreatOptions(player, 2, 2)) {
        const swords = source === "tactician";
        add(option.label.zh + (swords ? "得4剑" : "得2说服力"), option.label.en + (swords ? " for 4 swords" : " for 2 persuasion"),
          swords ? { swords: 4 } : { persuasion: 2 }, { value: 2, retreatCommanders: option.retreatCommanders });
      }
      break;
    case "corrinth":
      if (player.solari >= 5) player.hand.forEach((card, index) => {
        for (const target of new Set(player.hand.slice(index + 1))) {
          const first = cardById(card).name;
          const second = cardById(target).name;
          add("付5索拉里并弃掉" + first.zh + "、" + second.zh + "得1分",
            "Pay 5 Solari and discard " + first.en + " and " + second.en + " for 1 point",
            { solari: -5, points: 1 }, { card, target });
        }
      });
      break;
    case "councilSeat":
      add("获得5索拉里", "Gain 5 Solari", { solari: 5 });
      if (!player.council && player.solari >= 5)
        add("付5索拉里入席", "Pay 5 Solari for Council", { solari: -5, persuasion: 2 }, { target: "seat" });
      return moves;
    case "desertPower":
      add("获得2说服力", "Gain 2 persuasion", { persuasion: 2 });
      if (player.hooks && player.water && canSummon(state, player))
        add("付1水召唤沙虫", "1 water for a worm", { water: -1, sandworm: 1 });
      return moves;
    case "price":
      [...state.market, ...state.reserve, ...player.heldMarket].forEach((card, slot) => {
        const face = cardById(card);
        const cost = Math.max(0, face.cost! - Number(slot >= state.market.length + state.reserve.length));
        if (player.solari >= cost) add(cost + "索拉里购入手牌 · " + face.name.zh,
          cost + " Solari to hand · " + face.name.en, { solari: -cost }, { card, slot });
      });
      break;
    case "futures":
      add("任选阵营影响力+1", "Advance one faction", { influence: 1 });
      add("征召2兵", "Recruit two troops", { troops: 2 });
      return moves;
    case "southernFaith":
      add("摸1张牌", "Draw a card", { draw: 1 });
      if (hasOtherSister(player)) add("姐妹会影响力+1", "Advance with Bene Gesserit", { sisterhood: 1 });
      return moves;
    default: return;
  }
  add("放弃本次机会", "Skip this opportunity", {}, { target: "skip" });
  return moves;
}

export function payImperiumCost(state: DuneState, player: Player, source: string, choice: Choice) {
  const { card, target } = choice;
  switch (source) {
    case "tactician": case "commandCenter":
      retreatTroops(state, player, 2, choice.retreatCommanders);
      break;
    case "network": case "recallPair":
      for (const post of target!) removeOne(player.spies, post);
      player.recalledSpy = true;
      break;
    case "junction": case "branchingPath":
      removeOne(player.intrigues, card!);
      break;
    case "councilSeat":
      if (target === "seat") player.council = true;
      break;
    case "shishakli": case "calculus": case "maneuver": {
      const zone = source === "maneuver" ? "hand" : source === "calculus" ? "played" : target as "hand" | "played" | "discard";
      if (removeOne(player[zone], card!)) onTrash(state, player, card!);
      if (source === "maneuver" && removeOne(player.played, "66")) onTrash(state, player, "66");
      break;
    }
  }
}
