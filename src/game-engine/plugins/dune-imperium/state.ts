import type { Action } from "@/game-engine/core";
import type { Effect, Expansion, Faction, Text } from "./catalog";

export interface DuneConfig {
  playerIds: string[];
  playerNames: Record<string, string>;
  seed: string;
  enabledExpansions?: Expansion[];
}
export type Phase = "leaders" | "actions" | "combat" | "endgame" | "finished";
export interface PublicPlayer {
  id: string;
  name: string;
  leader: string | null;
  spice: number;
  water: number;
  solari: number;
  points: number;
  influence: Record<Faction, number>;
  agents: number;
  swordmaster: boolean;
  council: boolean;
  hooks: boolean;
  spies: string[];
  garrison: number;
  deployed: number;
  sandworms: number;
  swords: number;
  persuasion: number;
  revealed: boolean;
  commanders: number;
  deployedCommanders: number;
  reserveCommanders: number;
  skills: string[];
  technologies: string[];
  contracts: string[];
  completedContracts: number;
  played: string[];
  symbols: string[];
  strength: number;
  handCount: number;
  deckCount: number;
  intrigueCount: number;
  discard: string[];
}
export interface Conflict {
  name: Text;
  level: number;
  location?: string;
  symbol: string;
  rewards: Effect[];
}
export interface Choice {
  type: string;
  label: Text;
  card?: string;
  location?: string;
  value?: number;
  variant?: string;
  target?: string;
}
export type DuneAction = Action<string, { index: number; step: number }>;
export interface DuneView {
  phase: Phase;
  round: number;
  step: number;
  currentPlayerId: string | null;
  firstPlayerId: string;
  enabledExpansions: Expansion[];
  players: PublicPlayer[];
  hand: string[];
  intrigues: string[];
  market: string[];
  reserve: string[];
  technologies: string[];
  contracts: string[];
  skills: string[];
  conflict: Conflict;
  shieldWall: boolean;
  occupants: Record<string, string[]>;
  control: Record<string, string>;
  spiceBonus: Record<string, number>;
  commanders: string[];
  alliances: Partial<Record<Faction, string>>;
  legal: Choice[];
  prompt: Text;
  ranking: string[];
}
export interface Player extends Omit<PublicPlayer, "strength" | "handCount" | "deckCount" | "intrigueCount"> {
  deck: string[];
  hand: string[];
  intrigues: string[];
  exhausted: string[];
  recalledSpy: boolean;
  recruitedCommander: boolean;
  lastReveal: number;
}
export type Task = {
  type: "influence" | "spy" | "contract" | "deploy" | "trash" | "commander" | "technology" | "recall" | "skill";
  count: number;
  location?: string;
};
export interface DuneState extends Omit<DuneView, "legal" | "prompt" | "hand" | "intrigues" | "players" | "technologies" | "firstPlayerId"> {
  players: Player[];
  seed: string;
  shuffleCount: number;
  first: number;
  leaders: string[];
  conflicts: Conflict[];
  imperiumDeck: string[];
  reserveDeck: string[];
  intrigueDeck: string[];
  intrigueDiscard: string[];
  technologyStacks: string[][];
  contractDeck: string[];
  skillDeck: string[];
  tasks: Task[];
  turn: "choose" | "agent" | "reveal";
  passes: number;
  lastLocation?: string;
}
