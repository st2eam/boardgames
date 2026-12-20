"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Event } from "@/game-engine/core";
import { gameAudioUrl, type GameAudioCue, audioPackFor } from "./gameAudioManifest";

const STORAGE_KEY = "game-engine-audio-enabled";

/** Stable enough to identify one event across repeated transport snapshots. */
export function gameAudioEventKey(event: Event, index: number, sessionKey: string): string {
  let payload = "";
  try {
    payload = JSON.stringify(event.payload) ?? "";
  } catch {
    payload = String(event.payload);
  }
  return `${sessionKey}:${event.actionSeq ?? "none"}:${index}:${event.type}:${payload}`;
}

/** Preserve every new event while filtering repeated transport snapshots. */
export function eventAudioCues(events: Event[], sessionKey: string, seen: Set<string>): GameAudioCue[] {
  const cues: GameAudioCue[] = [];
  events.forEach((event, index) => {
    const key = gameAudioEventKey(event, index, sessionKey);
    if (seen.has(key)) return;
    seen.add(key);
    cues.push(eventSoundCue(event));
  });
  return cues;
}

export function eventSoundCue(event: Event): GameAudioCue {
  if (event.payload && typeof event.payload === "object" && "audioCue" in event.payload) {
    const cue = (event.payload as { audioCue?: unknown }).audioCue;
    if (typeof cue === "string" && [
      "click", "action", "agent", "reveal", "card", "recruit", "sandworm", "spy", "combat",
      "resource", "success", "warning", "victory", "defeat", "notification",
    ].includes(cue)) return cue as GameAudioCue;
  }
  const type = event.type.toLowerCase();
  if (type.includes("winner") || type.includes("victory") || type.includes("matchended") || type.includes("gameended")) {
    return "victory";
  }
  if (type.includes("eliminat") || type.includes("defeat") || type.includes("resign") || type.includes("failed") || type.includes("error")) {
    return "defeat";
  }
  if (type.includes("warning") || type.includes("invalid") || type.includes("empty") || type.includes("needchoose")) {
    return "warning";
  }
  if (type.includes("gain") || type.includes("acquire") || type.includes("success") || type.includes("paid")) {
    return "success";
  }
  if (type.includes("draw") || type.includes("reveal") || type.includes("play") || type.includes("card") || type.includes("tile") || type.includes("move") || type.includes("place") || type.includes("take") || type.includes("deal")) {
    return "card";
  }
  if (type.includes("round") || type.includes("street") || type.includes("turn") || type.includes("start") || type.includes("end") || type.includes("direction")) {
    return "notification";
  }
  return "action";
}

export function shouldPlayClick(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return !target.closest("button:disabled, [aria-disabled='true'], input:disabled, select:disabled, textarea:disabled, [data-game-audio-ignore]");
}

type AudioVoice = { element: HTMLAudioElement; busy: boolean };
type AudioQueue = {
  src: string;
  volume: number;
  pending: number;
  active: boolean;
  voices: AudioVoice[];
};

function createAudioQueue(src: string, volume: number): AudioQueue {
  const element = new Audio(src);
  element.preload = "auto";
  element.volume = volume;
  element.load();
  return { src, volume, pending: 0, active: false, voices: [{ element, busy: false }] };
}

function disposeAudioQueues(queues: Map<GameAudioCue, AudioQueue>) {
  for (const queue of queues.values()) {
    queue.pending = 0;
    queue.active = false;
    for (const voice of queue.voices) {
      voice.element.pause();
      voice.element.src = "";
    }
  }
  queues.clear();
}

function drainAudioQueue(queue: AudioQueue) {
  if (queue.active || queue.pending <= 0) return;
  const voice = queue.voices.find(item => !item.busy) ?? (() => {
    const element = new Audio(queue.src);
    element.preload = "auto";
    element.volume = queue.volume;
    return queue.voices[queue.voices.push({ element, busy: false }) - 1];
  })();
  queue.pending--;
  queue.active = true;
  voice.busy = true;
  voice.element.currentTime = 0;
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    voice.element.removeEventListener("ended", finish);
    voice.busy = false;
    queue.active = false;
    drainAudioQueue(queue);
  };
  voice.element.addEventListener("ended", finish, { once: true });
  void voice.element.play().catch(finish);
}

