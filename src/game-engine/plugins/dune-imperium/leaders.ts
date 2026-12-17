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
    rules: text("开局无水、无印戒。从5张导航牌中选4张排序。每当任一阵营影响力升至2，依次结算下一张。单回合累计获得至少3香料时摸1张牌。",
      "Start without water or the Signet Ring. Order 4 of 5 Navigation cards. Resolve the next when you reach 2 influence with a faction. Draw once on gaining 3 or more spice in a turn."),
    requires: ["bloodlines"],
  },
  {
    id: "187", name: text("彼得·德伏莱", "Piter De Vries"),
    requires: ["bloodlines"],
    rules: text("每轮开始抽1张扭曲阴谋，和普通阴谋一样可被窃取。印戒征召的士兵本回合无法部署。", "Draw a Twisted Intrigue each round. It can be stolen. Your Signet recruit cannot deploy this turn."),
    agent: { troops: 1 },
  },
  {
    id: "188", name: text("埃斯马·图克", "Esmar Tuek"),
    rules: text("增设图克的穴地。自己前往时获得1索拉里，对手前往时你获得1张阴谋。",
      "Add Tuek’s Sietch. Gain 1 Solari when you visit it and 1 intrigue when a rival visits."),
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
    rules: text("撤退或损失部队时推进轨道，第3格得香料，第8格得水并重置。", "Advance per retreat or loss. Gain spice at 3 and water at 8, then reset."),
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
    rules: text("忽略泰布穴地门槛。每次召虫改为销毁1牌、拿1香料和1阴谋。", "Ignore the Sietch Tabr threshold. Replace each worm with a trash, spice and intrigue."),
    requires: ["bloodlines"],
    agent: { ability: "kynes" },
  },
];

export const reverendMother: Card = {
  id: "201", name: text("圣母杰西卡", "Reverend Mother Jessica"), agent: { ability: "convert" },
};
