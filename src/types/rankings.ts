export type RankingLocale = "en" | "zh";
export type RankingTier = "S" | "A" | "B" | "C" | "D" | "unrated";
export type RankingModule = "choam" | "tech" | "reserve" | "ix" | "shaddam";
export type RankingStyle =
  | "spies" | "alliances" | "guild" | "cycling" | "command"
  | "contracts" | "council" | "tech" | "fremen" | "combat";

export interface RankingEntry {
  id: string;
  tier: RankingTier;
  source: string;
  cost?: number;
  module?: RankingModule;
  videoAt?: number;
  style?: RankingStyle;
  details?: RankingCardDetails;
  en: { name: string; note: string };
  zh: { name: string; note: string };
}

export interface Rankings {
  cards: RankingEntry[];
  leaders: RankingEntry[];
  tech: RankingEntry[];
  contracts: RankingEntry[];
  intrigues: RankingEntry[];
}

export type RankingFaction = "emperor" | "guild" | "sisterhood" | "fremen";
export type RankingAccess = RankingFaction | "landsraad" | "city" | "spiceTrade" | "spy";
export type RankingEffectTiming = "acquire" | "passive" | "agent" | "reveal" | "setup" | "leader" | "signet" | "reverse";

export interface RankingCardDetails {
  factions?: RankingFaction[];
  access?: RankingAccess[];
  persuasion?: number;
  swords?: number;
  effects: { timing: RankingEffectTiming; en: string; zh: string }[];
}
