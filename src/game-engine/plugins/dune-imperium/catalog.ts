export type Text = { zh: string; en: string };
export const text = (zh: string, en: string): Text => ({ zh, en });
export const factions = ["emperor", "guild", "sisterhood", "fremen"] as const;
export type Faction = typeof factions[number];
export type Access = Faction | "landsraad" | "city" | "spiceTrade" | "spy";
export type Expansion = "choam" | "bloodlines" | "technology";
export type Condition = "fourGarrison" | "completedThisTurn" | "guildThree" | "sisterhoodThree" | "rivalAlliance" | "deployedThree" | "gainedSpice" | "emperorThree" | "landsraadAgent" | "enemyWorm" | "twoSpice" | "twoTechnology" | "bond" | "swordmaster" | "unit" | "alliance" | "maker" | "spy" | "council" | Faction |
  "command" | "contract" | "sandworm" | "commander" | "technology" | "fourContracts" |
  "twoSpies" | "threeUnits" | "sixStrength" | "twoContracts" | "threeWater" | "threeTechnology" | "spiceMustFlowPair";
export interface Effect extends Partial<Record<Faction, number>> {
  ability?: string;
  mobilize?: number;
  spice?: number;
  water?: number;
  solari?: number;
  troops?: number;
  draw?: number;
  intrigue?: number;
  persuasion?: number;
  swords?: number;
  points?: number;
  spy?: number;
  contract?: number;
  deploy?: number;
  sandworm?: number;
  trash?: number;
  influence?: number;
  recall?: number;
  signet?: boolean;
  trashSelf?: boolean;
  condition?: Condition;
  bonus?: Effect;
}
export interface Card {
  id: string;
  name: Text;
  requires?: Expansion[];
  access?: Access[];
  cost?: number;
  copies?: number;
  factions?: Faction[];
  rules?: Text;
  agent?: Effect;
  reveal?: Effect;
  acquire?: Effect;
  combat?: Effect;
  endgame?: Effect;
  round?: Effect;
  passive?: Effect;
  location?: string;
}
export const accessNames: Record<Access, Text> = {
  emperor: text("皇帝", "Emperor"), guild: text("宇航公会", "Guild"),
  sisterhood: text("姐妹会", "Bene Gesserit"), fremen: text("弗雷曼", "Fremen"),
  landsraad: text("兰兹拉德", "Landsraad"), city: text("城市", "City"),
  spiceTrade: text("香料贸易", "Spice trade"), spy: text("间谍", "Spy"),
};
