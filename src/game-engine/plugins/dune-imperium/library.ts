import { startingDeck, reserveCards, imperiumCards, intrigueCards } from "./cards";
import { navigationCards } from "./navigationCards";
import { twistedIntrigues } from "./twistedIntrigues";
import { leaders, reverendMother } from "./leaders";
import { commanderSkills, contracts, technologies } from "./expansions";
import { accessNames, text, type Card, type Condition, type Effect, type Text } from "./catalog";

const catalog = new Map([...startingDeck, ...reserveCards, ...imperiumCards, ...intrigueCards,
  ...navigationCards, ...twistedIntrigues, reverendMother, ...leaders, ...commanderSkills, ...contracts, ...technologies].map(card => [card.id, card]));

export function cardById(id: string): Card {
  const entry = catalog.get(id);
  if (!entry) throw new Error("Unknown card " + id);
  return entry;
}

const starterFiles = new Map(startingDeck.map(card => [
  card.id, card.id.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase()) + ".png",
]));

export function imageForCard(card: Card) {
  const file = starterFiles.get(card.id);
  if (file) return "/boardgames/images/game-engine/dune-imperium/starter-cards/" + file;
  if (/^\d+$/.test(card.id)) return "/boardgames/images/tier-lists/dune-imperium/" + card.id + ".webp";
}

