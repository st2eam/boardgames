import { text, type Card } from "./catalog";

// Alternative timings on a single face spend the same card. Adapted effects
// keep the engine's listed costs and conditions, without parsing ranking text.
// Battle-icon exchanges use the resource option in this ruleset.
export const intrigueCards: Card[] = [
  {
    id: "109", name: text("灵活战术", "Adaptive Tactics"),
    requires: ["bloodlines"],
    agent: { spice: -1, troops: 1, deploy: 1 },
  },
  {
    id: "110", name: text("战场研究", "Battlefield Research"),
    requires: ["bloodlines", "technology"],
    endgame: { condition: "threeTechnology", points: 1 },
  },
  {
    id: "111", name: text("强硬谈判", "Coercive Negotiation"),
    requires: ["bloodlines", "choam"],
    agent: { condition: "threeUnits", contract: 1 },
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
  },
  {
    id: "114", name: text("虚假命令", "False Orders"),
    requires: ["bloodlines"],
    agent: { spy: 1 },
  },
  {
    id: "115", name: text("掌控厄拉科斯", "Grasp Arrakis"),
    requires: ["bloodlines"],
    combat: { swords: 3 },
  },
  {
    id: "116", name: text("仪仗队", "Honor Guard"),
    requires: ["bloodlines"],
    agent: { troops: 1, bonus: { condition: "commander", solari: 1 } },
  },
  {
    id: "117", name: text("内部消息", "Insider Information"),
    requires: ["bloodlines"],
    agent: { condition: "spy", trash: 1, draw: 1 },
  },
  {
    id: "118", name: text("快速工程", "Rapid Engineering"),
    requires: ["bloodlines", "technology"],
    agent: { condition: "threeTechnology", influence: 2 },
  },
  {
    id: "119", name: text("投桃报李", "Return the Favor"),
    requires: ["bloodlines"],
    combat: { swords: 1, bonus: { condition: "alliance", swords: 3 } },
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
  },
  {
    id: "122", name: text("夺取生产权", "Seize Production"),
    requires: ["bloodlines"],
    agent: { solari: 2, bonus: { condition: "commander", spice: 1 } },
  },
  {
    id: "123", name: text("潜伏特工", "Sleeper Unit"),
    requires: ["bloodlines"],
    agent: { solari: -1, spy: 1 },
  },
  {
    id: "124", name: text("脆弱的纽带", "Tenuous Bond"),
    requires: ["bloodlines"],
    combat: { swords: 3, trash: 1 },
  },
  {
    id: "125", name: text("强者生存", "The Strong Survive"),
    requires: ["bloodlines"],
    combat: { swords: 3 },
  },
  {
    id: "126", name: text("撤军协议", "Withdrawal Agreement"),
    requires: ["bloodlines"],
    combat: { condition: "threeUnits", influence: 1 },
  },
  {
    id: "127", name: text("穴地仪式", "Sietch Ritual"),
    agent: { sisterhood: 1 },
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
  },
  {
    id: "131", name: text("爆破", "Detonation"),
    agent: { deploy: 4 },
  },
  {
    id: "132", name: text("启程前往厄拉科斯", "Depart for Arrakis"),
    agent: { spice: -2, troops: 3, bonus: { condition: "guild", draw: 1 } },
  },
  {
    id: "133", name: text("巧计", "Cunning"),
    agent: { draw: 1 },
  },
  {
    id: "134", name: text("机会主义", "Opportunism"),
    agent: { condition: "alliance", solari: -4, points: 1 },
  },
  {
    id: "135", name: text("改换门庭", "Change Allegiances"),
    agent: { spice: -3, influence: 1 },
  },
  {
    id: "136", name: text("特殊任务", "Special Mission"),
    agent: { spy: 1 },
  },
  {
    id: "137", name: text("意外的盟友", "Unexpected Allies"),
    agent: { water: -2, sandworm: 1 },
  },
  {
    id: "138", name: text("征召令", "Call to Arms"),
    agent: { troops: 1 },
  },
  {
    id: "139", name: text("买通门路", "Buy Access"),
    agent: { solari: -5, influence: 2 },
  },
  {
    id: "140", name: text("帝国政治", "Imperium Politics"),
    agent: { solari: -1, emperor: 1 },
  },
  {
    id: "141", name: text("沙达姆的青睐", "Shaddam’s Favor"),
    agent: { troops: 1, bonus: { condition: "emperor", solari: 3 } },
  },
  {
    id: "142", name: text("情报报告", "Intelligence Report"),
    agent: { draw: 1, bonus: { condition: "twoSpies", draw: 1 } },
  },
  {
    id: "143", name: text("操纵", "Manipulate"),
    agent: { persuasion: 1 },
  },
  {
    id: "144", name: text("声东击西", "Distraction"),
    agent: { condition: "threeUnits", spy: 1 },
  },
  {
    id: "145", name: text("市场机遇", "Market Opportunity"),
    agent: { spice: -2, solari: 5 },
  },
  {
    id: "146", name: text("转入地下", "Go to Ground"),
    combat: { condition: "unit", spy: 1 },
  },
  {
    id: "147", name: text("应变计划", "Contingency Plan"),
    agent: { solari: 2 },
    combat: { swords: 3 },
  },
  {
    id: "148", name: text("激起敬畏", "Inspire Awe"),
    agent: { persuasion: 2, bonus: { condition: "sandworm", persuasion: 1 } },
  },
  {
    id: "149", name: text("寻找弱点", "Find Weakness"),
    combat: { swords: 2, bonus: { condition: "spy", swords: 3 } },
  },
  {
    id: "150", name: text("香料即力量", "Spice Is Power"),
    combat: { spice: -3, swords: 6 },
  },
  {
    id: "151", name: text("吞噬", "Devour"),
    combat: { swords: 2, bonus: { condition: "sandworm", swords: 2, trash: 1 } },
  },
  {
    id: "152", name: text("留下印象", "Impress"),
    combat: { swords: 2 },
  },
  {
    id: "153", name: text("收网", "Spring the Trap"),
    combat: { condition: "twoSpies", swords: 5 },
  },
  {
    id: "154", name: text("秘术战斗", "Weirding Combat"),
    combat: { swords: 3, bonus: { condition: "sisterhood", swords: 2 } },
  },
  {
    id: "155", name: text("战术选择", "Tactical Option"),
    combat: { swords: 2 },
  },
  {
    id: "156", name: text("非常手段", "Questionable Methods"),
    combat: { swords: 1, bonus: { condition: "alliance", swords: 2 } },
  },
  {
    id: "157", name: text("沙漠鼠", "Desert Mouse"),
    agent: { spice: 1 },
  },
  {
    id: "158", name: text("扑翼机", "Ornithopter"),
    agent: { spice: 1 },
  },
  {
    id: "159", name: text("晶牙匕首", "Crysknife"),
    agent: { spice: 1 },
  },
  {
    id: "160", name: text("暗中结盟", "Shadow Alliance"),
    endgame: { condition: "alliance", points: 1 },
  },
  {
    id: "161", name: text("确保香料贸易", "Secure Spice Trade"),
    endgame: { condition: "spiceMustFlowPair", points: 1, spice: 2 },
  },
  {
    id: "447", name: text("借势", "Leverage"),
    requires: ["choam"],
    agent: { condition: "maker", contract: 1, solari: 1 },
  },
  {
    id: "448", name: text("宇联商会撑腰", "Backed by CHOAM"),
    requires: ["choam"],
    combat: { condition: "twoContracts", swords: 4 },
  },
  {
    id: "449", name: text("达成协议", "Reach Agreement"),
    requires: ["choam"],
    combat: { condition: "unit", contract: 1 },
  },
  {
    id: "450", name: text("宇联商会分红", "CHOAM Profits"),
    requires: ["choam"],
    endgame: { condition: "fourContracts", points: 1 },
  },
];
