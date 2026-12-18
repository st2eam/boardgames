import type {
  Action,
  Event,
  GamePlugin,
  PlayerId,
} from "@/game-engine/core";
import { createRng } from "@/game-engine/core";
import type { SessionPhase } from "./phases";

export type ComputerMode = "local" | "external";

export interface LobbySeat {
  id: PlayerId;
  name: string;
  kind: "human" | "ai";
  /** Omitted for older games that choose a model automatically. */
  computerMode?: ComputerMode;
  ready: boolean;
}

export interface LobbyState {
  seats: LobbySeat[];
  hostPlayerId: PlayerId;
  /** Optional game edition (e.g. love-letter classic | full); synced to guests. */
  edition?: string;
  /** Extra createGame config snapshot for lobby UI (blinds, etc.). */
  gameConfig?: Record<string, unknown>;
}

export interface AiChatMessage {
  playerId: PlayerId;
  text: string;
  at: number;
}

export type AiPresenceEvent =
  | { type: "ai/thinking"; playerId: PlayerId; started: true }
  | { type: "ai/thinking"; playerId: PlayerId; started: false }
  | { type: "ai/chat"; message: AiChatMessage };

export type SubmitOk = {
  ok: true;
  events: Event[];
  views: Map<PlayerId, unknown>;
  seq: number;
};
export type SubmitErr = { ok: false; error: string };

export class HostSession<TState = unknown, TAction extends Action = Action> {
  private phase: SessionPhase = "lobby";
  private lobby: LobbyState;
  private seed: string;
  private state: TState | null = null;
  private seq = 0;
  private readonly temporary = new Set<PlayerId>();
  private readonly observer;
  private chat: AiChatMessage[] = [];
  private canStartAi: () => boolean | Promise<boolean>;
  /** Extra fields merged into plugin createGame config (e.g. edition). */
  private gameConfig: Record<string, unknown>;

  constructor(
    private plugin: GamePlugin<TState, TAction, unknown>,
    opts: {
      seed: string;
      hostPlayerId: PlayerId;
      canStartAi?: () => boolean | Promise<boolean>;
      gameConfig?: Record<string, unknown>;
    },
  ) {
    this.observer = plugin.createLocalObserver?.();
    this.seed = opts.seed;
    this.gameConfig = opts.gameConfig ?? {};
    this.lobby = {
      seats: [],
      hostPlayerId: opts.hostPlayerId,
      edition:
        typeof this.gameConfig.edition === "string"
          ? this.gameConfig.edition
          : undefined,
    };
    this.canStartAi = opts.canStartAi ?? (() => true);
  }

  getPhase(): SessionPhase {
    return this.phase;
  }

  getLobby(): LobbyState {
    return structuredClone({
      ...this.lobby,
      gameConfig: { ...this.gameConfig },
    });
  }

  getSeed(): string {
    return this.seed;
  }

  addHumanSeat(id: PlayerId, name: string): void {
    if (this.phase !== "lobby") return;
    if (this.lobby.seats.some((s) => s.id === id)) return;
    this.lobby.seats.push({ id, name, kind: "human", ready: false });
  }

  addAiSeat(id: PlayerId, name: string, computerMode?: ComputerMode): void {
    if (this.phase !== "lobby") return;
    if (this.lobby.seats.some((s) => s.id === id)) return;
    this.lobby.seats.push({ id, name, kind: "ai", ready: true, computerMode });
  }

  setComputerMode(id: PlayerId, mode: ComputerMode): boolean {
    if (this.phase !== "lobby") return false;
    const seat = this.lobby.seats.find((s) => s.id === id);
    if (!seat || seat.kind !== "ai" || seat.computerMode === mode) return false;
    seat.computerMode = mode;
    return true;
  }

  /** Drop in-flight decisions if control changes, the hand ends or a turn passes. */
  captureComputerTurn(id: PlayerId) {
    const seat = this.lobby.seats.find((s) => s.id === id);
    const seed = this.seed;
    const sequence = this.seq;
    if (this.phase !== "playing" || seat?.kind !== "ai") return null;
    return {
      mode: seat.computerMode,
      isCurrent: () => this.phase === "playing" && this.seed === seed &&
        this.lobby.seats.includes(seat) && seat.kind === "ai" &&
        (this.plugin.metadata.pacing === "simultaneous" || this.seq === sequence),
    };
  }

