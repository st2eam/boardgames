import { text, type Card } from "./catalog";

// Numbers refer to the file names in the Y’rkoon gallery, not its display order.
// The short names are local labels. The physical cards are untitled.
export const navigationCards: Card[] = [
  { id: "navigation1", name: text("01 · 外交", "01 · Diplomacy"),
    rules: text("获得1香料，或付2索拉里，选择另一个影响力至少为2的阵营，影响力+1。",
      "Gain 1 spice or pay 2 Solari to advance in another faction where you have at least 2 influence.") },
  { id: "navigation2", name: text("02 · 谍网", "02 · Spy network"),
    rules: text("放置1名间谍，或召回1名间谍，获得1张阴谋和2香料。",
      "Place a spy or recall a spy for 1 intrigue and 2 spice.") },
  { id: "navigation3", name: text("03 · 议席", "03 · Counsel"),
    rules: text("获得2索拉里。若在第4格，此后每次揭示额外获得1说服力。",
      "Gain 2 Solari. In slot 4, also gain 1 persuasion on every reveal from now on.") },
  { id: "navigation4", name: text("04 · 香料永流传", "04 · The Spice Must Flow"),
    rules: text("获得1香料。若在第1格，可改为付1水获得「香料永流传」。",
      "Gain 1 spice. In slot 1 you may instead pay 1 water to acquire The Spice Must Flow.") },
  { id: "navigation5", name: text("05 · 精简", "05 · Prune"),
    rules: text("可销毁1张牌。若其费用至少为1，获得2香料。",
      "You may trash a card. Gain 2 spice if its printed cost is at least 1.") },
  { id: "navigation6", name: text("06 · 征兵", "06 · Recruit"),
    rules: text("征召1兵，或付3索拉里征召3兵。", "Recruit 1 troop or pay 3 Solari to recruit 3 troops.") },
  { id: "navigation7", name: text("07 · 同盟", "07 · Alliance"),
    rules: text("获得1香料。持有同盟时，另获得1张阴谋。",
      "Gain 1 spice and, if you have an alliance, 1 intrigue.") },
  { id: "navigation8", name: text("08 · 公会", "08 · Guild"),
    rules: text("获得1水。若因宇航公会影响力达到2而触发，另获得1香料。",
      "Gain 1 water, plus 1 spice if the Spacing Guild triggered this card.") },
  { id: "navigation9", name: text("09 · 声望", "09 · Prestige"),
    rules: text("摸1张牌，或付5香料获得1胜利点。", "Draw a card or pay 5 spice for 1 victory point.") },
  { id: "navigation10", name: text("10 · 调动", "10 · Realignment"),
    rules: text("可先失去1点任意阵营影响力，再获得1点任意阵营影响力。",
      "You may lose 1 influence in a faction to gain 1 influence in a faction.") },
];
