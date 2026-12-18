import { text, type Card } from "./catalog";

// Jessica changes faces in play. Only her starting face enters the draft.
export const leaders: Card[] = [
  {
    id: "180", name: text("穆阿迪布", "Muad’Dib, standard-game leader"),
    agent: { draw: 1 },
    passive: { condition: "sandworm", intrigue: 1 },
  },
  {
    id: "194", name: text("安珀·梅图莉夫人", "Lady Amber Metulli"),
    agent: { solari: 1, bonus: { condition: "alliance", spice: 1 } }, passive: { ability: "withdraw" },
  },
  {
    id: "195", name: text("菲德-罗萨·哈克南", "Feyd-Rautha Harkonnen"),
    agent: { ability: "train" }, passive: { ability: "recallSpy" },
  },
  {
    id: "196", name: text("伊勒琅公主", "Princess Irulan"),
    agent: { ability: "irulan" },
  },
  {
    id: "197", name: text("斯塔班·图克", "Staban Tuek"),
    agent: { ability: "staban" },
  },
  {
    id: "198", name: text("玛戈·芬伦夫人", "Lady Margot Fenring"),
    agent: { ability: "citySpy" },
  },
  {
    id: "199", name: text("格尼·哈莱克", "Gurney Halleck"),
    agent: { troops: 1 },
    passive: { condition: "sixStrength", persuasion: 1 },
  },
  {
    id: "200", name: text("杰西卡夫人", "Lady Jessica"),
    agent: { ability: "remember" },
  },
  {
    id: "202", name: text("沙达姆·科瑞诺四世", "Shaddam Corrino IV"),
    requires: ["choam"],
    agent: { ability: "shaddam" },
  },
  {
    id: "185", name: text("圣母海伦·莫希阿姆", "Gaius Helen Mohiam"),
    requires: ["bloodlines"],
    agent: { ability: "mohiam" },
  },
  {
    id: "186", name: text("领航员亚孔", "Steersman Y’rkoon"),
    rules: text("开局时没有水和印戒。从5张导航牌中按顺序选择4张。每当你在任一阵营的影响力升至2，结算下一张导航牌。每回合累计获得至少3香料时，摸1张牌，仅触发一次。",
      "Start without water or the Signet Ring. Choose 4 of 5 Navigation cards in order. Each time you reach 2 influence with a faction, resolve the next Navigation card. Once per turn, when you gain a total of at least 3 spice, draw 1 card."),
    requires: ["bloodlines"],
  },
  {
    id: "187", name: text("彼得·德伏莱", "Piter De Vries"),
    requires: ["bloodlines"],
    rules: text("每轮开始时，获得1张扭曲阴谋。对手可以像偷取普通阴谋一样偷取它。本回合不能部署用印戒征召的士兵。", "At the start of each round, gain 1 Twisted Intrigue. Opponents can steal it like a regular intrigue. You cannot deploy the troop you recruit with the Signet Ring this turn."),
    agent: { troops: 1 },
  },
  {
    id: "188", name: text("埃斯马·图克", "Esmar Tuek"),
    rules: text("加入图克的穴地。你前往此处时，获得1索拉里。对手前往此处时，你获得1张阴谋。",
      "Add Tuek’s Sietch. When you visit it, gain 1 Solari. When an opponent visits it, gain 1 intrigue."),
    requires: ["bloodlines"],
    agent: { ability: "smuggleSpice" },
  },
  {
    id: "189", name: text("哈西米尔·芬伦伯爵", "Count Hasimir Fenring"),
    requires: ["bloodlines"],
    agent: { ability: "fenring" },
  },
  {
    id: "190", name: text("契妮", "Chani"),
    rules: text("每有1名士兵或指挥官撤出战场或在战场损失，轨道前进1格。到达或经过第3格时获得1香料。到达第8格时获得1水，轨道归零。", "Advance 1 space per troop or commander that retreats or is lost in combat. At or past space 3, gain 1 spice once. At space 8, gain 1 water and reset the track."),
    requires: ["bloodlines"],
    agent: { ability: "tactics" },
  },
  {
    id: "191", name: text("伊克斯人科塔·奥达克斯", "Kota Odax of Ix"),
    requires: ["bloodlines", "technology"],
    acquire: { ability: "reserveTech" }, agent: { ability: "kota" },
  },
  {
    id: "192", name: text("邓肯·艾达荷", "Duncan Idaho"),
    rules: text("剑术大师费用减少2索拉里。", "Pay 2 less Solari at Swordmaster."),
    requires: ["bloodlines"],
    agent: { ability: "battleAgent" },
  },
  {
    id: "193", name: text("列特·凯恩斯", "Liet Kynes"),
    rules: text("前往泰布穴地时，忽略弗雷曼影响力要求。每当你要召唤1条沙虫，改为获得1香料和1张阴谋，还可销毁1张牌。", "Ignore the Fremen influence requirement at Sietch Tabr. Instead of each sandworm, gain 1 spice and 1 intrigue. You may also trash 1 card per sandworm."),
    requires: ["bloodlines"],
    agent: { ability: "kynes" },
  },
];

export const reverendMother: Card = {
  id: "201", name: text("圣母杰西卡", "Reverend Mother Jessica"), agent: { ability: "convert" },
};
