import { text, type Card } from "./catalog";

// The base punchboard has 18 faces and 20 tokens. Shaddam sets two aside
// from this supply only when drafted. Ix starting tokens are separate.
export const contracts: Card[] = [
  {
    id: "501", name: text("即刻 · 2 索拉里", "Immediate · 2 Solari"),
    requires: ["choam"],
    acquire: { solari: 2 },
  },
  {
    id: "502", name: text("萨多卡 · 召回特工", "Sardaukar · Recall Agent"),
    requires: ["choam"], location: "sardaukar", acquire: { recall: 1 },
  },
  {
    id: "503", name: text("萨多卡 · 摸2张牌", "Sardaukar · Draw 2"),
    requires: ["choam"], location: "sardaukar", acquire: { draw: 2 },
  },
  {
    id: "504", name: text("公会运输舰 · 2名士兵", "Heighliner · 2 troops"),
    requires: ["choam"], location: "heighliner",
    acquire: { troops: 2 },
  },
  {
    id: "505", name: text("公会运输舰 · 2 水", "Heighliner · 2 water"),
    requires: ["choam"], location: "heighliner",
    acquire: { water: 2 },
  },
  {
    id: "506", copies: 2, name: text("谍报 · 3 索拉里", "Espionage · 3 Solari"),
    requires: ["choam"], location: "espionage",
    acquire: { solari: 3 },
  },
  {
    id: "507", name: text("收获 4+ · 4 索拉里", "Harvest 4+ · 4 Solari"),
    requires: ["choam"], location: "harvestFour",
    acquire: { solari: 4 },
  },
  {
    id: "508", copies: 2, name: text("收获 3+ · 3 索拉里", "Harvest 3+ · 3 Solari"),
    requires: ["choam"], location: "harvestThree",
    acquire: { solari: 3 },
  },
  {
    id: "509", name: text("研究站 · 3 索拉里", "Research Station · 3 Solari"),
    requires: ["choam"], location: "researchStation",
    acquire: { solari: 3 },
  },
  {
    id: "510", name: text("研究站 · 2 索拉里和1名间谍", "Research Station · 2 Solari and Spy"),
    requires: ["choam"], location: "researchStation",
    acquire: { solari: 2, spy: 1 },
  },
  {
    id: "511", name: text("厄拉奇恩 · 1名士兵和1名间谍", "Arrakeen · Troop and Spy"),
    requires: ["choam"], location: "arrakeen",
    acquire: { troops: 1, spy: 1 },
  },
  {
    id: "512", name: text("厄拉奇恩 · 1 水", "Arrakeen · 1 water"),
    requires: ["choam"], location: "arrakeen",
    acquire: { water: 1 },
  },
  {
    id: "513", name: text("香料精炼厂 · 摸 2 张", "Spice Refinery · Draw 2"),
    requires: ["choam"], location: "spiceRefinery",
    acquire: { draw: 2 },
  },
  {
    id: "514", name: text("香料精炼厂 · 1 水", "Spice Refinery · 1 water"),
    requires: ["choam"], location: "spiceRefinery",
    acquire: { water: 1 },
  },
  {
    id: "515", name: text("最高委员会 · 3 索拉里", "High Council · 3 Solari"),
    requires: ["choam"], location: "highCouncil",
    acquire: { solari: 3 },
  },
  {
    id: "516", name: text("最高委员会 · 姐妹会影响力", "High Council · Sisterhood influence"),
    requires: ["choam"], location: "highCouncil",
    acquire: { sisterhood: 1 },
  },
  {
    id: "517", name: text("购买「香料永流传」· 宇航公会影响力与 3 索拉里", "Acquire The Spice Must Flow · Guild influence and 3 Solari"),
    requires: ["choam"], location: "spiceMustFlow",
    acquire: { guild: 1, solari: 3 },
  },
  {
    id: "518", name: text("运送资源 · 3 索拉里", "Deliver Supplies · 3 Solari"),
    requires: ["choam"], location: "deliverSupplies",
    acquire: { solari: 3 },
  },
  {
    id: "519", name: text("获得同盟 · 2 索拉里和2名士兵", "Earn Any Alliance · 2 Solari and 2 troops"),
    requires: ["bloodlines", "choam"], location: "alliance",
    acquire: { solari: 2, troops: 2 },
  },
  {
    id: "520", name: text("即刻 · 销毁 1 张阴谋换新并摸牌", "Immediate · Trash 1 intrigue to replace it and draw"),
    requires: ["bloodlines", "choam"],
    acquire: { intrigue: 1, draw: 1 },
  },
  {
    id: "521", name: text("运送资源 · 1 索拉里和1名间谍", "Deliver Supplies · Solari and Spy"),
    requires: ["bloodlines", "choam"], location: "deliverSupplies",
    acquire: { solari: 1, spy: 1 },
  },
  {
    id: "522", name: text("秘密 · 2 索拉里并摸 1 张", "Secrets · 2 Solari and draw 1"),
    requires: ["bloodlines", "choam"], location: "secrets",
    acquire: { solari: 2, draw: 1 },
  },
  {
    id: "523", name: text("收获 3+ · 2 索拉里和1名间谍", "Harvest 3+ · 2 Solari and Spy"),
    requires: ["bloodlines", "choam"], location: "harvestThree",
    acquire: { solari: 2, spy: 1 },
  },
  {
    id: "524", name: text("收获 4+ · 3 索拉里和1名间谍", "Harvest 4+ · 3 Solari and Spy"),
    requires: ["bloodlines", "choam"], location: "harvestFour",
    acquire: { solari: 3, spy: 1 },
  },
  {
    id: "525", name: text("香料精炼厂 · 2名士兵", "Spice Refinery · 2 troops"),
    requires: ["bloodlines", "choam"], location: "spiceRefinery",
    acquire: { troops: 2 },
  },
  {
    id: "526", name: text("最高委员会 · 召回特工", "High Council · Recall Agent"),
    requires: ["bloodlines", "choam"], location: "highCouncil",
    acquire: { recall: 1 },
  },
];