  removeSeat(id: PlayerId): void {
    if (this.phase !== "lobby") return;
    if (id === this.lobby.hostPlayerId) return;
    this.lobby.seats = this.lobby.seats.filter((s) => s.id !== id);
  }

  /** Move a seat up (-1) or down (+1) in turn order. Lobby only. */
  moveSeat(id: PlayerId, delta: -1 | 1): boolean {
    if (this.phase !== "lobby") return false;
    const i = this.lobby.seats.findIndex((s) => s.id === id);
    if (i < 0) return false;
    const j = i + delta;
    if (j < 0 || j >= this.lobby.seats.length) return false;
    const seats = this.lobby.seats.slice();
    const [seat] = seats.splice(i, 1);
    if (!seat) return false;
    seats.splice(j, 0, seat);
    this.lobby.seats = seats;
    return true;
  }

  /** Shuffle lobby seats (turn order). */
  shuffleSeats(rng: { shuffle: <T>(items: T[]) => T[] }): void {
    if (this.phase !== "lobby") return;
    this.lobby.seats = rng.shuffle(this.lobby.seats);
  }

  /** Convert a human seat to AI. Works in any phase (disconnect handling). */
  convertToAi(id: PlayerId): boolean {
    const seat = this.lobby.seats.find((s) => s.id === id);
    if (!seat) return false;
    if (seat.kind === "ai") return true; // already AI
    // A disconnected human never consents to sharing their hand with a model.
    this.temporary.add(id);
    seat.computerMode = "local";
    seat.kind = "ai";
    seat.ready = true;
    return true;
  }

  /** Restore a disconnected human to their existing seat without re-dealing. */
  convertToHuman(id: PlayerId, name?: string): boolean {
    const index = this.lobby.seats.findIndex((s) => s.id === id);
    const seat = this.lobby.seats[index];
    if (!seat) return false;
    this.temporary.delete(id);
    // Replace the seat to invalidate a pending takeover even after a second disconnect.
    this.lobby.seats[index] = {
      id, kind: "human", name: name?.trim().slice(0, 80) || seat.name, ready: true,
    };
    return true;
  }

  setReady(id: PlayerId, ready: boolean): void {
    const seat = this.lobby.seats.find((s) => s.id === id);
    if (seat && seat.kind === "human") seat.ready = ready;
  }

  /** Rename a lobby seat without allowing a player to mutate game state. */
  setSeatName(id: PlayerId, name: string): boolean {
    if (this.phase !== "lobby") return false;
    const seat = this.lobby.seats.find((s) => s.id === id);
    if (!seat) return false;
    const next = name.trim().slice(0, 80);
    if (!next || next === seat.name) return false;
    seat.name = next;
    return true;
  }

  /** Update createGame extras (e.g. edition) while still in lobby. */
  setGameConfig(patch: Record<string, unknown>): void {
    if (this.phase !== "lobby") return;
    this.gameConfig = { ...this.gameConfig, ...patch };
    if (typeof patch.edition === "string") {
      this.lobby.edition = patch.edition;
    }
  }

  getGameConfig(): Record<string, unknown> {
    return { ...this.gameConfig };
  }

  private dealMatch(): void {
    const playerIds = this.lobby.seats.map((s) => s.id);
    const playerNames = Object.fromEntries(
      this.lobby.seats.map((s) => [s.id, s.name]),
    );
    const rng = createRng(this.seed);
    this.state = this.plugin.createGame(
      {
        playerIds,
        playerNames,
        seed: this.seed,
        ...this.gameConfig,
      },
      { rng },
    );
    this.seq = 0;
    this.phase = "playing";
    const victory = this.plugin.checkVictory(this.state);
    if (victory) this.phase = "finished";
  }

  async start(): Promise<{ ok: true } | { ok: false; error: string }> {
    if (this.phase !== "lobby") return { ok: false, error: "not in lobby" };
    if (this.lobby.seats.length < this.plugin.metadata.minPlayers) {
      return { ok: false, error: "not enough players" };
    }
    if (this.lobby.seats.some((s) => s.kind === "human" && !s.ready)) {
      return { ok: false, error: "not all ready" };
    }
    if (this.lobby.seats.some((s) => s.kind === "ai" && s.computerMode !== "local")) {
      const ok = await this.canStartAi();
      if (!ok) return { ok: false, error: "api key required for AI seats" };
    }
    this.dealMatch();
    return { ok: true };
  }

