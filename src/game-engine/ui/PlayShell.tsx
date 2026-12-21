"use client";

import { gameImageUrl } from "./gameImageUrl";
import { PlayModal } from "./PlayModal";
import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Action, Event } from "@/game-engine/core";
import { createRng } from "@/game-engine/core";
import { HostSession, type AiChatMessage, type ComputerMode, type LobbyState } from "@/game-engine/runtime";
import type { AiSeat } from "@/game-engine/ai";
import type { RoomConnectionStatus, RoomGuestTransport, RoomHostTransport } from "@/game-engine/network";
import { ExpansionPicker, LobbyView } from "./LobbyView";
import { displaySeats, formatPresentedLog, seatNames, usePlayPresentation } from "./PlayPresentation";
import { battleLogLinesForAi } from "./formatPlayLog";
import { createComputerSeat } from "./lobby-options";
import type { PlayLogEntry, PluginPlayModule } from "./plugin-types";
import { nextPendingLocalSeat } from "./hotseat";
import { GameAudioToggle, shouldPlayClick, useGameAudio } from "./gameAudio";
import {
  GuestRoomController,
  HostRoomController,
  type GuestRoomUpdate,
} from "./room-controller";

declare global {
  interface Window {
    /** Injected before hydration by the standalone local-only launcher. */
    __GAME_ENGINE_OFFLINE__?: boolean;
  }
}

export interface PlayShellProps {
  locale: string;
  gameName: string;
  playModule: PluginPlayModule;
  /** Initial edition, before the host selects a different one. */
  edition?: string;
  roomIdFromUrl?: string | null;
  lanInvite?: boolean;
  loadApiKey: () => Promise<string | null>;
  modelSettings?: { editing: boolean; open: () => void };
  /** Shelf-provided LLM seat factory for this plugin (Action + optional speak). */
  createModelSeat?: (id: string, apiKey: string) => AiSeat;
}

class ErrorBoundary extends Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode; fallback?: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Table error: {this.state.error.message}
            <button
              type="button"
              className="ml-3 cursor-pointer text-xs font-semibold underline"
              onClick={() => this.setState({ error: null })}
            >
              Dismiss
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}

