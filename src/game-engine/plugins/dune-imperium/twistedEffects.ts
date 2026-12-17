import { discardCard } from "./abilities";
import { accessNames, factions, text, type Effect, type Text } from "./catalog";
import { advanceTactics, applyEffect, onTrash, removeOne } from "./effects";
import { cardById } from "./library";
import type { Choice, DuneState, Player } from "./state";
import { isTwistedIntrigue } from "./twistedIntrigues";

type Losses = NonNullable<Choice["losses"]>;
const sources = {
  garrison: text("驻军", "garrison troops"),
  deployed: text("参战士兵", "fighting troops"),
  commanders: text("驻军指挥官", "garrison commanders"),
  deployedCommanders: text("参战指挥官", "fighting commanders"),
};

// Exact payments only. A commander is a troop, a worm or agent is not.
function payments(player: Player, cost: number, conflictOnly: boolean) {
  const options: Losses[] = [];
  const zones = Object.keys(sources) as (keyof Losses)[];
  function visit(index: number, remaining: number, losses: Losses) {
    if (!remaining) {
      options.push(losses);
      return;
    }
    const zone = zones[index];
    if (!zone) return;
    visit(index + 1, remaining, losses);
    if (conflictOnly && (zone === "garrison" || zone === "commanders")) return;
    for (let count = 1; count <= Math.min(player[zone], remaining); count++) {
      visit(index + 1, remaining - count, { ...losses, [zone]: count });
    }
  }
  visit(0, cost, {});
  return options;
}

export function twistedOptions(state: DuneState, player: Player, id: string): Choice[] {
  const options: Choice[] = [];
  const name = cardById(id).name;
  function add(label: Text, effect: Effect, extra: Partial<Choice> = {}) {
    options.push({ type: "playIntrigue", card: id, effect, ...extra,
      label: text(name.zh + " · " + label.zh, name.en + " · " + label.en) });
  }
  function sacrifice(cost: number, benefit: Text, effect: Effect) {
    for (const losses of payments(player, cost, id === "twistedShrewd")) {
      const payment = (language: keyof Text) => (Object.keys(losses) as (keyof Losses)[])
        .map(zone => losses[zone] + " " + sources[zone][language]).join(" + ");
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
        add(text("从军营部署至多2兵", "Deploy up to 2 troops"), {}, { variant: "deployGarrison" });
      }
      break;
    case "twistedDiscerning":
      for (const target of new Set(player.hand)) {
        const face = cardById(target).name;
        add(text("弃掉" + face.zh + "摸1牌", "Discard " + face.en + " to draw 1"), { draw: 1 }, { variant: "discard", target });
      }
      if (Object.values(state.alliances).includes(player.id)) add(text("同盟 · 摸1牌", "Alliance · Draw 1"), { draw: 1 });
      break;
    case "twistedInsidious":
    case "twistedUnnatural":
      for (const target of new Set(player.intrigues)) {
        if (target === id) continue;
        const face = cardById(target).name;
        const regular = !isTwistedIntrigue(target);
        if (id === "twistedUnnatural") {
          add(text("销毁" + face.zh + "换阴谋" + (regular ? "并征1兵" : ""),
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
    case "twistedSadistic": sacrifice(1, text("摸1牌", "Draw 1"), { draw: 1 }); break;
    case "twistedWithdrawn":
      if (state.turn === "choose" && !state.turnStarted && !state.tasks.length) {
        add(text("跳过本回合", "Pass this turn"), {});
      }
      break;
  }
  return options;
}

function loseTroops(state: DuneState, player: Player, losses: Losses) {
  const { garrison = 0, deployed = 0, commanders = 0, deployedCommanders = 0 } = losses;
  player.garrison -= garrison;
  player.deployed -= deployed;
  player.commanders -= commanders;
  player.deployedCommanders -= deployedCommanders;
  player.reserveCommanders += commanders + deployedCommanders;
  // Spend non-deployable troops first and preserve new recruits where possible.
  player.protectedTroops = Math.max(0, player.protectedTroops - garrison);
  player.recruited = Math.min(player.recruited, player.garrison - player.protectedTroops);
  player.newCommanders = Math.min(player.newCommanders, player.commanders);
  if (!player.deployedCommanders && player.commanderSwords) {
    player.swords -= player.commanderSwords;
    delete player.commanderSwords;
  }
  if (deployed || deployedCommanders) advanceTactics(state, player, deployed + deployedCommanders);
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
