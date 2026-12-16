import { text, type Card } from "./catalog";

// Only public contracts are in this pool. The ten Ix starters and the two
// private Shaddam contracts never enter the public market.
export const contracts: Card[] = [
  {
    id: "501", name: text("即刻 · 2 宇宙索", "Immediate · 2 Solari"),
    requires: ["choam"],
    acquire: { solari: 2 },
  },
  {
    id: "504", name: text("公会运输舰 · 2 兵", "Heighliner · 2 troops"),
    requires: ["choam"], location: "heighliner",
    acquire: { troops: 2 },
  },
  {
    id: "505", name: text("公会运输舰 · 2 水", "Heighliner · 2 water"),
    requires: ["choam"], location: "heighliner",
    acquire: { water: 2 },
  },
  {
    id: "506", name: text("谍报 · 3 宇宙索", "Espionage · 3 Solari"),
    requires: ["choam"], location: "espionage",
    acquire: { solari: 3 },
  },
  {
    id: "507", name: text("收获 4+ · 4 宇宙索", "Harvest 4+ · 4 Solari"),
    requires: ["choam"], location: "harvestFour",
    acquire: { solari: 4 },
  },
  {
    id: "508", name: text("收获 3+ · 3 宇宙索", "Harvest 3+ · 3 Solari"),
    requires: ["choam"], location: "harvestThree",
    acquire: { solari: 3 },
  },
  {
    id: "509", name: text("研究站 · 3 宇宙索", "Research Station · 3 Solari"),
    requires: ["choam"], location: "researchStation",
    acquire: { solari: 3 },
  },
  {
    id: "510", name: text("研究站 · 2 宇宙索 1 间谍", "Research Station · 2 Solari and Spy"),
    requires: ["choam"], location: "researchStation",
    acquire: { solari: 2, spy: 1 },
  },
  {
    id: "511", name: text("厄拉奇恩 · 1 兵 1 间谍", "Arrakeen · Troop and Spy"),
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
    id: "515", name: text("最高委员会 · 3 宇宙索", "High Council · 3 Solari"),
    requires: ["choam"], location: "highCouncil",
    acquire: { solari: 3 },
  },
  {
    id: "516", name: text("最高委员会 · 姐妹会影响力", "High Council · Sisterhood influence"),
    requires: ["choam"], location: "highCouncil",
    acquire: { sisterhood: 1 },
  },
  {
    id: "517", name: text("购入「香料永流传」· 公会影响力与 3 宇宙索", "Acquire The Spice Must Flow · Guild influence and 3 Solari"),
    requires: ["choam"], location: "spiceMustFlow",
    acquire: { guild: 1, solari: 3 },
  },
  {
    id: "518", name: text("运送资源 · 3 宇宙索", "Deliver Supplies · 3 Solari"),
    requires: ["choam"], location: "deliverSupplies",
    acquire: { solari: 3 },
  },
  {
    id: "519", name: text("缔结盟约 · 2 宇宙索 2 兵", "Earn Any Alliance · 2 Solari and 2 troops"),
    requires: ["bloodlines", "choam"], location: "alliance",
    acquire: { solari: 2, troops: 2 },
  },
  {
    id: "520", name: text("即刻 · 销毁 1 张阴谋换新并摸牌", "Immediate · Trash 1 intrigue to replace it and draw"),
    requires: ["bloodlines", "choam"],
    acquire: { intrigue: 1, draw: 1 },
  },
  {
    id: "521", name: text("运送资源 · 1 宇宙索 1 间谍", "Deliver Supplies · Solari and Spy"),
    requires: ["bloodlines", "choam"], location: "deliverSupplies",
    acquire: { solari: 1, spy: 1 },
  },
  {
    id: "522", name: text("秘密 · 2 宇宙索并摸 1 张", "Secrets · 2 Solari and draw 1"),
    requires: ["bloodlines", "choam"], location: "secrets",
    acquire: { solari: 2, draw: 1 },
  },
  {
    id: "523", name: text("收获 3+ · 2 宇宙索 1 间谍", "Harvest 3+ · 2 Solari and Spy"),
    requires: ["bloodlines", "choam"], location: "harvestThree",
    acquire: { solari: 2, spy: 1 },
  },
  {
    id: "524", name: text("收获 4+ · 3 宇宙索 1 间谍", "Harvest 4+ · 3 Solari and Spy"),
    requires: ["bloodlines", "choam"], location: "harvestFour",
    acquire: { solari: 3, spy: 1 },
  },
  {
    id: "525", name: text("香料精炼厂 · 2 兵", "Spice Refinery · 2 troops"),
    requires: ["bloodlines", "choam"], location: "spiceRefinery",
    acquire: { troops: 2 },
  },
  {
    id: "526", name: text("最高委员会 · 召回特使", "High Council · Recall Agent"),
    requires: ["bloodlines", "choam"], location: "highCouncil",
    acquire: { recall: 1 },
  },
];

