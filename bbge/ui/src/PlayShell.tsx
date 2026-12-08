"use client";

import { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Action, Event } from "@bbge/core";
import { createRng } from "@bbge/core";
import { HostSession, type AiChatMessage, type LobbyState } from "@bbge/runtime";
import type { AiSeat } from "@bbge/ai";
import type { RoomConnectionStatus, RoomGuestTransport, RoomHostTransport } from "@bbge/network";
import {
  maxPlayersForMode,
  minPlayersForMode,
  normalizeNimmtMode,
  type NimmtMode,
} from "../../plugins/six-nimmt/src/modes";
import { normalizeGoEdition } from "../../plugins/go/src/state";
import { goEditionOptions } from "../../plugins/go/src/rules";
import {
  maxPlayersForUnoEdition,
  normalizeUnoEdition,
  unoEditionOptions,
} from "../../plugins/uno/src/editions";
import {
  normalizeTrioMode,
  trioModeOptions,
} from "../../plugins/trio/src/editions";
import { LobbyView } from "./LobbyView";
import { requirePlayModule } from "./registry";
import type { PlayLogEntry, PluginPlayModule } from "./plugin-types";
import { nextPendingLocalSeat } from "./hotseat";
import {
  GuestRoomController,
  HostRoomController,
  type GuestRoomUpdate,
} from "./room-controller";

export interface PlayShellProps {
  locale: string;
  slug: string;
  gameName: string;
  pluginId: string;
  /** Initial Love Letter edition (lobby can change). */
  edition?: string;
  roomIdFromUrl?: string | null;
  lanInvite?: boolean;
  loadApiKey: () => Promise<string | null>;
  /** Shelf-provided LLM seat factory for this plugin (Action + optional speak). */
  createDeepSeekSeat?: (id: string, apiKey: string) => AiSeat;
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

type LoveLetterEditionId = "classic" | "full" | "expansion";

function normalizeLlEdition(v: string | undefined): LoveLetterEditionId {
  if (v === "premium" || v === "classic") return "classic";
  if (v === "expansion") return "expansion";
  return "full";
}

function maxSeatsForLlEdition(edition: LoveLetterEditionId): number {
  if (edition === "classic") return 4;
  if (edition === "expansion") return 8;
  return 6;
}

/** Strip UI-only log lines; keep recent action/result text for LLM context. */
function battleLogLinesForAi(entries: PlayLogEntry[], max = 100): string[] {
  return entries
    .filter(
      (e) =>
        !/^(think-|think-parallel-|fallback-|illegal)/.test(e.id) &&
        e.text.trim().length > 0,
    )
    .slice(-max)
    .map((e) => e.text);
}

const NIMMT_MODE_OPTIONS: {
  id: NimmtMode;
  label: { en: string; zh: string };
  hint: { en: string; zh: string };
}[] = [
  {
    id: "classic",
    label: { en: "Classic", zh: "经典" },
    hint: { en: "2–10 · base rules", zh: "2–10 人 · 基础规则" },
  },
  {
    id: "pro",
    label: { en: "Pro draft", zh: "进阶选牌" },
    hint: { en: "2–6 · draft hands face-up", zh: "2–6 人 · 正面轮流选牌" },
  },
  {
    id: "fan-even-odd",
    label: { en: "Fan: Even/Odd", zh: "粉丝：奇偶" },
    hint: { en: "Parity-locked row", zh: "奇偶限制行" },
  },
  {
    id: "fan-mountain",
    label: { en: "Fan: Mountain", zh: "粉丝：登山" },
    hint: { en: "One descending row", zh: "一行改为降序" },
  },
  {
    id: "fan-jumping-cow",
    label: { en: "Fan: Jumping Cow", zh: "粉丝：跳牛" },
    hint: { en: "Cow fills a slot", zh: "跳牛占位并跳跃" },
  },
  {
    id: "fan-flippin",
    label: { en: "Fan: Flippin’ Digits", zh: "粉丝：翻数字" },
    hint: { en: "Flip tens/ones once", zh: "可翻一次个位十位" },
  },
  {
    id: "buffalo",
    label: { en: "Beat the Buffalo", zh: "击败水牛" },
    hint: { en: "1–6 coop vs buffalo", zh: "1–6 人合作对抗水牛" },
  },
];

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
 * - Plugins with `legal[]` (holdem / 6 nimmt): filter by legal + phase
 * - Plugins without (love-letter): currentPlayerId / pending.playerId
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

