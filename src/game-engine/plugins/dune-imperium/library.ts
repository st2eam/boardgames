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
  emperorThree: text("皇帝≥3", "Emperor ≥3"), enemyWorm: text("对手有沙虫", "Opponent has a worm"),
  landsraadAgent: text("特工在兰兹拉德", "Agent on Landsraad"),
  fourGarrison: text("军营≥4单位", "4+ units in garrison"), completedThisTurn: text("本回合完成契约", "Fulfilled a contract this turn"),
  guildThree: text("公会≥3", "Guild ≥3"), sisterhoodThree: text("姐妹会≥3", "Sisterhood ≥3"),
  rivalAlliance: text("他人持有同盟且自己影响力≥4", "4+ influence where a rival holds the alliance"),
  deployedThree: text("本回合部署≥3", "Deployed 3+ this turn"), gainedSpice: text("本回合获得过香料", "Gained spice this turn"),
  bond: text("弗雷曼羁绊", "Fremen Bond"), swordmaster: text("有剑术大师", "Swordmaster"),
  twoSpice: text("本回合获得香料≥2", "Gained 2+ spice this turn"), twoTechnology: text("技术≥2", "2+ techs"),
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
const abilityNames: Record<string, Text> = {
  discard12: text("弃1摸1，弃公会牌再摸1", "Discard to draw 1, plus 1 for Guild"),
  discard38: text("弃1牌，若为公会牌则摸2", "Discard a card. Draw 2 if Guild"),
  discard43: text("弃1摸1，弃公会牌再拿阴谋", "Discard to draw 1, plus intrigue for Guild"),
  discard61: text("弃1摸1并拿阴谋", "Discard for a draw and intrigue"),
  discard98: text("弃牌换水", "Discard for water"), discard101: text("弃1摸1", "Discard to draw 1"),
  discard182: text("弃牌拿契约", "Discard for a contract"),
  spiceInfluence: text("可付3香料提升影响力", "Pay 3 spice for influence"),
  transfer: text("转移1影响力", "Transfer 1 influence"),
  logistics: text("获得1说服力或1契约", "1 persuasion or a contract"),
  weirdingWoman: text("另有姐妹会牌在场时，本牌回到手中", "With another Bene Gesserit card in play, return this to hand"),
  makerKeeper: text("姐妹会2得1水，弗雷曼2得1香料", "2 Bene Gesserit: 1 water. 2 Fremen: 1 spice"),
  wheelsWithinWheels: text("皇帝2得2索拉里，公会2得1香料", "2 Emperor: 2 Solari. 2 Guild: 1 spice"),
  network: text("有至少2间谍时可召回1名拿1阴谋", "With 2+ spies, recall one for 1 intrigue"),
  undercover: text("放置间谍或获得2剑", "Place a spy or gain 2 swords"),
  calculus: text("销毁另一张在场皇帝牌获得3剑", "Trash another Emperor card in play for 3 swords"),
  branchingPath: text("持姐妹会同盟可销毁1阴谋换1阴谋和2香料", "Bene Gesserit alliance: trash an intrigue for 1 intrigue and 2 spice"),
  smugglersHaven: text("付4香料换1分", "Pay 4 spice for 1 point"),
  makerSpy: text("监视造物主地点时得2香料", "2 spice if spying on a Maker space"),
  shishakli: text("销毁1牌摸1牌", "Trash a card to draw a card"),
  paracompass: text("最高委员会席位得2说服力，剑术大师另得1说服力", "2 persuasion for Council, 1 for Swordmaster"),
  elders: text("另有姐妹会牌在场时征召2兵", "Another Bene Gesserit in play: recruit 2"),
  darkness: text("另有姐妹会牌在场时可销毁1牌并摸1牌", "Another Bene Gesserit in play: trash and draw"),
  highPlaces: text("另有姐妹会牌在场时摸1牌并放置间谍", "Another Bene Gesserit in play: draw and place a spy"),
  recallPair: text("召回2名间谍得3说服力", "Recall 2 spies for 3 persuasion"),
  maneuver: text("可销毁本牌和1张皇帝手牌，将本次阵营影响力改为+2", "Trash this and an Emperor card in hand for 2 faction influence instead of 1"),
  tactician: text("撤退2兵得4剑", "Retreat 2 troops for 4 swords"),
  junction: text("持公会同盟可销毁1阴谋并付2香料换1分", "Guild alliance: trash an intrigue and pay 2 spice for 1 point"),
  corrinth: text("弃2牌并付5索拉里换1分", "Discard two and pay 5 Solari for 1 point"),
  councilSeat: text("拿5索拉里或付5索拉里入席最高委员会", "Gain 5 Solari or pay 5 to join the Council"),
  desertPower: text("获得2说服力，或有钩时付1水召唤沙虫", "2 persuasion or, with hooks, pay 1 water for a worm"),
  price: text("用索拉里替代说服力购买1牌加入手中", "Acquire to hand with Solari instead of persuasion"),
  futures: text("影响力+1或征召2兵，另有姐妹会牌在场时两者兼得", "Advance or recruit two, both with another Bene Gesserit in play"),
  southernFaith: text("摸1牌，或另有姐妹会牌在场时提高姐妹会影响力", "Draw or, with another Bene Gesserit in play, advance with them"),
  commandCenter: text("撤退2兵得2说服力", "Retreat 2 troops for 2 persuasion"),
  holyWar: text("每位对手损失1兵，并移走监视该地点的间谍", "Each rival loses a troop and moves any spies watching this space"),
  forceRetreat: text("令1名敌方部队撤退", "Force one enemy troop to retreat"),
  disruption: text("可销毁本牌以部署部队", "May trash this card to deploy troops"),
  deployRecruits: text("可部署本回合新征召的部队", "May deploy troops recruited this turn"),
  emperorSwords: text("每揭示1张皇帝牌得1剑", "1 sword per Emperor card revealed"),
  completeContract: text("完成一份已有契约", "Complete one of your contracts"),
  demands: text("可销毁本牌，四阵营影响力各+1", "May trash this card to advance with each faction"),
  priority: text("拿2香料，完成4份契约可改为销毁本牌得1分", "2 spice or trash for a point after 4 contracts"),
  delivery: text("拿1香料，完成4契约可改为销毁本牌得1分", "1 spice or trash for a point after 4 contracts"),
  miracle: text("可销毁本牌获得1张帝国牌列中的牌", "Trash this to acquire from the row"),
  wormDraw: text("每条参战沙虫摸1牌", "Draw 1 per worm"),
  swordBonus: text("其他带剑揭示牌每张再加1剑", "Add 1 sword per other revealed card with swords"),
  fremenIncome: text("其他场上弗雷曼牌每张再加2说服力", "2 more persuasion per other Fremen in play"),
  contractIncome: text("每份已完成契约得1说服力", "1 persuasion per fulfilled contract"),
  shigawire: text("本轮下一张姐妹会牌可派往任意地点并额外摸1牌", "Next Sisterhood card this round gains all access icons and draws 1"),
  sortThree: text("牌库够3张时，顶3张各摸、弃、销毁1张", "With 3+ cards left, draw, discard and trash one each from the top three"),
  weapons: text("失去1影响力得3剑，或失去全部香料并销毁本技术","Lose 1 influence for 3 swords or all spice and this tech"),
  vault: text("取阴谋或摸牌，5张阴谋才可被偷", "Intrigue or draw. Protect up to 4 intrigues"),
  doubleCover: text("放置2名潜伏间谍","Place 2 deep cover spies"),
  blades: text("销毁获得1项技能","Trash for a skill"),
  research: text("可付2水摸2张牌","Pay 2 water for 2 cards"), elite: text("销毁手中皇帝牌可征兵、拿阴谋并部署","Trash an Emperor card from hand to recruit, gain intrigue and deploy"),
  discardOthers: text("对手各弃1张牌","Each opponent discards"), observer: text("弃牌潜伏，弃公会牌再获2香料","Discard for deep cover, +2 spice for Guild"),
  cover: text("本地点潜伏","Deep cover here"), desperate: text("销毁技能换3剑","Trash for 3 swords"),
  withdraw: text("可撤退1兵","Retreat a troop"), train: text("推进训练轨","Advance training"), recallSpy: text("召回间谍换2剑","Recall spy for 2 swords"),
  recallForSwords: text("召回间谍换3剑","Recall spy for 3 swords"), irulan: text("拿1费牌入手，或销毁手牌","Take a 1-cost card or trash from hand"),
  smuggleSpice: text("在图克的穴地放1额外香料，或从任一采集格拿1额外香料",
    "Add 1 bonus spice to Tuek’s Sietch or take 1 bonus spice from any Maker space"),
  staban: text("放置间谍并按位置交易","Place spy and trade"), citySpy: text("放置城市间谍","Place a city spy"),
  remember: text("1香料换记忆与阴谋","Pay spice for memory and intrigue"), convert: text("1香料换1水","Trade spice for water"),
  shaddam: text("征兵拿钱或付费提升影响力，本回合禁止部署","Recruit and gain Solari or pay for influence. No deployment"),
  mohiam: text("放置兰兹拉德间谍或付1香料放置间谍","Landsraad spy or pay spice for any post"),
  fenring: text("销毁场上牌或皇帝哨站潜伏","Trash in play or deep cover at Emperor"),
  tactics: text("撤军或付水摸牌","Retreat or pay water to draw"), reserveTech: text("预留科技","Reserve technology"),
  kota: text("获得香料或回收科技","Gain spice or recycle tech"), battleAgent: text("派遣特工参战","Deploy an agent"),
  kynes: text("按本回合地点获得资源","Gain resources by location"),
  paySpice: text("可付4香料换1分","4 spice for 1 point"), paySolari: text("可付6索拉里换1分","6 Solari for 1 point"),
  freighters: text("可付3香料换1分","3 spice for 1 point"),
  paySpies: text("可召回2名间谍换1分","Recall 2 spies for 1 point"), deep: text("潜伏间谍","Deep cover"),
};
const items = {
  mobilize: text("部署或撤退", "Deploy or retreat"), ...accessNames, spice: text("香料", "spice"), solari: text("索拉里", "Solari"),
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
  if (effect.ability) output.push(abilityNames[effect.ability][lang]);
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
  if (card.rules) output.push(card.rules[lang]);
  for (const key of Object.keys(timings) as (keyof typeof timings)[]) {
    const effect = card[key];
    if (!effect || !Object.keys(effect).length) continue;
    const title = key === "agent" && leaders.some(item => item.id === card.id) ? text("印戒", "Signet") : timings[key];
    output.push(title[lang] + " · " + describeEffect(effect, locale));
  }
  return output.join("  /  ");
}
