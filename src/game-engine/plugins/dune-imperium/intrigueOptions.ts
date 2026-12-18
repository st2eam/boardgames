import { retreatOptions } from "./effects";
import { spyPairs } from "./abilities";
import { accessNames, factions, text, type Effect } from "./catalog";
import { cardById } from "./library";
import type { Choice, DuneState, Player } from "./state";

const matchingSymbols: Record<string, string> = { "157": "●", "158": "◆", "159": "▲" };

/** Enumerate complete costs on the host. Only the index comes back over the wire. */
export function intrigueOptions(state: DuneState, player: Player, id: string): Choice[] | undefined {
  const options: Choice[] = [];
  const card = cardById(id);
  const add = (zh: string, en: string, effect: Effect, extra: Partial<Choice> = {}) =>
    options.push({ type: "playIntrigue", card: id, effect, variant: "alternative",
      label: text(card.name.zh + " · " + zh, card.name.en + " · " + en), ...extra });
  const retreat = (min: number, max: number, effect: Effect) => {
    for (const { label, value, retreatCommanders } of retreatOptions(player, min, max))
      add(label.zh, label.en, effect, { variant: "withdraw", value, retreatCommanders });
  };
  const acquire = (effect: Effect) => {
    [...state.market, ...state.reserve].forEach((face, slot) => {
      const target = cardById(face);
      if (target.cost! <= 3) add("获得" + target.name.zh, "Acquire " + target.name.en, effect, { variant: "acquire", slot, target: face });
    });
  };
  if (state.phase === "endgame" && id === "115") {
    player.symbols.forEach((first, index) => {
      for (const second of player.symbols.slice(index + 1)) {
        const pair = first + second;
        add("翻面 " + pair, "Flip " + pair, { points: 1 }, { variant: "flip", target: pair });
      }
    });
    return options;
  }
  if (state.phase === "endgame" && matchingSymbols[id]) {
    for (const symbol of [matchingSymbols[id], "★"]) {
      if (player.symbols.includes(symbol)) add("翻面 " + symbol, "Flip " + symbol, { points: 1 }, { variant: "flip", target: symbol });
    }
    return options;
  }
  if (state.phase === "combat") {
    switch (id) {
      case "119": {
        const swords = 1 + factions.filter(key => player.influence[key] >= 2).length;
        add(swords + "剑", swords + " swords", { swords });
        break;
      }
      case "124":
        player.discard.forEach((face, slot) => {
          const target = cardById(face);
          if (target.cost) add("销毁" + target.name.zh + "得4剑", "Trash " + target.name.en + " for 4 swords",
            { swords: 4 }, { variant: "trashDiscard", target: face, slot });
        });
        break;
      case "125":
        add("3剑", "3 swords", { swords: 3 });
        retreat(1, 1, { trash: 1 });
        break;
      case "126": retreat(3, 3, { influence: 1 }); break;
      case "146": retreat(1, 2, { spy: 1 }); break;
      case "449": retreat(1, 2, { contract: 1 }); break;
      case "149":
        add("2剑", "2 swords", { swords: 2 });
        for (const post of player.spies) add("召回" + post + "得5剑", "Recall " + post + " for 5 swords", { swords: 5 }, { variant: "recall", target: post });
        break;
      case "150":
        if (player.spice >= 3) add("3香料换6剑", "3 spice for 6 swords", { spice: -3, swords: 6 });
        retreat(3, 3, { spice: 3 });
        break;
      case "152":
        acquire({ swords: 2 });
        if (!options.length) add("2剑", "2 swords", { swords: 2 });
        break;
      case "153":
        for (const pair of spyPairs(player)) add("召回" + pair + "得7剑", "Recall " + pair + " for 7 swords", { swords: 7 }, { variant: "recall", target: pair });
        break;
      case "155":
        add("2剑", "2 swords", { swords: 2 });
        retreat(0, player.deployed + player.deployedCommanders, {});
        break;
      case "156":
        add("1剑", "1 sword", { swords: 1 });
        for (const faction of factions) if (player.influence[faction])
          add(accessNames[faction].zh + " −1，获得5剑", accessNames[faction].en + " −1 for 5 swords", { [faction]: -1, swords: 5 });
        break;
      default: return;
    }
    return options;
  }
  if (state.phase !== "actions") return;
  switch (id) {
    case "111":
      if (player.deployedThisTurn >= 3 && state.contractDeck.length) add("翻开至多3份契约，选择1份", "Choose 1 of up to 3 contracts", {}, { variant: "bank" });
      break;
    case "113":
      add("摸1张牌", "Draw 1", { draw: 1 });
      if (state.turn === "choose") add("本回合可派往皇帝格", "Gain Emperor access", {}, { variant: "invitation" });
      break;
    case "114":
      if (state.turn === "agent" && state.lastLocation) add("调离对手间谍并放置间谍", "Move rival spies and place a spy", {}, { variant: "orders" });
      break;
    case "116":
      add("征召1名士兵，本回合征召指挥官少付1索拉里", "Recruit 1 troop. Pay 1 less Solari per commander this turn", { troops: 1 }, { variant: "honorGuard" });
      break;
    case "117":
      for (const post of player.spies) add("召回" + post + " 的间谍，摸1张牌并可销毁1张牌", "Recall " + post + " to draw 1 card. You may trash 1 card", { trash: 1, draw: 1 }, { variant: "recall", target: post });
      if (state.turn === "choose") add("忽略影响力门槛", "Ignore influence requirements", {}, { variant: "ignoreThreshold" });
      break;
    case "121":
      player.hand.forEach((face, slot) => add("弃第" + (slot + 1) + "张手牌换水", "Discard #" + (slot + 1) + " for water", { water: 1 }, { variant: "discard", slot, target: face }));
      break;
    case "122":
      add("获得2索拉里", "Gain 2 Solari", { solari: 2 });
      if (player.deployedCommanders) add("获得2香料", "Gain 2 spice", { spice: 2 });
      break;
    case "123":
      if (player.solari) add("付1索拉里放置间谍", "1 Solari to place spy", { solari: -1, spy: 1 });
      for (const post of player.spies) add("召回" + post + "的间谍，征召2名士兵", "Recall the spy at " + post + " to recruit 2 troops", { troops: 2 }, { variant: "recall", target: post });
      break;
    case "127":
      player.hand.forEach((face, slot) => {
        for (const faction of ["sisterhood","fremen"] as const)
          add("弃第" + (slot + 1) + "张手牌 · " + accessNames[faction].zh, "Discard #" + (slot + 1) + " · " + accessNames[faction].en,
            { [faction]: 1 }, { variant: "discard", slot, target: face });
      });
      break;
    case "130": {
      const water = player.influence.fremen >= 3 && player.water >= 3;
      if (player.spice >= 5) add("5香料换1胜利点", "5 spice for 1 VP", { spice: -5, points: 1 });
      if (water) add("3水换1胜利点", "3 water for 1 VP", { water: -3, points: 1 });
      if (water && player.spice >= 5) add("5香料和3水换2胜利点", "5 spice and 3 water for 2 VP", { spice: -5, water: -3, points: 2 });
      break;
    }
    case "134":
      if (player.solari < 2) break;
      factions.forEach((first, index) => {
        for (const second of factions.slice(index)) {
          if (!player.influence[first] || player.influence[second] < (first === second ? 2 : 1)) continue;
          const cost = first === second ? { [first]: -2 } : { [first]: -1, [second]: -1 };
          const loss = first === second
            ? text(accessNames[first].zh + "影响力 −2", accessNames[first].en + " influence −2")
            : text(accessNames[first].zh + "、" + accessNames[second].zh + "影响力各 −1",
              accessNames[first].en + " and " + accessNames[second].en + " influence −1 each");
          add(loss.zh + "，支付2索拉里获得1胜利点", loss.en + ", pay 2 Solari for 1 VP",
            { ...cost, solari: -2, points: 1 });
        }
      });
      break;
    case "124": case "135":
      for (const faction of factions) if (player.influence[faction])
        add(accessNames[faction].zh + "影响力 −1，另一阵营影响力 +1", accessNames[faction].en + " influence −1, another faction +1", { [faction]: -1, influence: 1 }, { variant: "transfer", target: faction });
      if (id === "135" && player.spice >= 3) add("支付3香料提升1点影响力", "Pay 3 spice for 1 influence", { spice: -3, influence: 1 });
      break;
    case "136":
      add("放置兰兹拉德间谍", "Place Landsraad spy", { spy: 1 }, { variant: "landsraad" });
      for (const post of player.spies)
        add("召回" + post + "，摧毁盾墙并获得2香料", "Recall " + post + ", breach the Shield Wall and gain 2 spice", { spice: 2 }, { variant: "recall", target: post });
      break;
    case "140":
      if (player.solari) for (const faction of ["emperor","guild"] as const)
        add("付1索拉里 · " + accessNames[faction].zh, "1 Solari · " + accessNames[faction].en, { solari: -1, [faction]: 1 });
      break;
    case "145":
      if (player.spice >= 2) add("2香料换5索拉里", "2 spice for 5 Solari", { spice: -2, solari: 5 });
      if (player.solari >= 5) add("5索拉里换5香料", "5 Solari for 5 spice", { solari: -5, spice: 5 });
      break;
    case "148": acquire({}); break;
    case "448":
      for (const faction of factions) if (player.influence[faction])
        add(accessNames[faction].zh + " −1，获得4索拉里", accessNames[faction].en + " −1 for 4 Solari", { [faction]: -1, solari: 4 });
      break;
    default: return;
  }
  return options;
}