  // Love Letter etc.: no legal[] on the projected view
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

export function PlayShell({
  locale,
  gameName,
  pluginId,
  edition: editionProp,
  roomIdFromUrl,
  lanInvite = false,
  loadApiKey,
  createDeepSeekSeat,
}: PlayShellProps) {
  const mod = useMemo(() => requirePlayModule(pluginId), [pluginId]);
  const isHost = !roomIdFromUrl;
  const hostId = useMemo(() => "host", []);
  const isHoldem = pluginId === "texas-holdem";
  const isNimmt = pluginId === "six-nimmt";
  const isLoveLetter = pluginId === "love-letter";
  const isGo = pluginId === "go";
  const isUno = pluginId === "uno";
  const isTrio = pluginId === "trio";
  const [edition, setEdition] = useState(() => {
    if (isNimmt) return normalizeNimmtMode(editionProp ?? "classic");
    if (isGo) return normalizeGoEdition(editionProp ?? "9x9");
    if (isUno) return normalizeUnoEdition(editionProp ?? "classic");
    if (isTrio) return normalizeTrioMode(editionProp ?? "simple");
    return normalizeLlEdition(editionProp ?? "full");
  });
  const [stakes, setStakes] = useState({
    smallBlind: 1,
    bigBlind: 2,
    startingStack: 200,
  });
  const maxSeats = isHoldem
    ? 9
    : isGo
      ? 2
      : isNimmt
        ? maxPlayersForMode(normalizeNimmtMode(edition))
        : isLoveLetter
          ? maxSeatsForLlEdition(normalizeLlEdition(edition))
          : isUno
            ? maxPlayersForUnoEdition(normalizeUnoEdition(edition))
            : isTrio
              ? 6
              : mod.plugin.metadata.maxPlayers;
  const showEditions = isLoveLetter || isNimmt || isGo || isUno || isTrio;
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
    status: RoomConnectionStatus | "connecting";
    detail?: string;
  }>({ status: "connecting" });
  const [lanHost, setLanHost] = useState(false);
  const [guestActionPending, setGuestActionPending] = useState(false);
  const [guestRetryNonce, setGuestRetryNonce] = useState(0);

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

  useEffect(() => {
    modRef.current = mod;
  }, [mod]);

  useEffect(() => {
    playLogRef.current = playLog;
  }, [playLog]);

  const seatNames = useCallback((): Record<string, string> => {
    const seats = sessionRef.current?.getLobby().seats ?? lobby?.seats ?? [];
    return Object.fromEntries(seats.map((s) => [s.id, s.name]));
  }, [lobby]);

  /** Push one atomic, per-seat snapshot after a host-authoritative action. */
  const publishActionResult = useCallback(
    (result: { events: Event[] }) => {
      hostRoomRef.current?.publishState(result.events);
    },
    [],
  );