const conditions: Record<Condition, Text> = {
  emperorThree: text("皇帝影响力≥3", "Emperor influence ≥3"), enemyWorm: text("对手有沙虫参战", "An opponent has a sandworm in combat"),
  landsraadAgent: text("你的特工在兰兹拉德", "You have an agent on a Landsraad space"),
  fourGarrison: text("驻军至少有4个单位", "At least 4 units in your garrison"), completedThisTurn: text("本回合完成契约", "Fulfilled a contract this turn"),
  guildThree: text("宇航公会影响力≥3", "Guild influence ≥3"), sisterhoodThree: text("姐妹会影响力≥3", "Bene Gesserit influence ≥3"),
  rivalAlliance: text("你在某阵营的影响力≥4，且对手持有该阵营的同盟", "You have at least 4 influence with a faction allied to an opponent"),
  deployedThree: text("本回合已部署至少3个单位", "You deployed at least 3 units this turn"), gainedSpice: text("本回合获得过香料", "Gained spice this turn"),
  bond: text("弗雷曼羁绊", "Fremen Bond"), swordmaster: text("有剑术大师", "Swordmaster"),
  twoSpice: text("本回合获得香料≥2", "Gained 2+ spice this turn"), twoTechnology: text("拥有至少2项技术", "You have at least 2 technologies"),
  emperor: text("皇帝影响力≥2", "Emperor influence ≥2"), guild: text("宇航公会影响力≥2", "Guild influence ≥2"),
  sisterhood: text("姐妹会影响力≥2", "Bene Gesserit influence ≥2"), fremen: text("弗雷曼影响力≥2", "Fremen influence ≥2"),
  unit: text("你有单位参战", "You have a unit in combat"), alliance: text("持有同盟", "You hold an alliance"),
  maker: text("特工前往香料采集地点", "Your agent went to a Maker space"), spy: text("已召回间谍", "Spy recalled"),
  council: text("拥有最高委员会议席", "You have a High Council seat"), command: text("说服力总计≥6，含已花费的说服力", "At least 6 persuasion, including spent persuasion"),
  contract: text("已完成至少1份契约", "At least 1 contract fulfilled"), sandworm: text("你有沙虫参战", "You have a sandworm in combat"),
  commander: text("你有指挥官参战", "You have a commander in combat"), technology: text("拥有至少1项技术", "You have at least 1 technology"),
  fourContracts: text("已完成至少4份契约", "At least 4 contracts fulfilled"), twoContracts: text("已完成至少2份契约", "At least 2 contracts fulfilled"),
  threeWater: text("水≥3", "Water ≥3"), threeTechnology: text("拥有至少3项技术", "You have at least 3 technologies"),
  spiceMustFlowPair: text("拥有至少2张「香料永流传」", "At least 2 copies of The Spice Must Flow"),
  twoSpies: text("版图上有至少2名己方间谍", "You have at least 2 spies on the board"), threeUnits: text("你有至少3个单位参战", "You have at least 3 units in combat"),
  sixStrength: text("战力≥6", "Strength ≥6"),
};
const abilityNames: Record<string, Text> = {
  discard12: text("可弃1张手牌，摸1张牌。若弃的是宇航公会牌，再摸1张。", "You may discard 1 card to draw 1 card. If you discard a Guild card, draw 1 more."),
  discard38: text("弃1张手牌。若弃的是宇航公会牌，摸2张牌。", "Discard 1 card. If it is a Guild card, draw 2 cards."),
  discard43: text("可弃1张手牌，摸1张牌。若弃的是宇航公会牌，再获得1张阴谋。", "You may discard 1 card to draw 1 card. If you discard a Guild card, also gain 1 intrigue."),
  discard61: text("可弃1张手牌，摸1张牌并获得1张阴谋。", "You may discard 1 card to draw 1 card and gain 1 intrigue."),
  discard98: text("可弃1张手牌，获得1水。", "You may discard 1 card for 1 water."), discard101: text("可弃1张手牌，摸1张牌。", "You may discard 1 card to draw 1 card."),
  discard182: text("可弃1张手牌，接受1份契约。", "You may discard 1 card to accept 1 contract."),
  spiceInfluence: text("可支付3香料，任选一个阵营提升1点影响力。", "You may pay 3 spice for 1 influence with a faction of your choice."),
  transfer: text("可将1点影响力转移到另一个阵营。", "You may move 1 influence from one faction to another."),
  logistics: text("获得1说服力或接受1份契约。", "Gain 1 persuasion or accept 1 contract."),
  weirdingWoman: text("若你场上还有其他姐妹会牌，将本牌收回手中。", "If you have another Bene Gesserit card in play, return this card to your hand."),
  makerKeeper: text("姐妹会影响力至少为2时，获得1水。弗雷曼影响力至少为2时，获得1香料。", "With at least 2 Bene Gesserit influence, gain 1 water. With at least 2 Fremen influence, gain 1 spice."),
  wheelsWithinWheels: text("皇帝影响力至少为2时，获得2索拉里。宇航公会影响力至少为2时，获得1香料。", "With at least 2 Emperor influence, gain 2 Solari. With at least 2 Guild influence, gain 1 spice."),
  network: text("若版图上有至少2名己方间谍，可召回其中1名，获得1张阴谋。", "If you have at least 2 spies on the board, you may recall 1 for 1 intrigue."),
  undercover: text("放置1名间谍或获得2剑。", "Place 1 spy or gain 2 swords."),
  calculus: text("可销毁场上另1张己方皇帝牌，获得3剑。", "You may trash another Emperor card you have in play for 3 swords."),
  branchingPath: text("若持有姐妹会同盟，可销毁1张阴谋，获得1张新阴谋和2香料。", "With the Bene Gesserit alliance, you may trash 1 intrigue for 1 new intrigue and 2 spice."),
  smugglersHaven: text("可支付4香料，获得1胜利点。", "You may pay 4 spice for 1 VP."),
  makerSpy: text("若你的间谍监视着香料采集地点，获得2香料。", "If you have a spy watching a Maker space, gain 2 spice."),
  shishakli: text("可销毁1张牌，摸1张牌。", "You may trash 1 card to draw 1 card."),
  paracompass: text("若拥有最高委员会议席，获得2说服力。若拥有剑术大师，获得1说服力。", "If you have a High Council seat, gain 2 persuasion. If you have a Swordmaster, gain 1 persuasion."),
  elders: text("若你场上还有其他姐妹会牌，征召2名士兵。", "If you have another Bene Gesserit card in play, recruit 2 troops."),
  darkness: text("若你场上还有其他姐妹会牌，摸1张牌，还可销毁1张牌。", "If you have another Bene Gesserit card in play, draw 1 card. You may then trash 1 card."),
  highPlaces: text("若你场上还有其他姐妹会牌，摸1张牌并放置1名间谍。", "If you have another Bene Gesserit card in play, draw 1 card and place 1 spy."),
  recallPair: text("可召回2名间谍，获得3说服力。", "You may recall 2 spies for 3 persuasion."),
  maneuver: text("可销毁本牌和手中1张皇帝牌。若这样做，本次在该阵营提升2点影响力，取代原来的1点。", "You may trash this card and 1 Emperor card from your hand. If you do, gain 2 influence with this faction instead of 1."),
  tactician: text("可撤退2名士兵，获得4剑。", "You may retreat 2 troops for 4 swords."),
  junction: text("若持有宇航公会同盟，可销毁1张阴谋并支付2香料，获得1胜利点。", "With the Guild alliance, you may trash 1 intrigue and pay 2 spice for 1 VP."),
  corrinth: text("可弃2张手牌并支付5索拉里，获得1胜利点。", "You may discard 2 cards and pay 5 Solari for 1 VP."),
  councilSeat: text("获得5索拉里，或支付5索拉里获得最高委员会议席。", "Gain 5 Solari or pay 5 Solari for a High Council seat."),
  desertPower: text("获得2说服力。若有制造者钩，也可改为支付1水召唤1条沙虫。", "Gain 2 persuasion. If you have Maker hooks, you may instead pay 1 water to summon 1 sandworm."),
  price: text("可用索拉里代替说服力购买1张牌，直接加入手牌。", "You may buy 1 card with Solari instead of persuasion. Add it to your hand."),
  futures: text("任选一个阵营提升1点影响力，或征召2名士兵。若你场上还有其他姐妹会牌，同时获得两项效果。", "Gain 1 influence with any faction or recruit 2 troops. If you have another Bene Gesserit card in play, get both benefits."),
  southernFaith: text("摸1张牌。若你场上还有其他姐妹会牌，也可改为提升1点姐妹会影响力。", "Draw 1 card. If you have another Bene Gesserit card in play, you may instead gain 1 Bene Gesserit influence."),
  commandCenter: text("可撤退2名士兵，获得2说服力。", "You may retreat 2 troops for 2 persuasion."),
  holyWar: text("每名对手损失1名士兵。对手还须调离监视此处的所有间谍。", "Each opponent loses 1 troop. Each opponent must move all their spies that watch this space."),
  forceRetreat: text("令对手撤退1名士兵。", "Make an opponent retreat 1 troop."),
  disruption: text("可销毁本牌来部署部队。", "You may trash this card to deploy troops."),
  deployRecruits: text("可部署本回合新征召的部队。", "You may deploy troops you recruited this turn."),
  emperorSwords: text("你每揭示1张皇帝牌，获得1剑。", "Gain 1 sword for each Emperor card you reveal."),
  completeContract: text("完成你持有的1份契约。", "Fulfill 1 of your contracts."),
  demands: text("可销毁本牌，在每个阵营各提升1点影响力。", "You may trash this card for 1 influence with each faction."),
  priority: text("获得2香料。若已完成至少4份契约，可改为销毁本牌，获得1胜利点。", "Gain 2 spice. If you fulfilled at least 4 contracts, you may instead trash this card for 1 VP."),
  delivery: text("获得1香料。若已完成至少4份契约，可改为销毁本牌，获得1胜利点。", "Gain 1 spice. If you fulfilled at least 4 contracts, you may instead trash this card for 1 VP."),
  miracle: text("可销毁本牌，获得帝国牌列中的1张牌。", "You may trash this card to acquire 1 card from the Imperium row."),
  wormDraw: text("你每有1条沙虫参战，摸1张牌。", "Draw 1 card for each of your sandworms in combat."),
  swordBonus: text("你揭示的其他牌中，每张带剑的牌额外提供1剑。", "Gain 1 extra sword for each other card you reveal with a sword."),
  fremenIncome: text("你场上的其他弗雷曼牌每张提供2说服力。", "Gain 2 persuasion for each other Fremen card you have in play."),
  contractIncome: text("每份已完成的契约提供1说服力。", "Gain 1 persuasion for each contract you have fulfilled."),
  shigawire: text("本轮下一张用于派遣的姐妹会牌拥有所有地点图标。用它派遣时，额外摸1张牌。", "This round, your next Bene Gesserit agent card has all access icons. When you use it, draw 1 extra card."),
  sortThree: text("若牌库至少有3张牌，查看顶端3张。选1张摸入手中，弃1张，销毁剩下的1张。", "If your deck has at least 3 cards, look at the top 3. Draw 1 of them. Discard another. Trash the last card."),
  weapons: text("二选一。失去1点阵营影响力，获得3剑。或失去全部香料并销毁本技术。", "Choose one option. Lose 1 influence with a faction for 3 swords. Or lose all your spice and trash this technology."),
  vault: text("获得1张阴谋或摸1张牌。你有至少5张阴谋时，对手才能从你这里偷取阴谋。", "Gain 1 intrigue or draw 1 card. Opponents can steal from you only if you have at least 5 intrigues."),
  doubleCover: text("放置2名潜伏间谍。", "Place 2 spies in deep cover."),
  blades: text("可销毁本技术，学习1项技能。", "You may trash this technology to learn 1 skill."),
  research: text("可支付2水，摸2张牌。", "You may pay 2 water to draw 2 cards."), elite: text("可销毁1张手牌。若销毁的是皇帝牌，征召1名士兵，获得1张阴谋，并可部署部队。", "You may trash 1 card from your hand. For an Emperor card, recruit 1 troop and gain 1 intrigue. In this case, you may also deploy troops."),
  discardOthers: text("每名对手弃1张手牌。", "Each opponent discards 1 card."), observer: text("可弃1张手牌，放置1名潜伏间谍。若弃的是宇航公会牌，再获得2香料。", "You may discard 1 card to place 1 spy in deep cover. If you discard a Guild card, also gain 2 spice."),
  cover: text("在此处放置1名潜伏间谍。", "Place 1 spy in deep cover here."), desperate: text("可销毁本技能，获得3剑。", "You may trash this skill for 3 swords."),
  withdraw: text("可撤退1名士兵。", "You may retreat 1 troop."), train: text("推进训练轨。", "Advance on the training track."), recallSpy: text("可召回1名间谍，获得2剑。", "You may recall 1 spy for 2 swords."),
  recallForSwords: text("可召回1名间谍，获得3剑。", "You may recall 1 spy for 3 swords."), irulan: text("可从帝国牌列拿1张费用为1的牌加入手牌，或销毁1张手牌。若销毁的牌费用至少为1，获得2香料。", "You may trash 1 hand card or take a cost-1 card from the Imperium row into your hand. If you trash a card costing at least 1, gain 2 spice."),
  smuggleSpice: text("在图克的穴地放置1额外香料，或从任一香料采集地点拿取1额外香料。", "Add 1 bonus spice to Tuek’s Sietch or take 1 bonus spice from any Maker space."),
  staban: text("可放置1名间谍。若放在E或G，可支付1香料获得3索拉里。若放在A至D，可支付2索拉里获得1张阴谋。", "You may place 1 spy. At E or G, you may pay 1 spice for 3 Solari. At A through D, you may pay 2 Solari for 1 intrigue."), citySpy: text("可在城市相邻的哨站放置1名间谍。", "You may place 1 spy at a post linked to a city."),
  remember: text("可支付1香料，获得1记忆和1张阴谋。", "You may pay 1 spice for 1 memory and 1 intrigue."), convert: text("可支付1香料，获得1水。", "You may pay 1 spice for 1 water."),
  shaddam: text("本回合不能部署部队。征召1名士兵并获得1索拉里，或支付3索拉里提升1点影响力。", "You cannot deploy troops this turn. Recruit 1 troop and gain 1 Solari, or pay 3 Solari for 1 influence."),
  mohiam: text("可在兰兹拉德放置1名间谍，或支付1香料在任意可用哨站放置1名间谍。", "You may place 1 spy at a Landsraad post or pay 1 spice to use any available post."),
  fenring: text("可销毁场上1张己方牌，或在皇帝哨站放置1名潜伏间谍。", "You may trash 1 of your cards in play or place 1 spy in deep cover at the Emperor post."),
  tactics: text("可撤退任意数量的士兵。若弗雷曼影响力至少为2，也可改为支付1水摸2张牌。", "You may retreat any number of troops. With at least 2 Fremen influence, you may instead pay 1 water to draw 2 cards."), reserveTech: text("预留1项技术。", "Reserve 1 technology."),
  kota: text("可获得1香料，或销毁1项技术。若销毁技术，摸1张牌并获得1张阴谋。", "You may gain 1 spice or trash 1 technology. If you trash a technology, draw 1 card and gain 1 intrigue."), battleAgent: text("可让刚派遣的特工参战，提供2战力。若有剑术大师，改为提供3战力。", "You may move this agent into combat for 2 strength. If you have a Swordmaster, the agent adds 3 strength instead."),
  kynes: text("前往城市时获得1索拉里。前往香料贸易地点时获得1香料。前往兰兹拉德且皇帝影响力至少为2时，获得1水。", "At a city, gain 1 Solari. At a spice trade space, gain 1 spice. At a Landsraad space, if you have at least 2 Emperor influence, gain 1 water."),
  paySpice: text("可支付4香料，获得1胜利点。", "You may pay 4 spice for 1 VP."), paySolari: text("可支付6索拉里，获得1胜利点。", "You may pay 6 Solari for 1 VP."),
  freighters: text("可支付3香料，获得1胜利点。", "You may pay 3 spice for 1 VP."),
  paySpies: text("可召回2名间谍，获得1胜利点。", "You may recall 2 spies for 1 VP."), deep: text("放置1名潜伏间谍。", "Place 1 spy in deep cover."),
};
const items = {
  mobilize: (n: number) => text(`可部署或撤退${n}名士兵`, `You may deploy or retreat ${n} ${n === 1 ? "troop" : "troops"}`),
  ...accessNames,
  spice: text("香料", "spice"), solari: text("索拉里", "Solari"), water: text("水", "water"),
  troops: (n: number) => text(`征召${n}名士兵`, `Recruit ${n} ${n === 1 ? "troop" : "troops"}`),
  draw: (n: number) => text(`摸${n}张牌`, `Draw ${n} ${n === 1 ? "card" : "cards"}`),
  intrigue: text("阴谋", "intrigue"), persuasion: text("说服力", "persuasion"), swords: text("剑", "swords"),
  points: text("胜利点", "VP"),
  spy: (n: number) => text(`可放置${n}名间谍`, `You may place ${n} ${n === 1 ? "spy" : "spies"}`),
  contract: text("契约", "contract"),
  // Only Detonation has its own deployment limit. Combat icons share the normal allowance.
  deploy: (n: number, source?: string) => source === "131"
    ? text(`可部署至多${n}个单位`, `Deploy up to ${n} units`)
    : text("可部署部队", "You may deploy troops"),
  sandworm: (n: number) => text(`召唤${n}条沙虫`, `Summon ${n} ${n === 1 ? "sandworm" : "sandworms"}`),
  trash: (n: number) => text(`可销毁${n}张牌`, `You may trash ${n} ${n === 1 ? "card" : "cards"}`),
  influence: text("任选阵营的影响力", "influence with any faction"),
  recall: (n: number) => text(`召回${n}名特工`, `Recall ${n} ${n === 1 ? "agent" : "agents"}`),
  trashSelf: text("销毁本牌", "Trash this card"), signet: text("触发印戒", "Use the Signet Ring")
};