  /**
   * Same seats → new seed → new deal. Only from `finished`.
   * If the plugin defines `continueMatch` (e.g. Hold'em cash session),
   * stacks/session state are preserved and chat is kept.
   */
  rematch(seed: string): SubmitOk | SubmitErr {
    if (this.phase !== "finished") {
      return { ok: false, error: "not finished" };
    }
    if (this.lobby.seats.length < this.plugin.metadata.minPlayers) {
      return { ok: false, error: "not enough players" };
    }
    this.seed = seed;

    const cont = (
      this.plugin as GamePlugin<TState, TAction, unknown> & {
        continueMatch?: (
          state: TState,
          ctx: { rng: ReturnType<typeof createRng>; events: Event[] },
        ) => TState;
      }
    ).continueMatch;

    if (typeof cont === "function" && this.state) {
      // Some hands run to showdown on the blinds before anyone acts.
      const events: Event[] = [];
      try {
        this.state = cont(this.state, { rng: createRng(seed), events });
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : "cannot continue match",
        };
      }
      this.seq = 0;
      this.phase = "playing";
      const victory = this.plugin.checkVictory(this.state);
      if (victory) this.phase = "finished";
      return { ok: true, events, views: this.allViews(), seq: this.seq };
    }

    this.chat = [];
    this.dealMatch();
    return { ok: true, events: [], views: this.allViews(), seq: this.seq };
  }

  submitAction(action: TAction): SubmitOk | SubmitErr {
    if (this.phase !== "playing" || !this.state) {
      return { ok: false, error: "not playing" };
    }
    const seat = this.lobby.seats.find((s) => s.id === action.playerId);
    if (!seat) return { ok: false, error: "unknown seat" };

    const prepare = (
      this.plugin as GamePlugin<TState, TAction, unknown> & {
        prepareTurn?: (s: TState) => { state: TState; events: Event[] };
      }
    ).prepareTurn;
    if (typeof prepare === "function") {
      const p = prepare(this.state);
      this.state = p.state;
    }

    const v = this.plugin.validateAction(this.state, action, {
      rng: createRng(this.seed),
    });
    if (v !== true) return { ok: false, error: v.error };

    const before = this.observer && this.plugin.projectView?.(this.state, null);
    const result = this.plugin.applyAction(this.state, action, {
      rng: createRng(this.seed),
    });
    this.state = result.state;
    this.seq += 1;
    const events = result.events.map((e) => ({ ...e, actionSeq: this.seq }));
    if (before) {
      this.observer?.record(before, action, events, this.seq,
        this.temporary.has(seat.id) ? "temporary" : seat.kind);
    }

    const victory = this.plugin.checkVictory(this.state);
    if (victory) {
      this.phase = "finished";
      events.push({
        type: "WinnerDeclared",
        payload: victory,
        actionSeq: this.seq,
      });
    }

    return { ok: true, events, views: this.allViews(), seq: this.seq };
  }

  getLocalAiContext(): unknown {
    return this.observer?.snapshot(this.temporary);
  }

  getView(viewerId: PlayerId): unknown {
    if (!this.state) return null;
    return this.plugin.projectView
      ? this.plugin.projectView(this.state, viewerId)
      : this.state;
  }

  allViews(): Map<PlayerId, unknown> {
    const map = new Map<PlayerId, unknown>();
    for (const s of this.lobby.seats) {
      map.set(s.id, this.getView(s.id));
    }
    return map;
  }

  getPublicChat(): AiChatMessage[] {
    return this.chat.slice();
  }

  pushChat(msg: AiChatMessage): void {
    this.chat.push(msg);
  }

  getSerializedState(): string | null {
    if (!this.state) return null;
    return this.plugin.serialize(this.state);
  }

  getAiSeatIds(): PlayerId[] {
    return this.lobby.seats.filter((s) => s.kind === "ai").map((s) => s.id);
  }

  /**
   * Active seat for turn-based plugins.
   * Convention: `projectView` includes `currentPlayerId` (public).
   */
  getCurrentPlayerId(): PlayerId | null {
    if (!this.state || this.phase !== "playing") return null;
    const v = this.getView(this.lobby.hostPlayerId) as {
      currentPlayerId?: PlayerId;
    } | null;
    return v?.currentPlayerId ?? null;
  }
}
