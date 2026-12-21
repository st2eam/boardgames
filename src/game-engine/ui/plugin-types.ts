import type { ComponentType, ReactNode } from "react";
import type { Action, Event, GamePlugin, PlayerId } from "@/game-engine/core";
import type { AiSeat } from "@/game-engine/ai";
import type { AiChatMessage } from "@/game-engine/runtime";

export type PlayLogEntry = {
  id: string;
  at: number;
  /** Canonical wording used in the AI's public action history. */
  text: string;
  /** Local wording captured when the event arrived. Never sent to the model. */
  displayText?: string;
  tone?: "info" | "warn" | "win";
  /** Seat that should show an avatar speech bubble */
  speakerId?: string;
  /** First-person line next to avatar (action or chat) */
  bubble?: string;
};

export interface PlayPresentationProviderProps {
  locale: string;
  children: ReactNode;
}

type SeatLabel = (id: PlayerId, fallbackName: string, seatIndex: number) => string;

/** Local presentation only. The seat index is zero-based in lobby order. */
export interface PlayPresentation {
  settings?: ReactNode;
  /** Both sides of the lobby use the same seat order as the table. */
  LobbySeatBadge?: ComponentType<{ index: number }>;
  /** Overrides the default lobby artwork. Use null to hide the artwork. */
  banner?: ReactNode;
  nameOf?: SeatLabel;
  /** Allows historical names to include a stable seat number. */
  logNameOf?: SeatLabel;
}

/** Props every plugin table UI must accept (PlayShell contract). */
export interface PluginTableProps {
  audio?: { enabled: boolean; setEnabled: (enabled:boolean)=>void };
  locale: string;
  view: unknown;
  /** Seat this client may view / act as */
  myId: string;
  /** A private hotseat table must omit all card DOM until the next viewer accepts. */
  handoff?: boolean;
  disabled?: boolean;
  thinkingId?: string | null;
  /** Simultaneous pacing: multiple AI seats thinking at once. */
  thinkingIds?: string[] | null;
  /** Host-only detail for “what is AI thinking” hover (not broadcast). */
  thinkingDetail?: string | null;
  onAction: (action: Action) => void;
  /** Host: start another match with the same seats (finished phase). */
  onRematch?: () => void;
  playLog: PlayLogEntry[];
  chat: AiChatMessage[];
  onChat?: (text: string) => void;
  nameOf?: (id: string) => string;
}

type LocalizedText = { en: string; zh: string };

type LobbyStakes = { smallBlind: number; bigBlind: number; startingStack: number };

/** Games opt in to the controls and constraints their lobby needs. */
interface PluginLobby {
  banner?: { title: LocalizedText; image: string };
  notice?: LocalizedText;
  expansions?: readonly { id: string; label: LocalizedText; description?: LocalizedText; requires?: string }[];
  chooseComputerMode?: boolean;
  computerNames?: readonly LocalizedText[];
  /** Keep a private turn behind a handoff screen on shared devices. */
  privateTurnHandoff?: boolean;
  /** Load board artwork in the lobby so a local match can start offline. */
  preloadImages?: readonly string[];
  /** Hide shared-device seats when each player needs a private screen. */
  allowHotseat?: boolean;
  editions?: {
    options: readonly { id: string; label: LocalizedText; hint: LocalizedText }[];
    normalize: (edition?: string) => string;
    maxPlayers?: (edition: string) => number;
  };
  startSeatError?: (count: number, edition: string, locale: string) => string | undefined;
  stakes?: {
    initial: LobbyStakes;
    normalize: (stakes: LobbyStakes) => LobbyStakes;
  };
}

/** The site supplies the selected game and its presentation to PlayShell. */
export interface PluginPlayModule {
  id: string;
  plugin: GamePlugin;
  requireMatchingVersion?: boolean;
  Table: ComponentType<PluginTableProps>;
  PresentationProvider?: ComponentType<PlayPresentationProviderProps>;
  lobby?: PluginLobby;
  /** Shorter pauses for games that split one turn into several decisions. */
  computerPacing?: { decisionMilliseconds: number; betweenMilliseconds: number };
  rematch?: {
    keepSessionLog: boolean;
    message: LocalizedText;
  };
  formatEvents: (
    events: Event[],
    locale: string,
    names?: Record<string, string>,
  ) => PlayLogEntry[];
  createMockSeat: (id: PlayerId) => AiSeat;
  /**
   * Optional deterministic Action when AI should not call LLM
   * (e.g. acknowledge a private reveal modal).
   */
  tryAutoAiAction?: (view: unknown, playerId: PlayerId) => Action | null;
  /**
   * Host-only paced advance (e.g. 6 nimmt! stepped card placement).
   * Not tied to an AI seat — PlayShell submits with the host player id.
   */
  tryAutoAdvance?: (view: unknown) => Action | null;
  /** Prefix for PeerJS room ids (default `game-engine`) */
  roomIdPrefix?: string;
}