  const appendEvents = useCallback(
    (events: Event[], opts?: { stripBubbleFor?: string }) => {
      const lines = modRef.current.formatEvents(events, locale, seatNames());
      if (lines.length === 0) return lines;
      const stripped = opts?.stripBubbleFor
        ? lines.map((l) =>
            l.speakerId === opts.stripBubbleFor
              ? { ...l, bubble: undefined }
              : l,
          )
        : lines;
      setPlayLog((prev) => [...prev, ...stripped]);
      return lines;
    },
    [locale, seatNames],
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
      const lines = modRef.current.formatEvents(events, locale, seatNames());
      const fallback = lines.find(
        (l) => l.speakerId === playerId && l.bubble,
      )?.bubble;
      const spoken = speak?.trim();
      const text = spoken || fallback;
      if (!text) return;
      // Record model speak in battle log (action bubbles stay on formatEvents).
      if (spoken) {
        const name = seatNames()[playerId] ?? playerId;
        const at = Date.now();
        setPlayLog((prev) => [
          ...prev,
          {
            id: `speak-${playerId}-${at}`,
            at,
            text:
              locale === "zh" ? `${name}：${spoken}` : `${name}: ${spoken}`,
            tone: "info",
            speakerId: playerId,
          },
        ]);
      }
      publishChat({ playerId, text, at: Date.now() });
    },
    [locale, seatNames, publishChat],
  );

  useEffect(() => {
    if (!isHost) return;
    const prefix = mod.roomIdPrefix ?? "bbge";
    const rid = newRoomId(prefix);
    queueMicrotask(() => setRoomId(rid));
    queueMicrotask(() => setHostConnection({ status: "connecting" }));
    const session = new HostSession(mod.plugin, {
      seed: newSeed(),
      hostPlayerId: hostId,
      canStartAi: async () => true,
      gameConfig: isHoldem
        ? { ...stakes }
        : { edition },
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
      try {
        const { createPeerRoomHost, createLanRoomHost, detectLanServer } = await import("@bbge/network");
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
          session,
          transport: host,
          maxSeats: () => maxSeatsRef.current,
          onLobbyChanged: () => {
            const names = session.getLobby().seats;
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
  }, [isHost, pluginId]);

  // Keep session gameConfig in sync when lobby options change (do not remount room).
  useEffect(() => {
    if (!isHost) return;
    if (isHoldem) {
      sessionRef.current?.setGameConfig({ ...stakes });
      return;
    }
    sessionRef.current?.setGameConfig({ edition });
    if (typeof window !== "undefined" && !roomIdFromUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("edition", edition);
      window.history.replaceState({}, "", url.toString());
    }
  }, [edition, stakes, isHost, isHoldem, roomIdFromUrl]);

  useEffect(() => {
    if (isHost || !roomIdFromUrl) return;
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
      if (sync.events?.length) appendEvents(sync.events as Event[]);
      if (typeof lb.edition === "string" && lb.edition) {
        setEdition(
          pluginId === "six-nimmt"
            ? normalizeNimmtMode(lb.edition)
            : pluginId === "go"
              ? normalizeGoEdition(lb.edition)
              : pluginId === "uno"
                ? normalizeUnoEdition(lb.edition)
                : pluginId === "trio"
                  ? normalizeTrioMode(lb.edition)
                  : normalizeLlEdition(lb.edition),
        );
      }
      const gc = lb.gameConfig;
      if (gc && typeof gc.smallBlind === "number" && typeof gc.bigBlind === "number" && typeof gc.startingStack === "number") {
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
        const { createPeerRoomGuest, createLanRoomGuest } = await import("@bbge/network");
        const createGuest = lanInvite ? createLanRoomGuest : createPeerRoomGuest;
        const guest = await createGuest(roomIdFromUrl, { signal: attempt.signal });
        if (!active) {
          guest.destroy();
          return;
        }
        guestTransportRef.current = guest;
        const ctl = guestRoomRef.current ?? new GuestRoomController(pluginId, roomIdFromUrl);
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
  }, [isHost, roomIdFromUrl, pluginId, lanInvite, guestRetryNonce, clearPendingAction]);

  const reconnectGuest = () => {
    reconnectAttempts.current = 0;
    setGuestStatus("connecting");
    setGuestRetryNonce((value) => value + 1);
  };

  const resolveAiSeat = async (
    seatId: string,
  ): Promise<{ seat: AiSeat; isLlm: boolean }> => {
    const existing = aiRef.current.get(seatId);
    if (existing) {
      return { seat: existing, isLlm: llmSeatIdsRef.current.has(seatId) };
    }
    const key = await loadApiKey();
    if (key && createDeepSeekSeat) {
      const seat = createDeepSeekSeat(seatId, key);
      aiRef.current.set(seatId, seat);
      llmSeatIdsRef.current.add(seatId);
      return { seat, isLlm: true };
    }
    const seat = modRef.current.createMockSeat(seatId);
    aiRef.current.set(seatId, seat);
    return { seat, isLlm: false };
  };

  /** Paced host advances (e.g. 6 nimmt! one card per beat). */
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
    const decideForSeat = async (
      current: string,
    ): Promise<{
      playerId: string;
      action: Action;
      speak?: string;
      isLlm: boolean;
      seat: AiSeat;
      auto: boolean;
    }> => {
      const paceMs = aiThinkPaceMs();
      const thinkStarted = Date.now();
      const v = s.getView(current);
      const auto = modRef.current.tryAutoAiAction?.(v, current) ?? null;
      if (auto) {
        await sleep(1600 + Math.floor(Math.random() * 1200));
        const { seat, isLlm } = await resolveAiSeat(current);
        return {
          playerId: current,
          action: auto,
          isLlm,
          seat,
          auto: true,
        };
      }

      const { seat, isLlm } = await resolveAiSeat(current);
      const idleMs = isLlm ? 90_000 : 8_000;
      const absoluteMaxMs = isLlm ? 15 * 60_000 : undefined;
      let action: Action;
      let speak: string | undefined;
      try {
        const decide = withIdleTimeout(
          ({ ping }) =>
            seat.think(v, {
              battleLog,
              onProgress: (p) => {
                ping();
                if (!parallelSelect || actors[0] === current) {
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
        const mock = modRef.current.createMockSeat(current);
        const remaining = Math.max(0, paceMs - (Date.now() - thinkStarted));
        const [decided] = await Promise.all([
          mock.think(s.getView(current), {
            battleLog,
            onProgress: (p) => {
              if (!parallelSelect || actors[0] === current) {
                pushThinkProgress(p);
              }
            },
          }),
          remaining > 0 ? sleep(remaining) : Promise.resolve(),
        ]);
        action = decided.action;
        speak = decided.speak;
        const why =
          err instanceof Error && /idle timeout/i.test(err.message)
            ? locale === "zh"
              ? "LLM 长时间无响应"
              : "LLM idle (no response)"
            : err instanceof Error && /timeout/i.test(err.message)
              ? locale === "zh"
                ? "LLM 出牌超时"
                : "LLM play timed out"
              : locale === "zh"
                ? "LLM 出牌失败"
                : "LLM play failed";
        setPlayLog((prev) => [
          ...prev,
          {
            id: `fallback-${current}-${Date.now()}`,
            at: Date.now(),
            text:
              locale === "zh"
                ? `${seatNames()[current] ?? current}：${why}，本回合暂用本地决策（下回合仍走 LLM）`
                : `${seatNames()[current] ?? current}: ${why}; local decision this turn only`,
            tone: "warn",
          },
        ]);
      }
      return {
        playerId: current,
        action,
        speak,
        isLlm,
        seat,
        auto: false,
      };
    };

    const submitDecided = async (decided: {
      playerId: string;
      action: Action;
      speak?: string;
      isLlm: boolean;
      seat: AiSeat;
    }): Promise<boolean> => {
      const current = decided.playerId;
      const fresh = s.getView(current) as AiActorView;
      // Only games that expose `legal[]` (holdem / 6 nimmt) use this skip.
      // Love Letter has no legal[] — `!undefined?.length` used to return true
      // without submitAction, so AI spun forever appending “正在思考…”.
      if (Array.isArray(fresh.legal)) {
        if (!fresh.legal.length) return true;
        if (fresh.phase === "selecting" && fresh.you?.hasPlayed) return true;
      }

      let action = decided.action;
      let speak = decided.speak;
      let result = s.submitAction(action);

      if (!result.ok && decided.isLlm) {
        const rejectErr = result.error;
        const rejected = action;
        setPlayLog((prev) => [
          ...prev,
          {
            id: `illegal-retry-${Date.now()}`,
            at: Date.now(),
            text:
              locale === "zh"
                ? `${seatNames()[current] ?? current}：出牌非法（${rejectErr}），把错误反馈给 LLM 重试…`
                : `${seatNames()[current] ?? current}: illegal (${rejectErr}); retrying LLM with feedback…`,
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
                  pushThinkProgress(p);
                },
              }),
            90_000,
            "AI illegal retry",
          );
          action = retryDecided.action;
          speak = retryDecided.speak;
          result = s.submitAction(action);
        } catch {
          result = { ok: false, error: rejectErr };
        }
      }

      if (!result.ok) {
        const mock = modRef.current.createMockSeat(current);
        await sleep(400 + Math.floor(Math.random() * 400));
        const retry = await mock.think(s.getView(current));
        action = retry.action;
        speak = retry.speak;
        result = s.submitAction(action);
        if (!result.ok) {
          setError(result.error);
          return false;
        }
        setPlayLog((prev) => [
          ...prev,
          {
            id: `illegal-${Date.now()}`,
            at: Date.now(),
            text:
              locale === "zh"
                ? `${seatNames()[current] ?? current}：LLM 重试仍非法，本回合改本地补救`
                : `${seatNames()[current] ?? current}: LLM retry still illegal; local fix this turn`,
            tone: "warn",
          },
        ]);
      }

      appendEvents(result.events, { stripBubbleFor: current });
      publishActionResult(result);
      publishAiSpeak(current, result.events, speak);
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
        setPlayLog((prev) => [
          ...prev,
          {
            id: `think-parallel-${thinkStarted}`,
            at: thinkStarted,
            text:
              locale === "zh"
                ? `${actors.map((id) => seatNames()[id] ?? id).join("、")} 同时选牌…`
                : `${actors.map((id) => seatNames()[id] ?? id).join(", ")} choosing…`,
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
        setPlayLog((prev) => [
          ...prev,
          {
            id: `think-${current}-${thinkStarted}`,
            at: thinkStarted,
            text:
              locale === "zh"
                ? `${seatNames()[current] ?? current} 正在思考…`
                : `${seatNames()[current] ?? current} is thinking…`,
          },
        ]);
        const decided = await decideForSeat(current);
        if (decided.auto) {
          setThinkingDetail(
            locale === "zh"
              ? `自动步骤：${decided.action.type}`
              : `Auto step: ${decided.action.type}`,
          );
        }
        const ok = await submitDecided(decided);
        if (!ok) return;
        await sleep(350 + Math.floor(Math.random() * 350));
        await sleep(aiBetweenPlaysMs());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI failed");
    } finally {
      clearThinking(actors);
      aiRunning.current = false;
    }
    await runAutoAdvanceIfNeeded();
    await runAiIfNeeded();
  }

  const onEditionChange = (id: string) => {
    const next = isNimmt
      ? normalizeNimmtMode(id)
      : isGo
        ? normalizeGoEdition(id)
        : isUno
          ? normalizeUnoEdition(id)
          : isTrio
            ? normalizeTrioMode(id)
            : normalizeLlEdition(id);
    if (next === edition) return;
    const s = sessionRef.current;
    if (!s || s.getPhase() !== "lobby") return;
    const cap = isNimmt
      ? maxPlayersForMode(next as NimmtMode)
      : isGo
        ? 2
        : isUno
          ? maxPlayersForUnoEdition(normalizeUnoEdition(next))
          : isTrio
            ? 6
            : maxSeatsForLlEdition(next as LoveLetterEditionId);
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
    setStakes((prev) => {
      const next = { ...prev, ...patch };
      if (next.bigBlind < next.smallBlind * 2) {
        next.bigBlind = next.smallBlind * 2;
      }
      if (next.startingStack < next.bigBlind * 20) {
        next.startingStack = next.bigBlind * 20;
      }
      if (next.startingStack > 100_000) next.startingStack = 100_000;
      s.setGameConfig({ ...next });
      hostRoomRef.current?.publishState();
      return next;
    });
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
    s.addAiSeat(id, `AI ${n}`);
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
    if (isNimmt) {
      const mode = normalizeNimmtMode(edition);
      const min = minPlayersForMode(mode);
      const max = maxPlayersForMode(mode);
      if (count < min || count > max) {
        return locale === "zh" ? `该模式需要 ${min}–${max} 人` : `This mode needs ${min}–${max} players`;
      }
    }
    if (isGo && count !== 2) {
      return locale === "zh" ? "围棋需要恰好 2 人" : "Go needs exactly 2 players";
    }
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
    aiRunning.current = false;
    autoAdvanceRunning.current = false;
    setThinkingId(null);
    setThinkingDetail(null);
    const isLoveLetter = pluginId === "love-letter";
    const keepSessionLog = isHoldem || isLoveLetter;
    const line = {
      id: `rematch-${Date.now()}`,
      at: Date.now(),
      text: isHoldem
        ? locale === "zh"
          ? "下一手 · 房主发牌"
          : "Next hand · host dealt"
        : isLoveLetter
          ? locale === "zh"
            ? "下一轮 · 房主发牌"
            : "Next round · host dealt"
          : locale === "zh"
            ? "再来一局 · 重新发牌"
            : "Play again · new deal",
      tone: "win" as const,
    };
    if (keepSessionLog) {
      setPlayLog((prev) => [...prev, line]);
    } else {
      setPlayLog([line]);
      setChat([]);
    }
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
    publishChat({ playerId: myId, text, at: Date.now() });
  };

  const nameOf = (playerId: string) => {
    const seat = lobby?.seats.find((s) => s.id === playerId);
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
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden">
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
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <LobbyView
            locale={locale}
            lobby={lobby}
            shareUrl={shareUrl}
            roomStatus={hostConnection.status}
            roomStatusDetail={hostConnection.detail}
            lan={lanHost}
            displayName={displayName}
            onDisplayName={setDisplayName}
            onDisplayNameCommit={onHostDisplayNameCommit}
            onAddAi={onAddAi}
            onAddHotseat={onAddHotseat}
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
            editions={
              showEditions
                ? isNimmt
                  ? NIMMT_MODE_OPTIONS.map((m) => ({
                      id: m.id,
                      label: locale === "zh" ? m.label.zh : m.label.en,
                      hint: locale === "zh" ? m.hint.zh : m.hint.en,
                    }))
                  : isGo
                    ? goEditionOptions().map((m) => ({
                        id: m.id,
                        label: locale === "zh" ? m.label.zh : m.label.en,
                        hint: locale === "zh" ? m.hint.zh : m.hint.en,
                      }))
                    : isUno
                      ? unoEditionOptions().map((m) => ({
                          id: m.id,
                          label: locale === "zh" ? m.label.zh : m.label.en,
                          hint: locale === "zh" ? m.hint.zh : m.hint.en,
                        }))
                      : isTrio
                        ? trioModeOptions().map((m) => ({
                            id: m.id,
                            label: locale === "zh" ? m.label.zh : m.label.en,
                            hint: locale === "zh" ? m.hint.zh : m.hint.en,
                          }))
                      : [
                          {
                            id: "classic",
                            label:
                              locale === "zh"
                                ? "经典版（16 张）"
                                : "Classic (16 cards)",
                            hint:
                              locale === "zh"
                                ? "2–4 人 · 公主 = 8 · 无间谍/大臣"
                                : "2–4 players · Princess = 8 · no Spy/Chancellor",
                          },
                          {
                            id: "full",
                            label:
                              locale === "zh"
                                ? "完整版（21 张）"
                                : "Full Game (21 cards)",
                            hint:
                              locale === "zh"
                                ? "2–6 人 · 间谍、大臣 · 公主 = 9"
                                : "2–6 players · Spy & Chancellor · Princess = 9",
                          },
                          {
                            id: "expansion",
                            label:
                              locale === "zh"
                                ? "拓展版（37 张）"
                                : "Expansion (37 cards)",
                            hint:
                              locale === "zh"
                                ? "2–8 人 · 完整版 + 主教/太后/警官等"
                                : "2–8 players · Full + Bishop, Dowager, Constable…",
                          },
                        ]
                : undefined
            }
            edition={edition}
            onEditionChange={
              showEditions && isHost ? onEditionChange : undefined
            }
            stakes={isHoldem ? stakes : undefined}
            onStakesChange={isHoldem && isHost ? onStakesChange : undefined}
            maxSeats={maxSeats}
            onRemoveSeat={isHost ? onRemoveSeat : undefined}
            lobbyNotice={mod.lobbyNotice?.[locale === "zh" ? "zh" : "en"]}
          />
        </div>
      )}

      {phase === "lobby" && !isHost && (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="shrink-0 font-heading text-lg font-bold text-primary-dark">
            {zhUi ? `加入「${gameName}」` : `Joining “${gameName}”`}
          </h2>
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
          {mod.lobbyNotice && (
            <p className="mt-2 shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950">
              {mod.lobbyNotice[locale === "zh" ? "zh" : "en"]}
            </p>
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
            {(lobby?.seats ?? []).map((s) => (
              <div
                key={s.id}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${
                  s.id === myId
                    ? "border-sky-300 bg-sky-50"
                    : "border-border bg-surface"
                }`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-white">
                  {s.name.slice(0, 1)}
                </span>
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
                          ? "AI"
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
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="hotseat-handoff-title"
              data-testid="hotseat-handoff"
              className="absolute inset-0 z-30 flex items-center justify-center bg-primary-dark/80 p-4 backdrop-blur-sm"
            >
              <div className="w-full max-w-sm rounded-2xl border border-white/30 bg-surface p-5 text-center shadow-card">
                <h2 id="hotseat-handoff-title" className="font-heading text-lg font-bold text-primary-dark">
                  {locale === "zh" ? "轮到热座玩家" : "Hotseat handoff"}
                </h2>
                <p className="mt-2 text-sm text-stone-700">
                  {locale === "zh" ? "请把设备交给" : "Pass the device to"}{" "}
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
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
