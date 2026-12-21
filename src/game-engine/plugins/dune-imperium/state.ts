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
  revealedCards: string[];
  removedSpies: number;
  memories: number;
  training: number;
  battleAgent: number;
  objective?: string;
  victories: string[];
  spentPersuasion: number;
  symbols: string[];
  strength: number;
  handCount: number;
  deckCount: number;
  intrigueCount: number;
  navigationPlayed?: string[];
  lastReveal?: number;
  discard: string[];
}
export interface Conflict {
  name: Text;
  level: number;
  location?: string;
  symbol: string;
  rewards: Effect[];
}
export interface DispatchEstimate {
  cost: Partial<Record<"water"|"spice"|"solari",number>>;
  gain: Partial<Record<Faction|"hooks"|"council"|"water"|"spice"|"solari"|"garrison"|"points"|"swords"|"sandworms"|"commanders",number>>;
  persuasion: number;
  strength: number;
  pending: boolean;
}
export interface Choice {
  /** Leader who triggered this option, independent of its target card. */
  sourceLeader?: string;
  type: string;
  label: Text;
  card?: string;
  location?: string;
  value?: number;
  variant?: string;
  target?: string;
  intelligence?: string;
  retreatCommanders?: number;
  slot?: number;
  taskIndex?: number;
  losses?: Partial<Record<"garrison" | "deployed" | "commanders" | "deployedCommanders", number>>;
  effect?: Effect;
}
export type DuneAction = Action<string, { index: number; step: number; manual?: boolean }>;
export interface NavigationPlan { candidates: string[]; course: string[] }
export interface RoundResult {
  round: number;
  conflict: Conflict;
  standings: {
    id: string; power: number; rank: number; multiplier: number; reward?: Effect;
    changes: Partial<Record<"water" | "spice" | "solari" | "points" | "garrison", number>>;
  }[];
  controller?: string;
}

export interface DuneView {
  /** Private estimate before revealing. Never used to validate purchases. */
  persuasionOnReveal?: number;
  /** Estimates for this viewer's current legal dispatch indices. */
  estimates?: Record<number,DispatchEstimate>;
  revealStrength?: number;
  dispatchPersuasion?: Record<number, number>;
  /** Ordered receipt for the active viewer, including duplicate cards. */
  acquiredThisReveal?: string[];
  lastLocation?: string;
  previousRound?: RoundResult;
  scoreHistory?: Record<string, number[]>;
  canUndo?: boolean;
  pendingChoice?: Task["type"];
  personalContractAvailable?: boolean;
  navigation?: NavigationPlan;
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
  heldMarket?: string[];
  topCard?: string;
  reservedTechnology?: string;
  technologySlots?: (string | null)[];
  prompt: Text;
  ranking: string[];
}
export interface Player extends Omit<PublicPlayer, "strength" | "handCount" | "deckCount" | "intrigueCount"> {
  acquiredThisReveal?: string[];
  deck: string[];
  navigation?: NavigationPlan;
  hand: string[];
  intrigues: string[];
  exhausted: string[];
  recalledSpy: boolean;
  recruitedCommander: boolean;
  lastReveal: number;
  recruited: number;
  newCommanders: number;
  heldMarket: string[];
  personalContracts: string[];
  spiceGained: number;
  callToArms: boolean;
  reservedTechnology?: string;
  noDeployment: boolean;
  completedThisTurn: number;
  deployedThisTurn: number;
  protectedTroops: number;
  commanderSwords?: number;
  empowered?: boolean;
  invitation?: boolean;
  extraAccess?: boolean;
  ignoreThreshold?: boolean;
  honorGuard?: boolean;
}
export type Task = {
  sourceLeader?: string;
  slot?: number;
  faction?: Faction;
  owner?: string;
  source?: string;
  excluded?: string;
  effect?: Effect;
  label?: Text;
  variant?: string;
  type: "loseTroop" | "plotCourse" | "navigate" | "resolve" | "ability" | "alliance" | "defend" | "discard" | "retreat" | "mobilize" | "exchange" | "influence" | "spy" | "contract" | "deploy" | "trash" | "commander" | "technology" | "recall" | "skill";
  count: number;
  location?: string;
};
export interface DuneState extends Omit<DuneView, "estimates" | "revealStrength" | "persuasionOnReveal" | "dispatchPersuasion" | "acquiredThisReveal" | "canUndo" | "pendingChoice" | "personalContractAvailable" | "legal" | "prompt" | "navigation" | "hand" | "intrigues" | "players" | "technologies" | "firstPlayerId"> {
  players: Player[];
  undoSnapshot?: Omit<DuneState, "undoSnapshot">;
  settlementStart?: RoundResult;
  seed: string;
  shuffleCount: number;
  first: number;
  leaders: string[];
  conflicts: Conflict[];
  imperiumDeck: string[];
  reserveDeck: string[];
  intrigueDeck: string[];
  intrigueDiscard: string[];
  twistedIntrigueDeck: string[];
  twistedIntrigueDiscard: string[];
  turnStarted?: boolean;
  technologyStacks: string[][];
  contractDeck: string[];
  skillDeck: string[];
  tasks: Task[];
  resumePlayer?: string;
  bankCommander: boolean;
  resolvingRewards?: boolean;
  turn: "choose" | "agent" | "reveal";
  passes: number;
  harvestContracts?: string[];
  // Shared across all Combat icons during this turn, excluding new recruits.
  garrisonAllowance?: number;
  combatIconUsed?: boolean;
  pendingCommand?: { effect: Effect; source?: string }[];
}
