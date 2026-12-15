export type RankingLocale = "en" | "zh";
export type RankingTier = "S" | "A" | "B" | "C" | "D" | "unrated";
export type RankingModule = "choam" | "tech" | "reserve" | "ix" | "shaddam";
export type RankingStyle =
  | "spies" | "alliances" | "guild" | "cycling" | "command"
  | "contracts" | "council" | "tech" | "fremen" | "combat";

interface EntryText {
  name: string;
  note: string;
  stats?: string;
  ability?: string;
  base?: string;
  basis?: string;
}

export interface RankingEntry {
  boxes?: string[];
  tags?: Record<string, string[]>;
  alias?: string;
  plate?: boolean;
  id: string;
  tier: RankingTier;
  source: string;
  cost?: number;
  module?: RankingModule;
  videoAt?: number;
  style?: RankingStyle;
  details?: RankingCardDetails;
  en: EntryText;
  zh: EntryText;
}

export type Rankings = Record<string, RankingEntry[]>;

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