function newRoomId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function newSeed(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Timeout based on **idle** time (no progress), not wall-clock from start.
 * Call `ping()` whenever the model streams thinking / content.
 */
function withIdleTimeout<T>(
  run: (ctl: { ping: () => void }) => Promise<T>,
  idleMs: number,
  label: string,
  absoluteMaxMs?: number,
): Promise<T> {
  return new Promise((resolve, reject) => {
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    let absoluteTimer: ReturnType<typeof setTimeout> | undefined;
    let settled = false;

    const clearAll = () => {
      if (idleTimer !== undefined) clearTimeout(idleTimer);
      if (absoluteTimer !== undefined) clearTimeout(absoluteTimer);
    };

    const fail = (msg: string) => {
      if (settled) return;
      settled = true;
      clearAll();
      reject(new Error(msg));
    };

    const armIdle = () => {
      if (idleTimer !== undefined) clearTimeout(idleTimer);
      idleTimer = setTimeout(
        () => fail(`${label} idle timeout`),
        idleMs,
      );
    };

    armIdle();
    if (absoluteMaxMs != null && absoluteMaxMs > 0) {
      absoluteTimer = setTimeout(
        () => fail(`${label} absolute timeout`),
        absoluteMaxMs,
      );
    }

    run({ ping: armIdle }).then(
      (v) => {
        if (settled) return;
        settled = true;
        clearAll();
        resolve(v);
      },
      (e) => {
        if (settled) return;
        settled = true;
        clearAll();
        reject(e);
      },
    );
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function aiThinkPaceMs(): number {
  return 1400 + Math.floor(Math.random() * 1600);
}

function aiBetweenPlaysMs(): number {
  return 700 + Math.floor(Math.random() * 900);
}

type AiActorView = {
  phase?: string;
  you?: { hasPlayed?: boolean };
  pending?: { type?: string; playerId?: string } | null;
  legal?: unknown[];
  draftTurn?: string | null;
  currentPlayerId?: string | null;
};

/**
 * AI seats that still need to act.
 * - Plugins with `legal[]`: filter by legal + phase
 * - Plugins without `legal[]`: currentPlayerId / pending.playerId
 */
function collectPendingAiIds(
  s: HostSession,
  aiIds: string[],
): string[] {
  const fromLegal = aiIds.filter((id) => {
    const v = s.getView(id) as AiActorView;
    if (!Array.isArray(v.legal)) return false;
    if (!v.legal.length) return false;
    if (v.phase === "resolving") return false;
    if (v.phase === "chooseRow") return v.pending?.playerId === id;
    if (v.phase === "drafting") return v.draftTurn === id;
    if (v.phase === "selecting") return !v.you?.hasPlayed;
    if (v.phase === "specials") return true;
    return true;
  });
  if (fromLegal.length > 0) return fromLegal;

  // Some projected views expose only the pending or current player.
  const out: string[] = [];
  for (const id of aiIds) {
    const v = s.getView(id) as AiActorView;
    if (v.phase === "finished") continue;
    if (v.pending?.playerId === id) {
      out.push(id);
      continue;
    }
    if (!v.pending && v.currentPlayerId === id) {
      out.push(id);
    }
  }
  return out;
}

export function PlayShell(props: PlayShellProps) {
  const Provider = props.playModule.PresentationProvider;
  const room = <PlayRoom {...props} />;
  return Provider ? <Provider locale={props.locale}>{room}</Provider> : room;
}

function PlayRoom({
  locale,
  gameName,
  playModule: mod,
  edition: editionProp,
  roomIdFromUrl,
  lanInvite = false,
  loadApiKey,
  createModelSeat,
  modelSettings,
}: PlayShellProps) {
  const pluginId = mod.id;
  const presentation = usePlayPresentation();
  const { LobbySeatBadge } = presentation;
  // Async decisions and long-lived room listeners need the latest committed
  // presentation, without using a presentation change to reconnect the room.
  const presentationRef = useRef(presentation);
  useLayoutEffect(() => {
    presentationRef.current = presentation;
  }, [presentation]);
  const pluginVersion = mod.requireMatchingVersion ? mod.plugin.version : undefined;
  const isHost = !roomIdFromUrl;
  const language = locale === "zh" ? "zh" : "en";
  const lobbyNotice = mod.lobby?.notice?.[language];
  const hostId = useMemo(() => "host", []);
  const editions = mod.lobby?.editions;
  const [edition, setEdition] = useState(() => editions?.normalize(editionProp) ?? "full");
  const [stakes, setStakes] = useState(mod.lobby?.stakes?.initial);
  const maxSeatsForEdition = (selected: string) =>
    editions?.maxPlayers?.(selected) ?? mod.plugin.metadata.maxPlayers;
  const maxSeats = maxSeatsForEdition(edition);
  const [roomId, setRoomId] = useState(roomIdFromUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const startPending = useRef(false);
  const [lobby, setLobby] = useState<LobbyState | null>(null);
  const [phase, setPhase] = useState<"lobby" | "playing" | "finished">("lobby");
  const [view, setView] = useState<unknown>(null);
  const [chat, setChat] = useState<AiChatMessage[]>([]);
  const [thinkingId, setThinkingId] = useState<string | null>(null);
  const [thinkingIds, setThinkingIds] = useState<string[]>([]);
  const [thinkingDetail, setThinkingDetail] = useState<string | null>(null);
  const [playLog, setPlayLog] = useState<PlayLogEntry[]>([]);
  const [myId, setMyId] = useState(hostId);
  const [controllingId, setControllingId] = useState(hostId);
  const [hotseatHandoffId, setHotseatHandoffId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(() =>
    roomIdFromUrl
      ? locale === "zh"
        ? "玩家"
        : "Player"
      : locale === "zh"
        ? "房主"
        : "Host",
  );
  /** Host: last remote join toast */
  const [joinNotice, setJoinNotice] = useState<string | null>(null);
  /** Guest: connection lifecycle for the waiting screen */
  const [guestStatus, setGuestStatus] = useState<
    "connecting" | "joined" | "error"
  >("connecting");
  const [hostConnection, setHostConnection] = useState<{
    status: RoomConnectionStatus | "connecting" | "offline";
    detail?: string;
  }>({ status: "connecting" });
  const [lanHost, setLanHost] = useState(false);
  const [guestActionPending, setGuestActionPending] = useState(false);
  const [guestRetryNonce, setGuestRetryNonce] = useState(0);
  const requiresModel = hostConnection.status !== "offline" && isHost && phase === "lobby" &&
    lobby?.seats.some((seat) => seat.computerMode === "external");
  const [keyConfigured, setKeyConfigured] = useState(false);
  useEffect(() => {
    if (!requiresModel || modelSettings?.editing) return;
    let active = true;
    void loadApiKey().then((key) => {
      if (active) setKeyConfigured(Boolean(key?.trim()));
    });
    return () => { active = false; };
  }, [loadApiKey, requiresModel, modelSettings?.editing]);

  useEffect(() => {
    if (!joinNotice) return;
    const t = window.setTimeout(() => setJoinNotice(null), 6000);
    return () => window.clearTimeout(t);
  }, [joinNotice]);
  const sessionRef = useRef<HostSession | null>(null);
  const maxSeatsRef = useRef(maxSeats);
  maxSeatsRef.current = maxSeats;
  const displayNameRef = useRef(displayName);
  displayNameRef.current = displayName;
  const modRef = useRef<PluginPlayModule>(mod);
  const playLogRef = useRef<PlayLogEntry[]>([]);
  const aiRef = useRef<Map<string, AiSeat>>(new Map());
  const llmSeatIdsRef = useRef<Set<string>>(new Set());
  const hostTransportRef = useRef<RoomHostTransport | null>(null);
  const guestTransportRef = useRef<RoomGuestTransport | null>(null);
  const hostRoomRef = useRef<HostRoomController | null>(null);
  const guestRoomRef = useRef<GuestRoomController | null>(null);
  const reconnectAttempts = useRef(0);
  const guestHasJoined = useRef(false);
  const pendingActionRef = useRef<string | null>(null);
  const pendingActionTimer = useRef<number | undefined>(undefined);
  const clearPendingAction = useCallback(() => {
    window.clearTimeout(pendingActionTimer.current);
    pendingActionRef.current = null;
    setGuestActionPending(false);
  }, []);
  const aiRunning = useRef(false);
  const autoAdvanceRunning = useRef(false);
  const localSeatIdsRef = useRef<Set<string>>(new Set([hostId]));
  const controllingIdRef = useRef(hostId);
  const gameAudio = useGameAudio(pluginId, roomId);
  const { playClick, resetEventHistory } = gameAudio;
  const onClickCapture = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (shouldPlayClick(event.target)) playClick();
  }, [playClick]);
  useEffect(() => {
    resetEventHistory();
  }, [resetEventHistory, pluginId, roomId]);

  useEffect(() => {
    modRef.current = mod;
  }, [mod]);

  useEffect(() => {
    playLogRef.current = playLog;
  }, [playLog]);

  const appendLog = useCallback((
    format: (names: Record<string, string>) => PlayLogEntry[],
    snapshot?: LobbyState,
  ) => {
    const seats = snapshot?.seats ?? sessionRef.current?.getLobby().seats ?? [];
    const lines = formatPresentedLog(format, seats, presentationRef.current);
    if (lines.length) setPlayLog((prev) => [...prev, ...lines]);
  }, []);

  /** Push one atomic, per-seat snapshot after a host-authoritative action. */
  const publishActionResult = useCallback(
    (result: { events: Event[] }) => {
      hostRoomRef.current?.publishState(result.events);
    },
    [],
  );

  const appendEvents = useCallback(
    (events: Event[], opts?: { stripBubbleFor?: string; snapshot?: LobbyState }) => {
      gameAudio.playEvents(events);
      appendLog((names) => {
        const lines = modRef.current.formatEvents(events, locale, names);
        return opts?.stripBubbleFor
          ? lines.map((line) => line.speakerId === opts.stripBubbleFor
            ? { ...line, bubble: undefined }
            : line)
          : lines;
      }, opts?.snapshot);
    },
    [appendLog, gameAudio, locale],
  );

  const tick = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return;
    setLobby(s.getLobby());
    setPhase(s.getPhase());
    setChat(s.getPublicChat());
    if (s.getPhase() !== "lobby") {
      const current = s.getCurrentPlayerId();
      const local = localSeatIdsRef.current;
      if (isHost && local.size > 1 && modRef.current.lobby?.privateTurnHandoff) {
        // Keep the last local owner while an AI or a remote player thinks.
        // Only the recipient can reveal their cards after a seat change.
        const owner = controllingIdRef.current;
        const viewer = current && local.has(current) ? current : owner;
        setHotseatHandoffId(owner === viewer ? null : viewer);
        // A hand can start with another local seat. The shell needs a view
        // even then to mount the handoff, but only the owner is confirmed.
        setView(s.getView(owner));
        return;
      }
      if (isHost && modRef.current.plugin.metadata.pacing === "simultaneous") {
        const candidates = s
          .getLobby()
          .seats.filter((seat) => seat.kind === "human" && local.has(seat.id))
          .map((seat) => {
            const actorView = s.getView(seat.id) as AiActorView;
            return {
              id: seat.id,
              pending:
                actorView.phase === "selecting" &&
                actorView.you?.hasPlayed === false &&
                Array.isArray(actorView.legal) &&
                actorView.legal.length > 0,
            };
          });
        const nextLocal = nextPendingLocalSeat(controllingIdRef.current, candidates);
        if (nextLocal && nextLocal !== controllingIdRef.current) {
          setHotseatHandoffId(nextLocal);
          return;
        }
        if (nextLocal) {
          setHotseatHandoffId(null);
          controllingIdRef.current = nextLocal;
          setControllingId(nextLocal);
          setView(s.getView(nextLocal));
          return;
        }
      }
      setHotseatHandoffId(null);
      const viewer =
        isHost && current && local.has(current) ? current : myId;
      controllingIdRef.current = viewer;
      setControllingId(viewer);
      setView(s.getView(viewer));
    }
  }, [myId, isHost]);

  const acceptHotseatHandoff = () => {
    const s = sessionRef.current;
    if (!s || !hotseatHandoffId) return;
    controllingIdRef.current = hotseatHandoffId;
    setControllingId(hotseatHandoffId);
    setHotseatHandoffId(null);
    setView(s.getView(hotseatHandoffId));
  };

  const publishChat = useCallback(
    (msg: AiChatMessage) => {
      if (isHost) {
        sessionRef.current?.pushChat(msg);
        hostRoomRef.current?.broadcastChat(msg);
        tick();
      } else {
        const guest = guestTransportRef.current;
        const ctl = guestRoomRef.current;
        if (!guest || !ctl || guestStatus !== "joined") return;
        guest.send(ctl.chatRequest(msg.text, msg.at));
      }
    },
    [isHost, tick, guestStatus],
  );

  /** AI table talk: LLM speak, else first-person event bubble (e.g. Guard guess). */
  const publishAiSpeak = useCallback(
    (playerId: string, events: Event[], speak?: string) => {
      const seats = sessionRef.current?.getLobby().seats ?? [];
      const lines = modRef.current.formatEvents(events, locale, seatNames(seats));
      const fallback = lines.find(
        (l) => l.speakerId === playerId && l.bubble,
      )?.bubble;
      const spoken = speak?.trim();
      const text = spoken || fallback;
      if (!text) return;
      // Record model speak in battle log (action bubbles stay on formatEvents).
      if (spoken) {
        const at = Date.now();
        appendLog((names) => [
          {
            id: `speak-${playerId}-${at}`,
            at,
            text:
              locale === "zh" ? `${names[playerId] ?? playerId}：${spoken}` : `${names[playerId] ?? playerId}: ${spoken}`,
            tone: "info",
            speakerId: playerId,
          },
        ]);
      }
      publishChat({ playerId, text, at: Date.now() });
    },
    [appendLog, locale, publishChat],
  );

  useEffect(() => {
    if (!isHost) return;
    const offline = window.__GAME_ENGINE_OFFLINE__ === true;
    const prefix = mod.roomIdPrefix ?? "game-engine";
    const rid = offline ? "" : newRoomId(prefix);
    queueMicrotask(() => setRoomId(rid));
    queueMicrotask(() => setHostConnection({ status: offline ? "offline" : "connecting" }));
    const session = new HostSession(mod.plugin, {
      seed: newSeed(),
      hostPlayerId: hostId,
      canStartAi: async () => offline || !mod.lobby?.chooseComputerMode ||
        Boolean(createModelSeat && (await loadApiKey())?.trim()),
      gameConfig: {
        ...(stakes ? stakes : { edition }),
        ...(mod.lobby?.expansions ? { enabledExpansions: [] } : {}),
      },
    });
    session.addHumanSeat(hostId, displayName);
    session.setReady(hostId, true);
    sessionRef.current = session;
    queueMicrotask(() => setMyId(hostId));
    tick();

    const attempt = new AbortController();
    const seats = aiRef.current;
    const llmSeats = llmSeatIdsRef.current;
    (async () => {
      // The packaged game still needs the host session and its normal cleanup.
      // It has no transport, signaling service, or LAN discovery endpoint.
      if (offline) return;
      try {
        const { createPeerRoomHost, createLanRoomHost, detectLanServer } = await import("@/game-engine/network");
        const useLan = await detectLanServer(attempt.signal);
        if (attempt.signal.aborted) return;
        setLanHost(useLan);
        const createHost = useLan ? createLanRoomHost : createPeerRoomHost;
        const host = await createHost(rid, { signal: attempt.signal });
        if (attempt.signal.aborted) {
          host.destroy();
          return;
        }
        hostTransportRef.current = host;
        hostRoomRef.current = new HostRoomController({
          pluginVersion,
          session,
          transport: host,
          maxSeats: () => maxSeatsRef.current,
          onLobbyChanged: () => {
            const names = displaySeats(session.getLobby().seats, presentationRef.current.nameOf);
            const newest = names[names.length - 1];
            if (newest && newest.id !== hostId) {
              setJoinNotice(locale === "zh" ? `${newest.name} 已加入房间` : `${newest.name} joined the room`);
            }
            tick();
          },
          onActionAccepted: (result) => {
            appendEvents(result.events);
            tick();
            void (async () => {
              await runAutoAdvanceIfNeeded();
              await runAiIfNeeded();
            })();
          },
          onChat: () => tick(),
          onGraceExpired: () => {
            tick();
            void runAiIfNeeded();
          },
        });
        host.onStatus((status, detail) => setHostConnection({ status, detail }));
      } catch (error) {
        if (attempt.signal.aborted) return;
        const detail = error instanceof Error ? error.message : String(error);
        setHostConnection({ status: "failed", detail });
      }
    })();

    return () => {
      attempt.abort();
      hostRoomRef.current?.destroy();
      hostRoomRef.current = null;
      hostTransportRef.current?.destroy();
      hostTransportRef.current = null;
      sessionRef.current = null;
      seats.clear();
      llmSeats.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, pluginId, pluginVersion]);

  // Keep session gameConfig in sync when lobby options change (do not remount room).
  useEffect(() => {
    if (!isHost) return;
    if (stakes) {
      sessionRef.current?.setGameConfig({ ...stakes });
      return;
    }
    sessionRef.current?.setGameConfig({ edition });
    if (typeof window !== "undefined" && !roomIdFromUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("edition", edition);
      window.history.replaceState({}, "", url.toString());
    }
  }, [edition, stakes, isHost, roomIdFromUrl]);

  useEffect(() => {
    if (isHost || !roomIdFromUrl || window.__GAME_ENGINE_OFFLINE__ === true) return;
    const attempt = new AbortController();
    let active = true;
    let handshakeTimer: number | undefined;
    let reconnectTimer: number | undefined;
    const stop = () => {
      active = false;
      window.clearTimeout(handshakeTimer);
      guestTransportRef.current?.destroy();
      guestTransportRef.current = null;
    };
    const fail = (reason: string, recover = true) => {
      if (!active) return;
      stop();
      clearPendingAction();
      setGuestStatus("error");
      setError(reason);
      if (recover && guestHasJoined.current && reconnectAttempts.current < 3) {
        const delay = 1500 * 2 ** reconnectAttempts.current++;
        reconnectTimer = window.setTimeout(() => setGuestRetryNonce((value) => value + 1), delay);
      }
    };
    queueMicrotask(() => {
      if (!active) return;
      setGuestStatus("connecting");
      setError(null);
      clearPendingAction();
    });
    const applySync = (sync: {
      phase: "lobby" | "playing" | "finished";
      lobby: unknown;
      view: unknown;
      chat?: unknown[];
      events?: unknown[];
    }) => {
      const lb = sync.lobby as LobbyState;
      setLobby(lb);
      setPhase(sync.phase);
      setView(sync.view);
      setChat((sync.chat ?? []) as AiChatMessage[]);
      // setLobby has not committed yet. These events belong to this revision.
      if (sync.events?.length) appendEvents(sync.events as Event[], { snapshot: lb });
      if (editions && typeof lb.edition === "string" && lb.edition) {
        setEdition(editions.normalize(lb.edition));
      }
      const gc = lb.gameConfig;
      if (mod.lobby?.stakes && gc && typeof gc.smallBlind === "number" && typeof gc.bigBlind === "number" && typeof gc.startingStack === "number") {
        setStakes({ smallBlind: gc.smallBlind, bigBlind: gc.bigBlind, startingStack: gc.startingStack });
      }
      clearPendingAction();
    };
    const handleUpdate = (update: GuestRoomUpdate) => {
      if (!active || !update) return;
      if (update.type === "joined") {
        window.clearTimeout(handshakeTimer);
        guestHasJoined.current = true;
        reconnectAttempts.current = 0;
        setError(null);
        setMyId(update.playerId);
        setControllingId(update.playerId);
        setGuestStatus("joined");
        applySync(update.sync);
      } else if (update.type === "sync") {
        applySync(update.sync);
      } else if (update.type === "accepted" || update.type === "rejected") {
        if (pendingActionRef.current === update.clientActionId) {
          clearPendingAction();
          if (update.type === "rejected") setError(update.error);
        }
      } else if (update.type === "joinRejected") {
        fail(locale === "zh" ? `无法加入：${update.error}` : `Cannot join: ${update.error}`, false);
      } else if (update.type === "chat") {
        setChat((items) => items.some((item) => item.at === update.message.at && item.playerId === update.message.playerId && item.text === update.message.text) ? items : [...items, update.message]);
      } else if (update.type === "aiPresence") {
        const p = update.payload as { type: string; playerId: string; started?: boolean };
        if (p.type === "ai/thinking") {
          setThinkingIds((previous) => {
            const next = p.started ? (previous.includes(p.playerId) ? previous : [...previous, p.playerId]) : previous.filter((id) => id !== p.playerId);
            setThinkingId(next[0] ?? null);
            return next;
          });
        }
      }
    };
    const connect = async () => {
      try {
        const { createPeerRoomGuest, createLanRoomGuest } = await import("@/game-engine/network");
        const createGuest = lanInvite ? createLanRoomGuest : createPeerRoomGuest;
        const guest = await createGuest(roomIdFromUrl, { signal: attempt.signal });
        if (!active) {
          guest.destroy();
          return;
        }
        guestTransportRef.current = guest;
        const ctl = guestRoomRef.current ?? new GuestRoomController(pluginId, roomIdFromUrl, undefined, pluginVersion);
        guestRoomRef.current = ctl;
        guest.onMessage((message) => handleUpdate(ctl.handle(message)));
        guest.onStatus((status, reason) => {
          if (status === "open") return;
          fail(locale === "zh" ? `与房主断开：${reason ?? "连接已关闭"}` : `Disconnected from host: ${reason ?? "Connection closed"}`);
        });
        if (!active) return;
        handshakeTimer = window.setTimeout(() => {
          fail(locale === "zh"
            ? "等待房主确认入房超时。请确认房主页面仍开着，并让双方刷新到同一版本后重试。"
            : "The host did not confirm your seat. Keep the host page open and retry with both pages on the same version.");
        }, 15_000);
        if (!guest.send(ctl.joinRequest(displayNameRef.current || (locale === "zh" ? "玩家" : "Player")))) {
          fail(locale === "zh" ? "连接已关闭，请重新连接。" : "Connection closed. Reconnect to retry.");
        }
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        fail(locale === "zh" ? `加入失败：${reason}` : `Join failed: ${reason}`);
      }
    };
    void connect();
    return () => {
      attempt.abort();
      stop();
      window.clearTimeout(reconnectTimer);
      window.clearTimeout(pendingActionTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, roomIdFromUrl, pluginId, pluginVersion, lanInvite, guestRetryNonce, clearPendingAction]);

  const reconnectGuest = () => {
    reconnectAttempts.current = 0;
    setGuestStatus("connecting");
    setGuestRetryNonce((value) => value + 1);
  };

  const resolveAiSeat = async (
    seatId: string,
    requestedMode?: ComputerMode,
  ): Promise<{ seat: AiSeat; isLlm: boolean }> => {
    const mode = window.__GAME_ENGINE_OFFLINE__ === true ? "local" : requestedMode;
    const existing = aiRef.current.get(seatId);
    if (existing && (mode !== "local" || !llmSeatIdsRef.current.has(seatId))) {
      return { seat: existing, isLlm: llmSeatIdsRef.current.has(seatId) };
    }
    const { seat, isLlm } = await createComputerSeat(
      seatId, mode, modRef.current.createMockSeat, loadApiKey, createModelSeat,
    );
    aiRef.current.set(seatId, seat);
    if (isLlm) llmSeatIdsRef.current.add(seatId);
    else llmSeatIdsRef.current.delete(seatId);
    return { seat, isLlm };
  };

  /** Paced host advances requested by the plugin. */
  async function runAutoAdvanceIfNeeded() {
    if (!isHost || autoAdvanceRunning.current || aiRunning.current) return;
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "playing") return;
    const stub = modRef.current.tryAutoAdvance?.(s.getView(hostId));
    if (!stub) return;

    autoAdvanceRunning.current = true;
    try {
      const snap = s.getView(hostId) as { resolveRemaining?: number };
      const remaining = snap.resolveRemaining ?? 1;
      // Longer beat when many cards left (right after reveal)
      const delay =
        remaining >= 3
          ? 1050 + Math.floor(Math.random() * 400)
          : 850 + Math.floor(Math.random() * 350);
      await sleep(delay);
      if (!modRef.current.tryAutoAdvance?.(s.getView(hostId))) return;
      const action = { ...stub, playerId: hostId };
      const result = s.submitAction(action);
      if (result.ok) {
        appendEvents(result.events);
        publishActionResult(result);
        tick();
      } else {
        setError(result.error);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "auto advance failed");
    } finally {
      autoAdvanceRunning.current = false;
    }
    await runAutoAdvanceIfNeeded();
    await runAiIfNeeded();
  }

  async function runAiIfNeeded() {
    if (aiRunning.current || autoAdvanceRunning.current) return;
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "playing") return;

    // Prefer stepped resolve over AI turns
    if (modRef.current.tryAutoAdvance?.(s.getView(hostId))) {
      await runAutoAdvanceIfNeeded();
      return;
    }

    const pending = collectPendingAiIds(s, s.getAiSeatIds());
    if (pending.length === 0) return;

    const actorPhase = (s.getView(pending[0]!) as AiActorView).phase;
    // Coop specials: humans decide; AI only auto-closes when the table is AI-only.
    if (actorPhase === "specials") {
      const hasHuman = s
        .getLobby()
        .seats.some((seat) => seat.kind === "human");
      if (hasHuman) return;
    }

    const parallelSelect =
      modRef.current.plugin.metadata.pacing === "simultaneous" &&
      actorPhase === "selecting" &&
      pending.length > 1;

    const actors = parallelSelect ? pending : [pending[0]!];

    aiRunning.current = true;
    const matchSeed = s.getSeed();
    const sameMatch = () => sessionRef.current === s && s.getSeed() === matchSeed;

    const markThinking = (ids: string[], detail: string) => {
      setThinkingIds(ids);
      setThinkingId(ids[0] ?? null);
      setThinkingDetail(detail);
      for (const id of ids) {
        hostRoomRef.current?.broadcastAiPresence({
          type: "ai/thinking", playerId: id, started: true,
        });
      }
    };

    const clearThinking = (ids: string[]) => {
      setThinkingIds([]);
      setThinkingId(null);
      setThinkingDetail(null);
      for (const id of ids) {
        hostRoomRef.current?.broadcastAiPresence({
          type: "ai/thinking", playerId: id, started: false,
        });
      }
    };

    const pushThinkProgress = (p: {
      note?: string;
      thinkingText?: string;
      draftText?: string;
    }) => {
      // Never show a private model response to the opposing host.
      if (modRef.current.lobby?.chooseComputerMode) {
        if (p.note) setThinkingDetail(p.note);
        return;
      }
      const parts: string[] = [];
      if (p.thinkingText?.trim()) parts.push(p.thinkingText.trim());
      else if (p.note) parts.push(p.note);
      if (p.draftText?.trim()) {
        const d = p.draftText.trim();
        parts.push(
          parts.length ? `---\n${d.slice(-400)}` : d.slice(-600),
        );
      }
      if (parts.length) setThinkingDetail(parts.join("\n"));
    };

    /** Action / result lines only — skip “thinking…” / fallback UI noise. */
    const battleLog = battleLogLinesForAi(playLogRef.current);

    /** Decide without submitting (safe to run in parallel). */
    const decideForSeat = async (current: string) => {
      const turn = s.captureComputerTurn(current);
      if (!turn) return null;
      const isCurrent = () => sessionRef.current === s && turn.isCurrent();
      const paceMs = modRef.current.computerPacing?.decisionMilliseconds ?? aiThinkPaceMs();
      const thinkStarted = Date.now();
      const v = s.getView(current);
      const auto = modRef.current.tryAutoAiAction?.(v, current) ?? null;
      if (auto) {
        await sleep(1600 + Math.floor(Math.random() * 1200));
        if (!isCurrent()) return null;
        const { seat, isLlm } = await resolveAiSeat(current, turn.mode);
        return {
          isCurrent,
          playerId: current,
          action: auto,
          isLlm,
          seat,
          auto: true,
        };
      }

      const { seat, isLlm } = await resolveAiSeat(current, turn.mode);
      if (!isCurrent()) return null;
      const idleMs = isLlm ? 90_000 : 8_000;
      const absoluteMaxMs = isLlm ? 15 * 60_000 : undefined;
      let action: Action;
      let speak: string | undefined;
      try {
        const decide = withIdleTimeout(
          ({ ping }) =>
            seat.think(v, {
              localContext: isLlm ? undefined : s.getLocalAiContext(),
              battleLog,
              onProgress: (p) => {
                ping();
                if (isCurrent() && (!parallelSelect || actors[0] === current)) {
                  pushThinkProgress(p);
                }
              },
            }),
          idleMs,
          "AI think",
          absoluteMaxMs,
        );
        const [, decided] = await Promise.all([sleep(paceMs), decide]);
        action = decided.action;
        speak = decided.speak;
      } catch (err) {
        if (!isCurrent()) return null;
        const mock = modRef.current.createMockSeat(current);
        const remaining = Math.max(0, paceMs - (Date.now() - thinkStarted));
        const [decided] = await Promise.all([
          mock.think(s.getView(current), {
            localContext: s.getLocalAiContext(),
            localFallback: isLlm ? undefined : "timeout-or-error",
            battleLog,
            onProgress: (p) => {
              if (isCurrent() && (!parallelSelect || actors[0] === current)) {
                pushThinkProgress(p);
              }
            },
          }),
          remaining > 0 ? sleep(remaining) : Promise.resolve(),
        ]);
        if (!isCurrent()) return null;
        action = decided.action;
        speak = decided.speak;
        const why =
          err instanceof Error && /idle timeout/i.test(err.message)
            ? locale === "zh"
              ? "模型长时间未响应"
              : "The model stopped responding"
            : err instanceof Error && /timeout/i.test(err.message)
              ? locale === "zh"
                ? "模型请求超时"
                : "The model request timed out"
              : locale === "zh"
                ? "模型未能给出有效行动"
                : "The model could not choose a valid action";
        appendLog((names) => [
          {
            id: `fallback-${current}-${Date.now()}`,
            at: Date.now(),
            text:
              locale === "zh"
                ? `${names[current] ?? current} · ${why}，仅这一步暂用本地决策。`
                : `${names[current] ?? current} · ${why}. Used a local decision for this step only.`,
            tone: "warn",
          },
        ]);
      }
      return {
        isCurrent,
        playerId: current,
        action,
        speak,
        isLlm,
        seat,
        auto: false,
      };
    };

    const submitDecided = async (decided: Awaited<ReturnType<typeof decideForSeat>>): Promise<boolean> => {
      if (!decided?.isCurrent()) return true;
      const current = decided.playerId;
      const fresh = s.getView(current) as AiActorView;
      // A missing legal-action list still permits submission by the current player.
      if (Array.isArray(fresh.legal)) {
        if (!fresh.legal.length) return true;
        if (fresh.phase === "selecting" && fresh.you?.hasPlayed) return true;
      }

      let action = { ...decided.action, playerId: current };
      let speak = decided.speak;
      let result = s.submitAction(action);

      if (!result.ok && decided.isLlm) {
        const rejectErr = result.error;
        const rejected = action;
        appendLog((names) => [
          {
            id: `illegal-retry-${Date.now()}`,
            at: Date.now(),
            text:
              locale === "zh"
                ? `${names[current] ?? current}：出牌非法（${rejectErr}），把错误反馈给 LLM 重试…`
                : `${names[current] ?? current}: illegal (${rejectErr}); retrying LLM with feedback…`,
            tone: "warn",
          },
        ]);
        setThinkingDetail(
          locale === "zh"
            ? `非法：${rejectErr} · 重新请求 LLM…`
            : `Illegal: ${rejectErr} · re-asking LLM…`,
        );
        try {
          const retryDecided = await withIdleTimeout(
            ({ ping }) =>
              decided.seat.think(s.getView(current), {
                battleLog: battleLogLinesForAi(playLogRef.current),
                illegalRetry: {
                  rejectedAction: rejected,
                  error: rejectErr,
                },
                onProgress: (p) => {
                  ping();
                  if (decided.isCurrent()) pushThinkProgress(p);
                },
              }),
            90_000,
            "AI illegal retry",
          );
          if (!decided.isCurrent()) return true;
          action = { ...retryDecided.action, playerId: current };
          speak = retryDecided.speak;
          result = s.submitAction(action);
        } catch {
          result = { ok: false, error: rejectErr };
        }
      }

      if (!result.ok) {
        const mock = modRef.current.createMockSeat(current);
        await sleep(400 + Math.floor(Math.random() * 400));
        if (!decided.isCurrent()) return true;
        const retry = await mock.think(s.getView(current), {
          localContext: s.getLocalAiContext(),
          localFallback: decided.isLlm ? undefined : "illegal",
        });
        if (!decided.isCurrent()) return true;
        action = { ...retry.action, playerId: current };
        speak = retry.speak;
        result = s.submitAction(action);
        if (!result.ok) {
          setError(result.error);
          return false;
        }
        appendLog((names) => [
          {
            id: `illegal-${Date.now()}`,
            at: Date.now(),
            text:
              locale === "zh"
                ? `${names[current] ?? current} · 模型重试后仍未给出合法行动，仅这一步暂用本地决策。`
                : `${names[current] ?? current} · The retry was invalid. Used a local decision for this step only.`,
            tone: "warn",
          },
        ]);
      }

      appendEvents(result.events, { stripBubbleFor: current });
      publishActionResult(result);
      publishAiSpeak(current, result.events, modRef.current.lobby?.chooseComputerMode ? undefined : speak);
      tick();
      return true;
    };

    try {
      const thinkStarted = Date.now();
      if (parallelSelect) {
        markThinking(
          actors,
          locale === "zh"
            ? `${actors.length} 名 AI 同时选牌…`
            : `${actors.length} AIs choosing cards…`,
        );
        appendLog((names) => [
          {
            id: `think-parallel-${thinkStarted}`,
            at: thinkStarted,
            text:
              locale === "zh"
                ? `${actors.map((id) => names[id] ?? id).join("、")} 同时选牌…`
                : `${actors.map((id) => names[id] ?? id).join(", ")} choosing…`,
          },
        ]);
        const decidedList = await Promise.all(
          actors.map((id) => decideForSeat(id)),
        );
        for (const decided of decidedList) {
          const ok = await submitDecided(decided);
          if (!ok) return;
        }
        await sleep(aiBetweenPlaysMs());
      } else {
        const current = actors[0]!;
        markThinking(
          [current],
          locale === "zh" ? "准备决策…" : "Preparing decision…",
        );
        appendLog((names) => [
          {
            id: `think-${current}-${thinkStarted}`,
            at: thinkStarted,
            text:
              locale === "zh"
                ? `${names[current] ?? current} 正在思考…`
                : `${names[current] ?? current} is thinking…`,
          },
        ]);
        const decided = await decideForSeat(current);
        if (decided?.auto) {
          setThinkingDetail(
            locale === "zh"
              ? `自动步骤：${decided.action.type}`
              : `Auto step: ${decided.action.type}`,
          );
        }
        const ok = await submitDecided(decided);
        if (!ok) return;
        const pacing = modRef.current.computerPacing;
        if (pacing) await sleep(pacing.betweenMilliseconds);
        else {
          await sleep(350 + Math.floor(Math.random() * 350));
          await sleep(aiBetweenPlaysMs());
        }
      }
    } catch (e) {
      if (sameMatch()) setError(e instanceof Error ? e.message : "AI failed");
    } finally {
      if (sameMatch()) {
        clearThinking(actors);
        aiRunning.current = false;
      }
    }
    if (!sameMatch()) return;
    await runAutoAdvanceIfNeeded();
    await runAiIfNeeded();
  }

  const onEditionChange = (id: string) => {
    if (!editions) return;
    const next = editions.normalize(id);
    if (next === edition) return;
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "lobby") return;
    const cap = maxSeatsForEdition(next);
    // Trim overflow seats when switching to a smaller edition (keep host).
    while (s.getLobby().seats.length > cap) {
      const seats = s.getLobby().seats;
      const drop = [...seats].reverse().find((x) => x.id !== hostId);
      if (!drop) break;
      s.removeSeat(drop.id);
      localSeatIdsRef.current.delete(drop.id);
      aiRef.current.delete(drop.id);
      llmSeatIdsRef.current.delete(drop.id);
    }
    s.setGameConfig({ edition: next });
    setEdition(next);
    setStartError(null);
    setError(null);
    tick();
    hostRoomRef.current?.publishState();
  };

  const onHostDisplayNameCommit = () => {
    if (!isHost) return;
    const s = sessionRef.current;
    if (!s || !s.setSeatName(hostId, displayName)) return;
    broadcastLobby();
  };

  const onStakesChange = (patch: {
    smallBlind?: number;
    bigBlind?: number;
    startingStack?: number;
  }) => {
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "lobby") return;
    if (!stakes || !mod.lobby?.stakes) return;
    const next = mod.lobby.stakes.normalize({ ...stakes, ...patch });
    setStakes(next);
    s.setGameConfig({ ...next });
    hostRoomRef.current?.publishState();
    setError(null);
    tick();
  };

  const onAddAi = () => {
    const s = sessionRef.current;
    if (!s) return;
    if (s.getLobby().seats.length >= maxSeats) {
      setError(
        locale === "zh"
          ? `该版本最多 ${maxSeats} 人`
          : `This edition allows at most ${maxSeats} players`,
      );
      return;
    }
    const seats = s.getLobby().seats;
    let n = seats.filter((seat) => seat.kind === "ai").length + 1;
    while (seats.some((seat) => seat.id === `ai-${n}`)) n++;
    const id = `ai-${n}`;
    const name = mod.lobby?.computerNames?.[n - 1]?.[language];
    const local = hostConnection.status === "offline" || mod.lobby?.chooseComputerMode;
    s.addAiSeat(id, name ?? `AI ${n}`, local ? "local" : undefined);
    setStartError(null);
    broadcastLobby();
    return id;
  };

  const onAddHotseat = () => {
    const s = sessionRef.current;
    if (!s) return;
    if (s.getLobby().seats.length >= maxSeats) {
      setError(
        locale === "zh"
          ? `该版本最多 ${maxSeats} 人`
          : `This edition allows at most ${maxSeats} players`,
      );
      return;
    }
    const seats = s.getLobby().seats;
    let n = seats.length;
    while (seats.some((seat) => seat.id === `p-${n}`)) n++;
    const id = `p-${n}`;
    s.addHumanSeat(id, `${locale === "zh" ? "玩家" : "Player"} ${n}`);
    localSeatIdsRef.current.add(id);
    setStartError(null);
    broadcastLobby();
    return id;
  };

  const broadcastLobby = () => {
    const s = sessionRef.current;
    if (!s) return;
    tick();
    hostRoomRef.current?.publishState();
  };

  const onComputerModeChange = (id: string, mode: ComputerMode) => {
    if (startPending.current || !sessionRef.current?.setComputerMode(id, mode)) return;
    setStartError(null);
    broadcastLobby();
  };

  const onExpansionsChange = (enabledExpansions: string[]) => {
    const session = sessionRef.current;
    if (startPending.current || session?.getPhase() !== "lobby") return;
    session.setGameConfig({ enabledExpansions });
    setStartError(null);
    broadcastLobby();
  };

  const onRemoveSeat = (playerId: string) => {
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "lobby") return;
    s.removeSeat(playerId);
    localSeatIdsRef.current.delete(playerId);
    aiRef.current.delete(playerId);
    llmSeatIdsRef.current.delete(playerId);
    hostRoomRef.current?.forgetPlayer(playerId);
    setStartError(null);
    broadcastLobby();
  };

  const onMoveSeat = (id: string, delta: -1 | 1) => {
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "lobby") return;
    if (!s.moveSeat(id, delta)) return;
    broadcastLobby();
  };

  const onShuffleSeats = () => {
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "lobby") return;
    s.shuffleSeats(createRng(`lobby-shuffle-${Date.now()}`));
    broadcastLobby();
  };

  const startSeatError = (count: number) => {
    if (requiresModel && (!keyConfigured || !createModelSeat)) {
      return locale === "zh"
        ? "请先设置 DeepSeek 密钥，或将电脑改为本地算法。"
        : "Set a DeepSeek key or switch the computer to local play.";
    }
    const reason = mod.lobby?.startSeatError?.(count, edition, locale);
    if (reason) return reason;
    const min = mod.plugin.metadata.minPlayers;
    if (count < min) {
      return locale === "zh" ? `至少需要 ${min} 人` : `At least ${min} players required`;
    }
  };

  const onStart = async () => {
    const s = sessionRef.current;
    if (!s || startPending.current) return;
    const seatError = startSeatError(s.getLobby().seats.length);
    if (seatError) {
      setStartError(seatError);
      return;
    }

    startPending.current = true;
    setStarting(true);
    setStartError(null);
    for (const seat of s.getLobby().seats) {
      if (seat.kind === "human") s.setReady(seat.id, true);
    }

    try {
      const result = await s.start();
      if (!result.ok) {
        setStartError(
          result.error === "api key required for AI seats" && locale === "zh"
            ? "AI 席位需要 API 密钥"
            : result.error,
        );
        return;
      }
    } catch {
      setStartError(locale === "zh" ? "开局失败，请重试。" : "Could not start the match. Try again.");
      return;
    } finally {
      startPending.current = false;
      setStarting(false);
    }
    // One revisioned snapshot changes lobby → playing and includes each guest's private view.
    hostRoomRef.current?.publishState();
    setPlayLog([
      {
        id: `start-${Date.now()}`,
        at: Date.now(),
        text: locale === "zh" ? "对局开始" : "Match started",
        tone: "win",
      },
    ]);
    tick();
    await runAutoAdvanceIfNeeded();
    await runAiIfNeeded();
  };

  const onRematch = () => {
    if (!isHost) return;
    const s = sessionRef.current;
    if (!s) return;
    const result = s.rematch(newSeed());
    if (!result.ok) {
      setError(result.error);
      return;
    }
    resetEventHistory(`${pluginId}:${roomId || "local"}:rematch:${Date.now()}`);
    aiRunning.current = false;
    autoAdvanceRunning.current = false;
    for (const playerId of thinkingIds) {
      hostRoomRef.current?.broadcastAiPresence({ type: "ai/thinking", playerId, started: false });
    }
    setThinkingIds([]);
    setThinkingId(null);
    setThinkingDetail(null);
    const line = {
      id: `rematch-${Date.now()}`,
      at: Date.now(),
      text: mod.rematch?.message[language] ??
        (locale === "zh" ? "再来一局 · 重新发牌" : "Play again · new deal"),
      tone: "win" as const,
    };
    if (mod.rematch?.keepSessionLog) {
      setPlayLog((prev) => [...prev, line]);
    } else {
      setPlayLog([line]);
      setChat([]);
    }
    if (result.events.length) appendEvents(result.events);
    hostRoomRef.current?.publishState(result.events);
    tick();
    void (async () => {
      await runAutoAdvanceIfNeeded();
      await runAiIfNeeded();
    })();
  };

  const onDispatch = (action: Action) => {
    if (!isHost) {
      const guest = guestTransportRef.current;
      const ctl = guestRoomRef.current;
      if (!guest || !ctl || guestStatus !== "joined" || pendingActionRef.current) return;
      const request = ctl.actionRequest(action);
      if (!guest.send(request)) return;
      pendingActionRef.current = request.payload.clientActionId;
      setGuestActionPending(true);
      pendingActionTimer.current = window.setTimeout(() => {
        clearPendingAction();
        setError(locale === "zh" ? "未收到操作确认，正在重新同步…" : "The action was not confirmed. Resyncing…");
        reconnectGuest();
      }, 8000);
      return;
    }
    const s = sessionRef.current;
    if (!s) return;
    const result = s.submitAction(action);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    appendEvents(result.events);
    publishActionResult(result);
    tick();
    void (async () => {
      await runAutoAdvanceIfNeeded();
      await runAiIfNeeded();
    })();
  };

  const onChat = (text: string) => {
    const playerId = isHost && mod.lobby?.privateTurnHandoff ? controllingId : myId;
    publishChat({ playerId, text, at: Date.now() });
  };

  const displayLobby = lobby && presentation.nameOf
    ? { ...lobby, seats: displaySeats(lobby.seats, presentation.nameOf) }
    : lobby;
  const nameOf = (playerId: string) => {
    const seat = displayLobby?.seats.find((s) => s.id === playerId);
    return seat?.name ?? playerId;
  };

  const shareUrl = (() => {
    if (typeof window === "undefined" || !roomId) return "";
    const url = new URL(window.location.href);
    if (lanHost && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return "";
    url.searchParams.set("room", roomId);
    if (lanHost) url.searchParams.set("network", "lan");
    else url.searchParams.delete("network");
    if (edition) url.searchParams.set("edition", edition);
    return url.toString();
  })();

  const Table = mod.Table;
  const zhUi = locale === "zh";

  return (
    <div className="relative flex h-full min-h-0 flex-col gap-2 overflow-hidden" onClickCapture={onClickCapture}>
      <GameAudioToggle locale={locale} enabled={gameAudio.enabled} onChange={gameAudio.setEnabled} />
      {mod.lobby?.preloadImages?.map((image) => (
        <link key={image} rel="preload" as="image" href={gameImageUrl(pluginId, image)} />
      ))}
      {error && (
        <div className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
          {error}
          <button
            type="button"
            className="ml-3 cursor-pointer text-xs font-semibold underline"
            onClick={() => setError(null)}
          >
            {zhUi ? "关闭" : "Dismiss"}
          </button>
        </div>
      )}
      {isHost && joinNotice && (
        <div className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {joinNotice}
          <button
            type="button"
            className="ml-3 cursor-pointer text-xs font-semibold underline"
            onClick={() => setJoinNotice(null)}
          >
            {zhUi ? "关闭" : "Dismiss"}
          </button>
        </div>
      )}

      {phase === "lobby" && isHost && (
        <div data-game-lobby={pluginId} className="relative min-h-0 flex-1 overflow-hidden">
          <LobbyView
            locale={locale}
            lobby={displayLobby}
            shareUrl={shareUrl}
            roomStatus={hostConnection.status}
            roomStatusDetail={hostConnection.detail}
            lan={lanHost}
            displayName={displayName}
            onDisplayName={setDisplayName}
            onDisplayNameCommit={onHostDisplayNameCommit}
            onAddAi={onAddAi}
            onAddHotseat={mod.lobby?.allowHotseat === false ? undefined : onAddHotseat}
            onComputerModeChange={hostConnection.status !== "offline" && mod.lobby?.chooseComputerMode
              ? onComputerModeChange : undefined}
            onModelSettings={hostConnection.status === "offline" ? undefined : modelSettings?.open}
            expansions={mod.lobby?.expansions}
            onExpansionsChange={onExpansionsChange}
            onStart={() => void onStart()}
            startBlockedReason={startSeatError(lobby?.seats.length ?? 0)}
            startError={startError}
            starting={starting}
            onReady={() => {
              sessionRef.current?.setReady(hostId, true);
              tick();
            }}
            onMoveSeat={onMoveSeat}
            onShuffleSeats={onShuffleSeats}
            editions={editions?.options.map(({ id, label, hint }) => ({
              id,
              label: label[language],
              hint: hint[language],
            }))}
            edition={edition}
            onEditionChange={editions ? onEditionChange : undefined}
            stakes={stakes}
            onStakesChange={stakes ? onStakesChange : undefined}
            maxSeats={maxSeats}
            onRemoveSeat={isHost ? onRemoveSeat : undefined}
            banner={mod.lobby?.banner && {
              title: mod.lobby.banner.title[language],
              image: gameImageUrl(pluginId, mod.lobby.banner.image),
            }}
            lobbyNotice={lobbyNotice}
          />
        </div>
      )}

      {phase === "lobby" && !isHost && (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex shrink-0 items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-primary-dark">
              {zhUi ? `加入「${gameName}」` : `Joining “${gameName}”`}
            </h2>
            {presentation.settings}
          </div>
          {presentation.banner && <div className="mt-3 shrink-0">{presentation.banner}</div>}
          <p role="status" className="mt-1 shrink-0 text-sm text-stone-700">
            {guestStatus === "connecting"
              ? zhUi
                ? "正在连接房主…"
                : "Connecting to host…"
              : guestStatus === "error"
                ? zhUi
                  ? lanInvite ? "连接失败。请确认设备在同一局域网，且房主页面仍开着。" : "连接失败。请确认房主页面仍开着，并重试。"
                  : lanInvite ? "Connection failed. Check that both devices are on the same network and the host page is open." : "Connection failed. Check that the host page is open and retry."
                : zhUi
                  ? "已进入房间 · 等待房主开战…"
                : "In lobby · waiting for host to start…"}
          </p>
          <p className="mt-2 shrink-0 text-xs leading-relaxed text-stone-700">
            {zhUi
              ? "本局由房主浏览器主持并同步状态；房主关闭页面后，房间也会结束。"
              : "The host browser owns and syncs this match; the room ends when the host page closes."}
          </p>
          {lobbyNotice && (
            <p className="mt-2 shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950">
              {lobbyNotice}
            </p>
          )}
          {mod.lobby?.expansions && (
            <div className="mt-3 shrink-0">
              <ExpansionPicker
                options={mod.lobby.expansions}
                selected={lobby?.gameConfig?.enabledExpansions}
                zh={zhUi}
              />
            </div>
          )}
          <label className="mt-3 block shrink-0">
            <span className="mb-1 block text-xs font-semibold text-stone-500">
              {zhUi ? "你的昵称（断线重连时使用）" : "Your name (used on reconnect)"}
            </span>
            <input
              className="min-h-11 w-full max-w-xs rounded-lg border border-border bg-white px-3 py-2 text-sm"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={zhUi ? "玩家" : "Player"}
            />
          </label>
          {guestStatus === "error" && (
            <button
              type="button"
              onClick={reconnectGuest}
              className="mt-3 min-h-11 w-fit shrink-0 cursor-pointer rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-primary-dark hover:bg-accent/85"
            >
              {zhUi ? "重新连接" : "Reconnect"}
            </button>
          )}
          <div className="mt-4 shrink-0 space-y-2">
            <p className="text-xs font-semibold text-stone-700">
              {zhUi
                ? `座位 ${lobby?.seats.length ?? 0}`
                : `Seats ${lobby?.seats.length ?? 0}`}
            </p>
            {guestStatus === "connecting" && !(lobby?.seats.length) && (
              <p className="rounded-xl bg-surface px-3 py-3 text-sm text-stone-500">
                {zhUi
                  ? "连接成功后会显示房主与其他玩家…"
                  : "Seats appear once the host answers…"}
              </p>
            )}
            {(displayLobby?.seats ?? []).map((s, index) => (
              <div
                key={s.id}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${
                  s.id === myId
                    ? "border-sky-300 bg-sky-50"
                    : "border-border bg-surface"
                }`}
              >
                {LobbySeatBadge ? <LobbySeatBadge index={index} /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-white">
                  {s.name.slice(0, 1)}
                </span>}
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-medium text-primary-dark">
                    {s.name}
                  </span>
                  <p className="text-[11px] text-stone-500">
                    {s.id === lobby?.hostPlayerId
                      ? zhUi
                        ? "房主"
                        : "Host"
                      : s.id === myId
                        ? zhUi
                          ? "你"
                          : "You"
                        : s.kind === "ai"
                          ? s.computerMode === "external" ? "DeepSeek"
                            : s.computerMode === "local" ? (zhUi ? "本地算法" : "Local")
                              : "AI"
                          : zhUi
                            ? "玩家"
                            : "Player"}
                  </p>
                </div>
                {s.ready && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    ✓
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {phase !== "lobby" && !isHost && guestStatus !== "joined" && (
        <div role="status" className="flex shrink-0 items-center justify-between gap-2 rounded-xl bg-surface px-4 py-2 text-sm text-primary-dark">
          {guestStatus === "connecting"
            ? (zhUi ? "正在重新连接房主…" : "Reconnecting to the host…")
            : (zhUi ? "与房主的连接已断开" : "Disconnected from host")}
          {guestStatus === "error" && (
            <button type="button" onClick={reconnectGuest} className="cursor-pointer font-semibold underline">
              {zhUi ? "重新连接" : "Reconnect"}
            </button>
          )}
        </div>
      )}

      {(phase === "playing" || phase === "finished") && view != null ? (
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {!isHost && guestActionPending && (
            <div className="absolute z-20 m-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white shadow-card">
              {zhUi ? "正在等待房主确认…" : "Waiting for host confirmation…"}
            </div>
          )}
          <ErrorBoundary>
            <Table
              audio={gameAudio}
              handoff={!!(mod.lobby?.privateTurnHandoff && hotseatHandoffId)}
              locale={locale}
              view={view}
              myId={controllingId}
              disabled={
                Boolean(hotseatHandoffId) ||
                (!isHost && guestStatus !== "joined") ||
                guestActionPending ||
                thinkingIds.length > 0 &&
                !(
                  mod.plugin.metadata.pacing === "simultaneous" &&
                  (view as AiActorView).phase === "selecting"
                )
              }
              thinkingId={thinkingId}
              thinkingIds={thinkingIds}
              thinkingDetail={thinkingDetail}
              onAction={onDispatch}
              onRematch={isHost ? onRematch : undefined}
              playLog={playLog}
              chat={chat}
              onChat={onChat}
              nameOf={nameOf}
            />
          </ErrorBoundary>
          {isHost && hotseatHandoffId && (
            <PlayModal label={zhUi ? "交接设备" : "Pass the device"} testId="hotseat-handoff">
              <div className="w-full max-w-sm rounded-2xl border border-white/30 bg-surface p-5 text-center shadow-card">
                <h2 className="font-heading text-lg font-bold text-primary-dark">
                  {locale === "zh" ? "请交接设备" : "Hotseat handoff"}
                </h2>
                <p className="mt-2 text-sm text-stone-700">
                  {locale === "zh" ? "请把设备交给下一位玩家" : "Pass the device to"}{" "}
                  <strong>
                    {lobby?.seats.find((seat) => seat.id === hotseatHandoffId)?.name ??
                      hotseatHandoffId}
                  </strong>
                </p>
                <button
                  type="button"
                  autoFocus
                  onClick={acceptHotseatHandoff}
                  className="mt-4 min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 font-heading text-sm font-bold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {locale === "zh" ? "准备好了，继续" : "Ready, continue"}
                </button>
              </div>
            </PlayModal>
          )}
        </div>
      ) : null}
    </div>
  );
}