export function describeEffect(effect: Effect, locale: string, source?: string): string {
  const lang = locale === "zh" ? "zh" : "en";
  const output: string[] = [];
  for (const key of Object.keys(items) as (keyof typeof items)[]) {
    if (!(key in effect)) continue;
    const value = effect[key as keyof Effect];
    if (!value) continue;
    const label = items[key];
    if (typeof label === "function") {
      if (typeof value === "number") output.push(label(value, source)[lang]);
      continue;
    }
    const influence = key in accessNames ? (lang === "zh" ? "影响力" : " influence") : "";
    const change = typeof value === "number" ? (value > 0 ? " +" : " ") + value : "";
    output.push(label[lang] + influence + change);
  }
  if (effect.ability) output.push(abilityNames[effect.ability][lang]);
  const prefix = effect.condition ? "[" + conditions[effect.condition][lang] + "] " : "";
  if (effect.bonus) output.push(describeEffect(effect.bonus, locale, source));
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
  if (card.rules) output.push(card.rules[lang]);
  for (const key of Object.keys(timings) as (keyof typeof timings)[]) {
    const effect = card[key];
    if (!effect || !Object.keys(effect).length) continue;
    let title = timings[key];
    if (key === "agent") {
      if (card.id === reverendMother.id || leaders.some(item => item.id === card.id)) title = text("印戒", "Signet");
      else if (intrigueCards.some(item => item.id === card.id)) title = text("谋略", "Plot");
    }
    output.push(title[lang] + " · " + describeEffect(effect, locale, card.id));
  }
  return output.join("  /  ");
}