// Costs match the local tile faces. This variant resolves discount and timing
// powers as explicit rewards on purchase, activation or reveal.
export const technologies: Card[] = [
  {
    id: "162", name: text("进阶数据分析", "Advanced Data Analysis"),
    cost: 3, requires: ["bloodlines", "technology"],
    round: { condition: "spy", intrigue: 1 },
  },
  {
    id: "163", name: text("宇联商会运输", "CHOAM Transports"),
    cost: 6, requires: ["bloodlines", "technology", "choam"],
    acquire: { contract: 1 },
    round: { condition: "contract", draw: 1 },
  },
  {
    id: "164", name: text("运载仓", "Delivery Bay"),
    cost: 3, requires: ["bloodlines", "technology"],
    acquire: { draw: 1 },
    passive: { condition: "command", solari: 2 },
  },
  {
    id: "165", name: text("非法武器", "Forbidden Weapons"),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { troops: 1 },
    round: { spice: -1, swords: 3 },
  },
  {
    id: "166", name: text("基因锁保险库", "Gene-Locked Vault"),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { intrigue: 1 },
  },
  {
    id: "167", name: text("球形灯", "Glowglobes"),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { influence: 1 },
  },
  {
    id: "168", name: text("导航室", "Navigation Chamber"),
    cost: 5, requires: ["bloodlines", "technology"],
    acquire: { influence: 1 },
    round: { solari: 1 },
  },
  {
    id: "169", name: text("扑翼机舰队", "Ornithopter Fleet"),
    cost: 4, requires: ["bloodlines", "technology"],
    acquire: { troops: 2 },
    passive: { condition: "unit", swords: 1 },
  },
  {
    id: "170", name: text("监视室", "Panopticon"),
    cost: 5, requires: ["bloodlines", "technology"],
    passive: { spy: 1, troops: 1 },
  },
  {
    id: "171", name: text("行星阵列", "Planetary Array"),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { trash: 1 },
    round: { condition: "sixStrength", draw: 1 },
  },
  {
    id: "172", name: text("塑钢刀", "Plasteel Blades"),
    cost: 3, requires: ["bloodlines", "technology"],
    acquire: { solari: 4 },
    passive: { condition: "commander", swords: 1 },
  },
  {
    id: "173", name: text("快速空投舰", "Rapid Dropships"),
    cost: 4, requires: ["bloodlines", "technology"],
    acquire: { troops: 2 },
    round: { deploy: 2 },
  },
  {
    id: "174", name: text("萨多卡指挥部", "Sardaukar High Command"),
    cost: 7, requires: ["bloodlines", "technology"],
    acquire: { points: 1 },
    passive: { condition: "commander", solari: 1 },
  },
  {
    id: "175", name: text("自毁信息", "Self-Destroying Messages"),
    cost: 4, requires: ["bloodlines", "technology"],
    acquire: { intrigue: 2 },
    passive: { persuasion: 1 },
  },
  {
    id: "176", name: text("伺服接收器", "Servo-Receivers"),
    cost: 2, requires: ["bloodlines", "technology"],
    acquire: { signet: true },
  },
  {
    id: "177", name: text("间谍无人机", "Spy Drones"),
    cost: 5, requires: ["bloodlines", "technology"],
    acquire: { spy: 2 },
    round: { solari: 1, bonus: { condition: "spy", trash: 1 } },
  },
  {
    id: "178", name: text("悬浮服", "Suspensor Suits"),
    cost: 3, requires: ["bloodlines", "technology"],
    round: { condition: "unit", troops: 1, deploy: 1 },
  },
  {
    id: "179", name: text("训练站", "Training Depot"),
    cost: 1, requires: ["bloodlines", "technology"],
    passive: { condition: "command", swords: 2 },
  },
];

// This variant has fourteen distinct skills. The two named by the tutorial
// retain their reveal rewards. The remaining abilities are original to this set.
export const commanderSkills: Card[] = [
  {
    id: "commanderDriven", name: text("目标明确", "Driven"),
    requires: ["bloodlines"], reveal: { spice: 1 },
  },
  {
    id: "commanderCharismatic", name: text("感召力", "Charismatic"),
    requires: ["bloodlines"], reveal: { persuasion: 1 },
  },
  {
    id: "commanderResupply", name: text("补给线", "Supply Line"),
    requires: ["bloodlines"], reveal: { water: 1 },
  },
  {
    id: "commanderStipend", name: text("军饷", "Field Pay"),
    requires: ["bloodlines"], reveal: { solari: 2 },
  },
  {
    id: "commanderReinforcement", name: text("后备军", "Reserves"),
    requires: ["bloodlines"], reveal: { troops: 1 },
  },
  {
    id: "commanderWatch", name: text("前沿哨兵", "Forward Watch"),
    requires: ["bloodlines"], reveal: { spy: 1 },
  },
  {
    id: "commanderDispatch", name: text("密令", "Secret Orders"),
    requires: ["bloodlines"], reveal: { condition: "command", intrigue: 1 },
  },
  {
    id: "commanderPatron", name: text("皇室赞助", "Royal Patronage"),
    requires: ["bloodlines"], reveal: { condition: "emperor", persuasion: 2 },
  },
  {
    id: "commanderVanguard", name: text("先锋", "Vanguard"),
    requires: ["bloodlines"], combat: { swords: 1 },
  },
  {
    id: "commanderFormation", name: text("合围", "Encirclement"),
    requires: ["bloodlines"], combat: { condition: "threeUnits", swords: 2 },
  },
  {
    id: "commanderDesert", name: text("沙海协同", "Desert Maneuvers"),
    requires: ["bloodlines"], combat: { condition: "sandworm", swords: 3 },
  },
  {
    id: "commanderCounterintelligence", name: text("谍报优势", "Intelligence Advantage"),
    requires: ["bloodlines"], combat: { condition: "twoSpies", swords: 3 },
  },
  {
    id: "commanderAllies", name: text("联军", "Coalition"),
    requires: ["bloodlines"], combat: { condition: "alliance", swords: 2 },
  },
  {
    id: "commanderCouncil", name: text("议席卫队", "Council Guard"),
    requires: ["bloodlines"], combat: { condition: "council", swords: 2 },
  },
];