function enqueueAudio(queue: AudioQueue) {
  queue.pending++;
  drainAudioQueue(queue);
}

export interface GameAudioController {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  playClick: () => void;
  playEvents: (events: Event[]) => void;
  resetEventHistory: (sessionKey?: string) => void;
}

export function GameAudioToggle({
  locale,
  enabled,
  onChange,
}: {
  locale: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const zh = locale === "zh";
  return (
    <button
      type="button"
      data-game-audio-toggle="true"
      data-game-audio-ignore="true"
      aria-label={zh ? "音效" : "Sound effects"}
      aria-pressed={enabled}
      title={zh ? (enabled ? "关闭音效" : "打开音效") : (enabled ? "Mute sound effects" : "Enable sound effects")}
      onClick={() => onChange(!enabled)}
      className="absolute left-1/2 top-2 z-30 inline-flex min-h-10 min-w-10 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-surface/95 px-3 text-sm text-primary-dark shadow-card backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2">
        <path d="M4 9h4l5-4v14l-5-4H4z" />
        {enabled ? <path d="M16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" /> : <path d="m17 9 5 6m0-6-5 6" />}
      </svg>
      <span className="sr-only">{zh ? (enabled ? "已开启" : "已关闭") : (enabled ? "On" : "Off")}</span>
    </button>
  );
}

export function useGameAudio(pluginId: string, roomKey: string): GameAudioController {
  const [enabled, setEnabledState] = useState(false);
  const hydratedRef = useRef(false);
  const enabledRef = useRef(enabled);
  const sessionKeyRef = useRef(`${pluginId}:${roomKey || "local"}`);
  const seenRef = useRef<Set<string>>(new Set());
  const queuesRef = useRef<Map<GameAudioCue, AudioQueue>>(new Map());
  const pack = useMemo(() => audioPackFor(pluginId), [pluginId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    hydratedRef.current = true;
    if (window.localStorage.getItem(STORAGE_KEY) === "1") {
      window.setTimeout(() => setEnabledState(true), 0);
    }
  }, []);

  useEffect(() => {
    enabledRef.current = enabled;
    if (hydratedRef.current && typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
    if (!enabled || typeof window === "undefined") {
      if (!enabled) disposeAudioQueues(queuesRef.current);
      return;
    }
    const queues = queuesRef.current;
    for (const cue of Object.keys(pack) as GameAudioCue[]) {
      if (!queues.has(cue)) queues.set(cue, createAudioQueue(gameAudioUrl(pack[cue]), cue === "click" ? 0.32 : 0.46));
    }
  }, [enabled, pack]);

  useEffect(() => () => {
    disposeAudioQueues(queuesRef.current);
  }, []);

  const play = useCallback((cue: GameAudioCue) => {
    if (!enabledRef.current || typeof window === "undefined") return;
    const queues = queuesRef.current;
    const queue = queues.get(cue) ?? (() => {
      const created = createAudioQueue(gameAudioUrl(pack[cue]), cue === "click" ? 0.32 : 0.46);
      queues.set(cue, created);
      return created;
    })();
    enqueueAudio(queue);
  }, [pack]);

  const setEnabled = useCallback((next: boolean) => {
    enabledRef.current = next;
    setEnabledState(next);
    if (next) {
      // The call happens in the user's click handler, which unlocks media on browsers
      // that require a gesture before playback.
      window.setTimeout(() => play("click"), 0);
    }
  }, [play]);

  const playEvents = useCallback((events: Event[]) => {
    const sessionKey = sessionKeyRef.current;
    for (const cue of eventAudioCues(events, sessionKey, seenRef.current)) play(cue);
  }, [play]);

  const resetEventHistory = useCallback((sessionKey = `${pluginId}:${roomKey || "local"}`) => {
    sessionKeyRef.current = sessionKey;
    seenRef.current.clear();
  }, [pluginId, roomKey]);

  const playClick = useCallback(() => play("click"), [play]);
  return useMemo(
    () => ({ enabled, setEnabled, playClick, playEvents, resetEventHistory }),
    [enabled, playClick, playEvents, resetEventHistory, setEnabled],
  );
}
