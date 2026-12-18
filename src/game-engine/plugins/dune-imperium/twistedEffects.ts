import { troopPayments, troopZones, loseTroops } from "./troops";
import { discardCard } from "./abilities";
import { accessNames, factions, text, type Effect, type Text } from "./catalog";
import { applyEffect, onTrash, removeOne } from "./effects";
import { cardById } from "./library";
import type { Choice, DuneState, Player } from "./state";
import { isTwistedIntrigue } from "./twistedIntrigues";

export function twistedOptions(state: DuneState, player: Player, id: string): Choice[] {
  const options: Choice[] = [];
  const name = cardById(id).name;
  function add(label: Text, effect: Effect, extra: Partial<Choice> = {}) {
    options.push({ type: "playIntrigue", card: id, effect, ...extra,
      label: text(name.zh + " · " + label.zh, name.en + " · " + label.en) });
  }
  function sacrifice(cost: number, benefit: Text, effect: Effect) {
    for (const losses of troopPayments(player, cost, id === "twistedShrewd")) {
      const payment = (language: keyof Text) => (Object.keys(losses) as (keyof typeof troopZones)[])
        .map(zone => losses[zone] + " " + troopZones[zone][language]).join(" + ");
      add(text("损失 " + payment("zh") + " → " + benefit.zh, "Lose " + payment("en") + " → " + benefit.en), effect, { losses });
    }
  }
  if (state.phase === "combat") {
    if (id === "twistedControlled") add(text("获得1剑", "Gain 1 sword"), { swords: 1 });
    if (id === "twistedShrewd") sacrifice(1, text("1香料", "1 spice"), { spice: 1 });
    if (id === "twistedSinister") sacrifice(2, text("1阴谋和1索拉里", "1 intrigue and 1 Solari"), { intrigue: 1, solari: 1 });
    return options;
  }
  if (state.phase !== "actions") return options;
  switch (id) {
    case "twistedAmbitious":
      for (const faction of factions) {
        if (state.players.some(other => other.influence[faction] > player.influence[faction])) {
          const factionName = accessNames[faction];
          sacrifice(3, text(factionName.zh + " +1", factionName.en + " +1"), { [faction]: 1 });
        }
      }
      break;
    case "twistedCalculating": {
      const solari = [player.deployed, player.deployedCommanders, player.sandworms, player.battleAgent].filter(Boolean).length;
      if (solari) add(text("获得" + solari + "索拉里", "Gain " + solari + " Solari"), { solari });
      break;
    }
    case "twistedControlled":
      if (player.deck.length) add(text("查看牌库顶牌", "Inspect top card"), {}, { variant: "inspectTop" });
      break;
    case "twistedDevious":
      for (const target of new Set(player.hand)) {
        const face = cardById(target).name;
        add(text("销毁" + face.zh, "Trash " + face.en), {}, { variant: "trashHand", target });
      }
      if (!player.noDeployment && (player.garrison > player.protectedTroops || player.commanders)) {
        add(text("从军营部署至多2名士兵", "Deploy up to 2 troops"), {}, { variant: "deployGarrison" });
      }
      break;
    case "twistedDiscerning":
      for (const target of new Set(player.hand)) {
        const face = cardById(target).name;
        add(text("弃掉" + face.zh + "摸1张牌", "Discard " + face.en + " to draw 1"), { draw: 1 }, { variant: "discard", target });
      }
      if (Object.values(state.alliances).includes(player.id)) add(text("同盟 · 摸1张牌", "Alliance · Draw 1"), { draw: 1 });
      break;
    case "twistedInsidious":
    case "twistedUnnatural":
      for (const target of new Set(player.intrigues)) {
        if (target === id) continue;
        const face = cardById(target).name;
        const regular = !isTwistedIntrigue(target);
        if (id === "twistedUnnatural") {
          add(text("销毁" + face.zh + "换1张阴谋" + (regular ? "并征召1名士兵" : ""),
            "Trash " + face.en + " for 1 intrigue" + (regular ? " and 1 troop" : "")),
          { intrigue: 1, troops: Number(regular) }, { target });
        } else {
          const spice = regular ? 2 : 1;
          state.players.forEach((other, slot) => {
            if (other !== player) add(text("给" + other.name + "「" + face.zh + "」得" + spice + "香料",
              "Give " + face.en + " to " + other.name + " for " + spice + " spice"), { spice }, { target, slot });
          });
        }
      }
      break;
    case "twistedResourceful":
      if (state.turn === "choose" && player.agents && player.hand.length) {
        add(text("增加兰兹拉德、城市和香料贸易图标", "Add Landsraad, city and spice trade access"), {});
      }
      break;
    case "twistedSadistic": sacrifice(1, text("摸1张牌", "Draw 1"), { draw: 1 }); break;
    case "twistedWithdrawn":
      if (state.turn === "choose" && !state.turnStarted && !state.tasks.length) {
        add(text("跳过本回合", "Pass this turn"), {});
      }
      break;
  }
  return options;
}

export function resolveTwisted(state: DuneState, player: Player, choice: Choice) {
  if (choice.losses) loseTroops(state, player, choice.losses);
  switch (choice.card) {
    case "twistedControlled":
      if (choice.variant === "inspectTop") state.tasks.unshift({ type: "ability", source: "inspectTop", count: 1 });
      break;
    case "twistedDevious":
      if (choice.variant === "deployGarrison") state.tasks.unshift({ type: "deploy", count: 2, source: "twistedDevious" });
      else {
        removeOne(player.hand, choice.target!);
        onTrash(state, player, choice.target!);
      }
      break;
    case "twistedDiscerning":
      if (choice.target) discardCard(state, player, choice.target);
      break;
    case "twistedInsidious":
      removeOne(player.intrigues, choice.target!);
      state.players[choice.slot!].intrigues.push(choice.target!);
      break;
    case "twistedUnnatural": removeOne(player.intrigues, choice.target!); break;
    case "twistedResourceful": player.extraAccess = true; break;
  }
  applyEffect(state, player, choice.effect);
}