// Costs match the local tile faces. This variant resolves discount and timing
// powers as explicit rewards on purchase, activation or reveal.
export const technologies: Card[] = [
  {
    id: "162", name: text("进阶数据分析", "Advanced Data Analysis"),
    rules: text("购买本技术时，必须销毁版图上1名己方间谍。", "To buy this technology, trash 1 of your spies on the board."),
    cost: 3, requires: ["bloodlines", "technology"],
    round: { intrigue: 1 },
  },
  {
    id: "163", name: text("宇联商会运输", "CHOAM Transports"),
    rules: text("每完成一份契约摸1张牌。", "Draw a card whenever you fulfill a contract."),
    cost: 6, requires: ["bloodlines", "technology", "choam"],
    acquire: { contract: 1 },
    endgame: { condition: "fourContracts", points: 1 },
  },
  {
    id: "164", name: text("运载仓", "Delivery Bay"),
    cost: 3, requires: ["bloodlines", "technology"],
    acquire: { draw: 1 },
    passive: { condition: "command", solari: 2 },
  },
  {
    id: "165", name: text("非法武器", "Forbidden Weapons"),
    rules: text("购买本技术时，摧毁盾墙。", "When you buy this technology, breach the Shield Wall."),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { troops: 1 },
    passive: { ability: "weapons" },
  },
  {
    id: "166", name: text("基因锁保险库", "Gene-Locked Vault"),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { ability: "vault" },
  },
  {
    id: "167", name: text("球形灯", "Glowglobes"),
    rules: text("你可以私下查看自己的牌库顶牌。", "Privately inspect the top of your deck."),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { influence: 1 },
  },
  {
    id: "168", name: text("导航室", "Navigation Chamber"),
    rules: text("地点费用减少1香料或1索拉里。", "Pay 1 less spice or Solari for a board space."),
    cost: 5, requires: ["bloodlines", "technology"],
    acquire: { influence: 1 },
  },
  {
    id: "169", name: text("扑翼机舰队", "Ornithopter Fleet"),
    rules: text("将所有战斗图标视为扑翼机。", "Treat every battle icon as an ornithopter."),
    cost: 4, requires: ["bloodlines", "technology"],
    acquire: { troops: 2 },
  },
  {
    id: "170", name: text("监视室", "Panopticon"),
    rules: text("终局时，你在影响力不足2的每个阵营各提升1点影响力。", "At game end, gain 1 influence with each faction where you have less than 2 influence."),
    cost: 5, requires: ["bloodlines", "technology"],
    passive: { spy: 1, troops: 1 },
  },
  {
    id: "171", name: text("行星阵列", "Planetary Array"),
    rules: text("每赢得一场冲突，摸1张牌。", "Draw a card when you win a conflict."),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { trash: 1 },
  },
  {
    id: "172", name: text("塑钢刀", "Plasteel Blades"),
    rules: text("征召指挥官时可销毁本技术，额外学习1项技能。", "When you recruit a commander, you may trash this technology to learn 1 extra skill."),
    cost: 3, requires: ["bloodlines", "technology"],
    acquire: { solari: 4 },
  },
  {
    id: "173", name: text("快速空投舰", "Rapid Dropships"),
    rules: text("仅限特工回合。", "Agent turns only."),
    cost: 4, requires: ["bloodlines", "technology"],
    acquire: { troops: 2 },
    round: { deploy: 2 },
  },
  {
    id: "174", name: text("萨多卡指挥部", "Sardaukar High Command"),
    rules: text("征召指挥官少付1索拉里。", "Pay 1 less Solari to recruit commanders."),
    cost: 7, requires: ["bloodlines", "technology"],
    acquire: { points: 1 },
  },
  {
    id: "175", name: text("自毁信息", "Self-Destroying Messages"),
    cost: 4, requires: ["bloodlines", "technology"],
    acquire: { intrigue: 2 },
    passive: { persuasion: 1 },
  },
  {
    id: "176", name: text("伺服接收器", "Servo-Receivers"),
    rules: text("可用印戒派遣特工前往任一阵营。", "Signet Ring grants access to all four factions."),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { signet: true },
  },
  {
    id: "177", name: text("间谍无人机", "Spy Drones"),
    cost: 5, requires: ["bloodlines", "technology"],
    acquire: { ability: "doubleCover" },
    round: { solari: 1, bonus: { condition: "spy", trash: 1 } },
  },
  {
    id: "178", name: text("悬浮服", "Suspensor Suits"),
    cost: 3, requires: ["bloodlines", "technology"],
    rules: text("在你的回合，每获得1张阴谋，征召1名士兵。若本回合允许部署，立即部署该士兵。", "On your turn, recruit 1 troop for each intrigue you draw or steal. If you can deploy this turn, deploy that troop immediately."),
  },
  {
    id: "179", name: text("训练站", "Training Depot"),
    cost: 1, requires: ["bloodlines", "technology"],
    passive: { condition: "command", swords: 2 },
  },
];

// Two copies of each skill. The same seat cannot own both copies.
export const commanderSkills: Card[] = ([
  { id: "commanderDriven", name: text("目标明确", "Driven"), reveal: { spice: 1 } },
  { id: "commanderCharismatic", name: text("感召力", "Charismatic"), reveal: { persuasion: 1 } },
  { id: "commanderHardy", name: text("强健", "Hardy"), reveal: { troops: 1 } },
  { id: "commanderDesperate", name: text("孤注一掷", "Desperate"), reveal: { ability: "desperate" } },
  { id: "commanderFierce", name: text("凶猛", "Fierce"), combat: { swords: 1, bonus: { condition: "enemyWorm", swords: 1 } } },
  { id: "commanderCanny", name: text("精明", "Canny"), combat: { condition: "landsraadAgent", swords: 2 } },
  { id: "commanderLoyal", name: text("忠诚", "Loyal"), combat: { condition: "emperorThree", swords: 2 } },
] satisfies Card[]).map((skill: Card) => ({ ...skill, copies: 2, requires: ["bloodlines"] }));
