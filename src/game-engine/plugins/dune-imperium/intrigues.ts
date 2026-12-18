import { text, type Card } from "./catalog";

// Alternative timings on a single face spend the same card. Adapted effects
// keep the engine's listed costs and conditions, without parsing ranking text.
export const intrigueCards: Card[] = [
  {
    id: "109", name: text("灵活战术", "Adaptive Tactics"),
    requires: ["bloodlines"],
    agent: { spice: -1, troops: 1, deploy: 1 },
  },
  {
    rules: text("战斗时，可撤退1至2名士兵。若这样做，购买1项技术时少付1香料。", "In combat, retreat 1–2 troops to buy a technology at a 1 spice discount."),
    id: "110", name: text("战场研究", "Battlefield Research"),
    requires: ["bloodlines", "technology"],
    endgame: { condition: "threeTechnology", points: 1 },
  },
  {
    id: "111", name: text("强硬谈判", "Coercive Negotiation"),
    requires: ["bloodlines", "choam"],
    agent: {},
    rules: text("若本回合已部署至少3个单位，从供应堆翻开至多3份契约。选择1份，弃掉其余契约。", "If you deployed at least 3 units this turn, reveal up to 3 contracts from the supply. Take 1. Discard the rest."),
  },
  {
    id: "112", name: text("沙漠支援", "Desert Support"),
    requires: ["bloodlines"],
    combat: { water: -1, swords: 5 },
  },
  {
    id: "113", name: text("皇帝的邀请", "Emperor’s Invitation"),
    requires: ["bloodlines"],
    agent: { draw: 1 },
    rules: text("或让本回合的派遣牌获得皇帝图标。", "Or grant Emperor access this turn."),
  },
  {
    id: "114", name: text("虚假命令", "False Orders"),
    requires: ["bloodlines"],
    agent: {},
    rules: text("派遣后，对手先调离监视此处的间谍。然后你可在此处放置1名潜伏间谍。", "After you send an agent, opponents move their spies away from this space. You may then place 1 spy here in deep cover."),
  },
  {
    id: "115", name: text("掌控厄拉科斯", "Grasp Arrakis"),
    requires: ["bloodlines"],
    combat: { swords: 3 },
    rules: text("终局时，可改为翻转2张冲突牌，获得1胜利点。", "Alternatively, flip two conflicts for 1 VP at endgame."),
  },
  {
    id: "116", name: text("仪仗队", "Honor Guard"),
    requires: ["bloodlines"],
    agent: { troops: 1 },
    rules: text("本回合征召指挥官少付1索拉里。", "Pay 1 less Solari for commanders this turn."),
  },
  {
    id: "117", name: text("内部消息", "Insider Information"),
    requires: ["bloodlines"],
    agent: {},
    rules: text("召回1名间谍，摸1张牌并可销毁1张牌。也可改为在本回合派遣时忽略影响力要求。", "Recall 1 spy to draw 1 card. You may then trash 1 card. Alternatively, ignore influence requirements when sending an agent this turn."),
  },
  {
    rules: text("可改为弃1张手牌，购买一项技术时少付1香料。", "Alternatively, discard a card for a 1 spice discount on a technology."),
    id: "118", name: text("快速工程", "Rapid Engineering"),
    requires: ["bloodlines", "technology"],
    agent: { condition: "threeTechnology", influence: 2 },
  },
  {
    id: "119", name: text("投桃报李", "Return the Favor"),
    requires: ["bloodlines"],
    combat: { swords: 1 },
    rules: text("每有一个影响力达到2的阵营，再加1剑。", "Add 1 sword per faction with 2+ influence."),
  },
  {
    id: "120", name: text("沙中涟漪", "Ripples in the Sand"),
    requires: ["bloodlines"],
    combat: { swords: 3, bonus: { condition: "sandworm", intrigue: 1 } },
  },
  {
    id: "121", name: text("圣池", "Sacred Pools"),
    requires: ["bloodlines"],
    agent: { water: 1 },
    endgame: { condition: "threeWater", points: 1 },
    rules: text("谋略时需弃1张手牌。", "Discard a card for the plot effect."),
  },
  {
    id: "122", name: text("夺取生产权", "Seize Production"),
    requires: ["bloodlines"],
    agent: { solari: 2 },
    rules: text("有指挥官参战时可以改为获得2香料。", "With a commander in battle you may take 2 spice instead."),
  },
  {
    id: "123", name: text("潜伏特工", "Sleeper Unit"),
    requires: ["bloodlines"],
    agent: { solari: -1, spy: 1 },
    rules: text("或召回间谍征召2名士兵。", "Or recall a spy to recruit 2 troops."),
  },
  {
    id: "124", name: text("脆弱的纽带", "Tenuous Bond"),
    requires: ["bloodlines"],
    combat: {},
    rules: text("谋略时，将1点影响力转移到另一阵营。战斗时，销毁弃牌堆中1张费用至少为1的牌，获得4剑。", "As a plot, move 1 influence to another faction. In combat, trash 1 card costing at least 1 from your discard pile for 4 swords."),
  },
  {
    id: "125", name: text("强者生存", "The Strong Survive"),
    requires: ["bloodlines"],
    combat: { swords: 3 },
    rules: text("也可撤退1名士兵销毁1张牌。", "Or retreat a troop to trash a card."),
  },
  {
    id: "126", name: text("撤军协议", "Withdrawal Agreement"),
    requires: ["bloodlines"],
    combat: { condition: "threeUnits", influence: 1 },
    rules: text("先撤退3名士兵。", "Retreat 3 troops first."),
  },
  {
    id: "127", name: text("穴地仪式", "Sietch Ritual"),
    agent: {},
    rules: text("弃1张手牌，提升1点姐妹会或弗雷曼影响力。", "Discard 1 card for 1 influence with the Bene Gesserit or Fremen."),
  },
  {
    id: "128", name: text("雇佣兵", "Mercenaries"),
    agent: { solari: -3, troops: 2, intrigue: 1 },
  },
  {
    id: "129", name: text("议员的野心", "Councilor's Ambition"),
    agent: { condition: "council", water: 2 },
  },
  {
    id: "130", name: text("战略储备", "Strategic Stockpiling"),
    agent: { spice: -5, points: 1 },
    rules: text("若弗雷曼影响力至少为3，还可支付3水获得1胜利点。", "With at least 3 Fremen influence, you may also pay 3 water for 1 VP."),
  },
  {
    id: "131", copies: 2, name: text("爆破", "Detonation"),
    rules: text("若盾墙完好，可改为摧毁盾墙。", "If the Shield Wall is intact, you may breach it instead of deploying troops."),
    agent: { deploy: 4 },
  },
  {
    id: "132", name: text("启程前往厄拉科斯", "Depart for Arrakis"),
    agent: { spice: -2, troops: 3, bonus: { condition: "guildThree", draw: 1 } },
  },
  {
    id: "133", name: text("巧计", "Cunning"),
    rules: text("也可支付1香料，摸1张牌后再选择是否销毁1张牌。", "You may instead pay 1 spice to draw 1 card. If you pay, you may also trash 1 card."),
    agent: { draw: 1 },
  },
  {
    id: "134", name: text("机会主义", "Opportunism"),
    agent: {},
    rules: text("失去共2点影响力并支付2索拉里，获得1胜利点。", "Lose 2 influence and pay 2 Solari for 1 VP."),
  },
  {
    id: "135", name: text("改换门庭", "Change Allegiances"),
    agent: { spice: -3, influence: 1 },
    rules: text("也可改为将1点影响力转移到另一阵营。", "Alternatively, move one influence to another faction."),
  },
  {
    id: "136", copies: 2, name: text("特殊任务", "Special Mission"),
    agent: {},
    rules: text("在兰兹拉德放置1名间谍。也可改为召回1名间谍，摧毁盾墙并获得2香料。", "Place 1 spy at a Landsraad post. Alternatively, recall 1 spy to breach the Shield Wall and gain 2 spice."),
  },
  {
    id: "137", name: text("意外的盟友", "Unexpected Allies"),
    rules: text("召唤前先摧毁盾墙。", "Breach the Shield Wall before you summon the sandworm."),
    agent: { water: -2, sandworm: 1 },
  },
  {
    id: "138", name: text("征召令", "Call to Arms"),
    rules: text("本轮揭示时，每购买1张牌，征召1名士兵。", "Recruit a troop for each card acquired on this round’s reveal turn."),
    agent: {},
  },
  {
    id: "139", name: text("买通门路", "Buy Access"),
    agent: { solari: -5, influence: 2 },
  },
  {
    id: "140", name: text("帝国政治", "Imperium Politics"),
    agent: { solari: -1, emperor: 1 },
    rules: text("也可以选择宇航公会。", "You may choose the Guild instead."),
  },
  {
    id: "141", name: text("沙达姆的青睐", "Shaddam’s Favor"),
    agent: { troops: 1, bonus: { condition: "emperorThree", solari: 3 } },
  },
  {
    id: "142", name: text("情报报告", "Intelligence Report"),
    agent: { draw: 1, bonus: { condition: "twoSpies", draw: 1 } },
  },
  {
    id: "143", name: text("操纵", "Manipulate"),
    rules: text("预留帝国牌列中的1张牌，并补充牌列。本轮揭示时，购买预留牌少付1说服力。", "Reserve 1 card from the Imperium row. Refill the row. During this round’s reveal, pay 1 less persuasion for the reserved card."),
    agent: {},
  },
  {
    id: "144", copies: 2, name: text("声东击西", "Distraction"),
    agent: { condition: "deployedThree", ability: "deep" },
  },
  {
    id: "145", name: text("市场机遇", "Market Opportunity"),
    agent: { spice: -2, solari: 5 },
    rules: text("也可付5索拉里换5香料。", "Alternatively, trade 5 Solari for 5 spice."),
  },
  {
    id: "146", name: text("转入地下", "Go to Ground"),
    combat: { spy: 1 },
    rules: text("先撤退1至2名士兵。", "Retreat 1–2 troops first."),
  },
  {
    id: "147", copies: 3, name: text("应变计划", "Contingency Plan"),
    agent: { solari: 2 },
    combat: { swords: 3 },
  },
  {
    id: "148", name: text("激起敬畏", "Inspire Awe"),
    agent: {},
    rules: text("获得1张费用不超过3的牌。若你有沙虫参战，直接将该牌加入手牌。", "Acquire a card costing up to 3. If you have a sandworm in combat, add the card to your hand."),
  },
  {
    id: "149", name: text("寻找弱点", "Find Weakness"),
    combat: { swords: 2 },
    rules: text("可召回1名间谍，额外获得3剑。", "Recall a spy for 3 more swords."),
  },
  {
    id: "150", name: text("香料即力量", "Spice Is Power"),
    combat: { spice: -3, swords: 6 },
    rules: text("也可撤退3名士兵换3香料。", "Alternatively, retreat 3 troops for 3 spice."),
  },
  {
    id: "151", name: text("吞噬", "Devour"),
    combat: { swords: 2, bonus: { condition: "sandworm", swords: 2, trash: 1 } },
  },
  {
    id: "152", name: text("留下印象", "Impress"),
    combat: { swords: 2 },
    rules: text("获得1张费用不超过3的牌。", "Acquire a card costing up to 3."),
  },
  {
    id: "153", name: text("收网", "Spring the Trap"),
    combat: { condition: "twoSpies", swords: 7 },
    rules: text("召回两名间谍。", "Recall two spies."),
  },
  {
    id: "154", name: text("秘术战斗", "Weirding Combat"),
    combat: { swords: 3, bonus: { condition: "sisterhoodThree", swords: 2 } },
  },
  {
    id: "155", name: text("战术选择", "Tactical Option"),
    combat: { swords: 2 },
    rules: text("也可改为撤退任意数量的士兵。", "Alternatively, retreat any number of troops."),
  },
  {
    id: "156", name: text("非常手段", "Questionable Methods"),
    combat: { swords: 1 },
    rules: text("可降低1点影响力追加4剑。", "Lose 1 influence for 4 more swords."),
  },
  {
    id: "157", name: text("沙漠鼠", "Desert Mouse"),
    agent: { spice: 1 },
    rules: text("终局可翻转1张●或★牌换1胜利点。", "At endgame, flip a ● or ★ card for 1 VP."),
  },
  {
    id: "158", name: text("扑翼机", "Ornithopter"),
    agent: { spice: 1 },
    rules: text("终局可翻转1张◆或★牌换1胜利点。", "At endgame, flip a ◆ or ★ card for 1 VP."),
  },
  {
    id: "159", name: text("晶牙匕首", "Crysknife"),
    agent: { spice: 1 },
    rules: text("终局可翻转1张▲或★牌换1胜利点。", "At endgame, flip a ▲ or ★ card for 1 VP."),
  },
  {
    id: "160", name: text("暗中结盟", "Shadow Alliance"),
    endgame: { condition: "rivalAlliance", points: 1 },
  },
  {
    id: "161", name: text("确保香料贸易", "Secure Spice Trade"),
    endgame: { condition: "spiceMustFlowPair", points: 1, spice: 2 },
  },
  {
    id: "447", name: text("借势", "Leverage"),
    requires: ["choam"],
    agent: { condition: "gainedSpice", contract: 1, solari: 1 },
  },
  {
    id: "448", name: text("宇联商会撑腰", "Backed by CHOAM"),
    requires: ["choam"],
    combat: { condition: "twoContracts", swords: 4 },
    rules: text("谋略时可降低1点影响力，获得4索拉里。", "As a plot, lose 1 influence for 4 Solari."),
  },
  {
    id: "449", name: text("达成协议", "Reach Agreement"),
    requires: ["choam"],
    combat: { condition: "unit", contract: 1 },
    rules: text("先撤退1至2名士兵。", "Retreat 1–2 troops first."),
  },
  {
    id: "450", name: text("宇联商会分红", "CHOAM Profits"),
    requires: ["choam"],
    endgame: { condition: "fourContracts", points: 1 },
  },
];
