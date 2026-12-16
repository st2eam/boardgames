import { startingDeck, reserveCards, imperiumCards, intrigueCards } from "./cards";
import { leaders } from "./leaders";
import { commanderSkills, contracts, technologies } from "./expansions";
import { accessNames, text, type Card, type Condition, type Effect, type Text } from "./catalog";

const catalog = new Map([...startingDeck, ...reserveCards, ...imperiumCards, ...intrigueCards,
  ...leaders, ...commanderSkills, ...contracts, ...technologies].map(card => [card.id, card]));

export function cardById(id: string): Card {
  const entry = catalog.get(id);
  if (!entry) throw new Error("Unknown card " + id);
  return entry;
}

const illustrations = ["convincingArgument", "dagger", "diplomacy", "duneTheDesertPlanet",
  "reconnaissance", "seekAllies", "signetRing"];

export function starterPosition(card: Card) {
  const index = illustrations.indexOf(card.id);
  return index < 0 ? undefined : (index % 3) * 50 + "% " + Math.floor(index / 3) * 50 + "%";
}

export function imageForCard(card: Card) {
  if (starterPosition(card)) return "/boardgames/images/game-engine/dune-imperium/starters.webp";
  if (/^\d+$/.test(card.id)) return "/boardgames/images/tier-lists/dune-imperium/" + card.id + ".webp";
}

const conditions: Record<Condition, Text> = {
  emperor: text("皇帝≥2", "Emperor ≥2"), guild: text("公会≥2", "Guild ≥2"),
  sisterhood: text("姐妹会≥2", "Bene Gesserit ≥2"), fremen: text("弗雷曼≥2", "Fremen ≥2"),
  unit: text("有参战单位", "In combat"), alliance: text("拥有同盟", "With alliance"),
  maker: text("采香料地点", "Maker space"), spy: text("已召回间谍", "Spy recalled"),
  council: text("有议席", "Council seat"), command: text("说服力≥6", "Persuasion ≥6"),
  contract: text("已完成契约", "Completed contract"), sandworm: text("有参战沙虫", "Worm in combat"),
  commander: text("有参战指挥官", "Commander in combat"), technology: text("有技术", "Own tech"),
  fourContracts: text("完成4份契约", "4 contracts fulfilled"), twoContracts: text("完成2份契约", "2 contracts fulfilled"),
  threeWater: text("水≥3", "Water ≥3"), threeTechnology: text("技术≥3", "3+ techs"),
  spiceMustFlowPair: text("持有2张香料永流传", "2 copies of The Spice Must Flow"),
  twoSpies: text("版图间谍≥2", "2 spies placed"), threeUnits: text("参战单位≥3", "3 units in combat"),
  sixStrength: text("战力≥6", "Strength ≥6"),
};
const items = {
  ...accessNames, spice: text("香料", "spice"), solari: text("索拉里", "Solari"),
  water: text("水", "water"), troops: text("兵", "troops"), draw: text("摸牌", "draw"),
  intrigue: text("阴谋", "intrigue"), persuasion: text("说服力", "persuasion"), swords: text("剑", "swords"),
  points: text("分", "points"), spy: text("间谍", "spy"), contract: text("契约", "contract"),
  deploy: text("部署", "deploy"), sandworm: text("沙虫", "worm"), trash: text("精简", "trash"),
  influence: text("任选影响力", "influence"), recall: text("召回特工", "recall agent"),
  trashSelf: text("销毁本牌", "trash this card"), signet: text("触发印戒", "use signet")
};
export function describeEffect(effect: Effect, locale: string): string {
  const lang = locale === "zh" ? "zh" : "en";
  const output: string[] = [];
  for (const key of Object.keys(items) as (keyof typeof items)[]) {
    if (!(key in effect)) continue;
    const value = effect[key as keyof Effect];
    if (!value) continue;
    output.push(items[key][lang] + (typeof value === "number" ? (value > 0 ? " +" : " ") + value : ""));
  }
  const prefix = effect.condition ? "[" + conditions[effect.condition][lang] + "] " : "";
  if (effect.bonus) output.push(describeEffect(effect.bonus, locale));
  return prefix + output.join(" · ");
}

const timings = {
  acquire: text("获得", "Acquire"), agent: text("行动", "Action"), reveal: text("揭示", "Reveal"),
  passive: text("每次揭示", "Each reveal"), combat: text("冲突", "Combat"),
  endgame: text("终局", "Endgame"), round: text("每轮可用", "Once per round"),
};
export function describeCard(card: Card, locale: string) {
  const lang = locale === "zh" ? "zh" : "en";
  const output = card.access?.length ? [card.access.map(key => accessNames[key][lang]).join(" / ")] : [];
  for (const key of Object.keys(timings) as (keyof typeof timings)[]) {
    const effect = card[key];
    if (!effect) continue;
    const title = key === "agent" && leaders.some(item => item.id === card.id) ? text("印戒", "Signet") : timings[key];
    output.push(title[lang] + " · " + describeEffect(effect, locale));
  }
  return output.join("  /  ");
}
