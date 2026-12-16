import { text, type Card } from "./catalog";

// One entry per selectable leader. Face 201 is the reverse of 200, not a second leader.
// Signet powers are agent effects. The adaptation replaces private side decks,
// personal boards and progress tracks with setup or reveal effects.
export const leaders: Card[] = [
  {
    id: "180", name: text("穆阿迪布", "Muad’Dib, standard-game leader"),
    agent: { draw: 1 },
    passive: { condition: "sandworm", intrigue: 1 },
  },
  {
    id: "194", name: text("安珀·梅图莉夫人", "Lady Amber Metulli"),
    agent: { solari: 1, bonus: { condition: "alliance", spice: 1 } },
    passive: { condition: "unit", troops: 1 },
  },
  {
    id: "195", name: text("菲德-罗萨·哈克南", "Feyd-Rautha Harkonnen"),
    agent: { spy: 1 },
    passive: { condition: "spy", swords: 2 },
  },
  {
    id: "196", name: text("伊勒琅公主", "Princess Irulan"),
    acquire: { intrigue: 1 },
    agent: { trash: 1, bonus: { condition: "emperor", spice: 1 } },
  },
  {
    id: "197", name: text("斯塔班·图克", "Staban Tuek"),
    agent: { spy: 1 },
    passive: { condition: "twoSpies", spice: 1 },
  },
  {
    id: "198", name: text("玛戈·芬伦夫人", "Lady Margot Fenring"),
    acquire: { spice: 2 },
    agent: { spy: 1 },
  },
  {
    id: "199", name: text("格尼·哈莱克", "Gurney Halleck"),
    agent: { troops: 1 },
    passive: { condition: "sixStrength", persuasion: 1 },
  },
  {
    id: "200", name: text("杰西卡夫人", "Lady Jessica"),
    agent: { intrigue: 1 },
    passive: { condition: "sisterhood", persuasion: 1 },
  },
  {
    id: "202", name: text("沙达姆·科瑞诺四世", "Shaddam Corrino IV"),
    requires: ["choam"],
    acquire: { contract: 1 },
    agent: { solari: 1, troops: 1 },
  },
  {
    id: "185", name: text("圣母海伦·莫希阿姆", "Gaius Helen Mohiam"),
    requires: ["bloodlines"],
    agent: { spy: 1 },
    passive: { condition: "spy", persuasion: 1 },
  },
  {
    id: "186", name: text("领航员亚孔", "Steersman Y’rkoon"),
    requires: ["bloodlines"],
    agent: { draw: 1 },
    passive: { condition: "guild", spice: 1 },
  },
  {
    id: "187", name: text("彼得·德伏莱", "Piter De Vries"),
    requires: ["bloodlines"],
    agent: { troops: 1 },
    passive: { condition: "unit", intrigue: 1 },
  },
  {
    id: "188", name: text("埃斯马·图克", "Esmar Tuek"),
    requires: ["bloodlines"],
    acquire: { solari: 2 },
    agent: { spice: 1 },
  },
  {
    id: "189", name: text("哈西米尔·芬伦伯爵", "Count Hasimir Fenring"),
    requires: ["bloodlines"],
    agent: { trash: 1 },
    passive: { condition: "emperor", solari: 1 },
  },
  {
    id: "190", name: text("契妮", "Chani"),
    requires: ["bloodlines"],
    agent: { draw: 1, bonus: { condition: "fremen", draw: 1 } },
    passive: { condition: "threeUnits", spice: 1 },
  },
  {
    id: "191", name: text("伊克斯人科塔·奥达克斯", "Kota Odax of Ix"),
    requires: ["bloodlines", "technology"],
    acquire: { spice: 1 },
    agent: { spice: 1 },
  },
  {
    id: "192", name: text("邓肯·艾达荷", "Duncan Idaho"),
    requires: ["bloodlines"],
    acquire: { solari: 2 },
    agent: { swords: 2 },
  },
  {
    id: "193", name: text("列特·凯恩斯", "Liet Kynes"),
    requires: ["bloodlines"],
    agent: { water: 1 },
    passive: { condition: "sandworm", spice: 1 },
  },
];
