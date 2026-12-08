export type RankingLocale = "en" | "zh";
export type RankingTier = "S" | "A" | "B" | "C";
export type RankingModule = "choam" | "tech" | "reserve";
export type RankingStyle =
  | "spies" | "alliances" | "guild" | "cycling" | "command"
  | "contracts" | "council" | "tech" | "fremen" | "combat";

export interface RankingEntry {
  id: string;
  tier: RankingTier;
  source: string;
  cost?: number;
  module?: RankingModule;
  style: RankingStyle;
  en: { name: string; note: string };
  zh: { name: string; note: string };
}

export interface Rankings {
  cards: RankingEntry[];
  leaders: RankingEntry[];
}
