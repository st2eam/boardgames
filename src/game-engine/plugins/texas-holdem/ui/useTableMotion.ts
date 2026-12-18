"use client";

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { artStyle, type Theme } from "./themes/registry";
import { transfer } from "./themes/wager";
import type { projectHoldemView } from "../projectView";

type View = ReturnType<typeof projectHoldemView>;
type Point = { x: number; y: number };

// Keep only the public values needed for the next transition, even when a
// client reuses its view object or changes which seat it is watching.
function snapshot(view: View) {
  return {
    hand: view.handNumber,
    finished: view.phase === "finished",
    actor: view.currentPlayerId,
    wager: view.seats.find((s) => s.id === view.currentPlayerId)?.streetBet ?? 0,
    pot: view.potTotal,
    board: view.board.length,
  };
}

function createPlayer() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const animations = new Map<Animation, HTMLElement | undefined>();
  const notes = new Set<OscillatorNode>();
  let audio: AudioContext | null = null;
  let previous: ReturnType<typeof snapshot> | null = null;

  function unlock() {
    if (typeof AudioContext === "undefined") return;
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") void audio.resume().catch(() => {});
    } catch {
      // A device without audio output can still play the full game.
    }
  }

  function mute() {
    if (audio) void audio.close().catch(() => {});
    audio = null;
    notes.clear();
  }

  function note(delay: number, from: number, to: number, length: number, volume: number) {
    if (!audio || audio.state !== "running") return;
    const time = audio.currentTime + delay / 1000;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = from === to ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + length);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
    oscillator.connect(envelope).connect(audio.destination);
    notes.add(oscillator);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      notes.delete(oscillator);
    };
    oscillator.start(time);
    oscillator.stop(time + length);
  }

  function track(animation: Animation, flight?: HTMLElement) {
    animations.set(animation, flight);
    animation.onfinish = animation.oncancel = () => {
      flight?.remove();
      animations.delete(animation);
    };
  }

  function stop() {
    for (const [animation, flight] of animations) {
      animation.cancel();
      flight?.remove();
    }
    animations.clear();
    for (const oscillator of notes) oscillator.stop();
    notes.clear();
  }

  function update(root: HTMLDivElement, view: View, sound: boolean, theme: Theme, ready: boolean) {
    if (!sound && audio) mute();
    const before = previous;
    const now = snapshot(view);
    previous = now;
    const fresh = !before || before.hand !== now.hand;
    if (fresh) stop();
    if (document.hidden) return;

    const action = view.lastAction;
    const dealing = fresh && !now.finished && !action && !now.board;
    // Ignore reconnect snapshots mid-hand. A short blind can end a new
    // hand immediately without a voluntary action.
    const settling = now.finished && before && (fresh
      ? before.hand + 1 === now.hand && !action
      : !before.finished);
    const betting = !fresh && !before.finished && action &&
      action.playerId === before.actor &&
      ["call", "raise", "allin"].includes(action.type) &&
      (settling || now.pot > before.pot ||
        view.seats.some((s) => s.id === action.playerId && s.streetBet > before.wager));
    if (!dealing && !betting && !settling) return;

    const center = root.querySelector<HTMLElement>("[data-pot]");
    if (!center) return;
    const stage = root.getBoundingClientRect();
    if (!stage.width || !stage.height) return;
    const motion = !reduced.matches && typeof root.animate === "function";
    const point = (element: HTMLElement): Point => {
      const r = element.getBoundingClientRect();
      return {
        x: (r.left + r.width / 2 - stage.left) * root.offsetWidth / stage.width - root.clientLeft,
        y: (r.top + r.height / 2 - stage.top) * root.offsetHeight / stage.height - root.clientTop,
      };
    };
    const pot = point(center);
    const seats = new Map(Array.from(root.querySelectorAll<HTMLElement>("[data-seat-id]"),
      (node) => [node.dataset.seatId, node] as const));

    if (dealing) {
      const first = Math.max(0, view.seats.findIndex((s) => s.isSmallBlind));
      const order = [...view.seats.slice(first), ...view.seats.slice(0, first)]
        .map((s) => seats.get(s.id)?.querySelectorAll<HTMLElement>("[data-deal-card]"));
      const cards = [0, 1].flatMap((round) => order.map((pair) => pair?.[round]))
        .filter((c): c is HTMLElement => !!c && !!c.offsetWidth);
      const gap = Math.min(70, 480 / Math.max(1, cards.length - 1));
      // Read positions before starting any transforms. The existing DOM
      // decides which face to show. Never duplicate or inspect card faces.
      const destinations = cards.map((card) => {
        const { rotate, translate } = getComputedStyle(card);
        return { ...point(card), rotate, translate };
      });
      destinations.forEach(({ x, y, rotate, translate }, i) => {
        const delay = gap * i;
        note(delay, 1280 + (i % 3) * 80, 410, 0.043, 0.018);
        if (!motion) return;
        track(cards[i].animate([
          {
            translate: `${pot.x - x}px ${pot.y - y}px`,
            rotate: x > pot.x ? "-22deg" : "22deg",
            scale: 0.62,
            opacity: 0,
          },
          { opacity: 1, offset: 0.18 },
          { translate, rotate, scale: 1, opacity: 1 },
        ], { delay, duration: 300, easing: "cubic-bezier(.2,.64,.22,1)", fill: "backwards" }));
      });
      return;
    }

    function fly(from: Point, to: Point, delay: number, duration: number, amount: number) {
      if (!motion) return;
      const item = document.createElement("i");
      item.className = "holdem-flight";
      item.setAttribute("aria-hidden", "true");
      item.style.left = `${from.x}px`;
      item.style.top = `${from.y}px`;
      root.append(item);
      const x = to.x - from.x;
      const y = to.y - from.y;
      const strategy = ready ? theme.wager : transfer;
      const frames = strategy(item, {
        x, y, amount, large: amount >= view.bigBlind * 4, images: artStyle(theme),
      });
      track(item.animate(frames, { delay, duration, easing: "cubic-bezier(.25,.43,.32,1)", fill: "both" }), item);
    }

    const bettor = betting && seats.get(action.playerId);
    const recipients = settling
      ? view.winners.flatMap((id) => {
          const seat = seats.get(id);
          return seat ? [{ to: point(seat), amount: view.lastAward?.amounts[id] ?? 0 }] : [];
        })
      : [];
    if (bettor) {
      fly(point(bettor), pot, 0, 350, action.amount ?? 0);
      note(0, 410, 185, 0.095, 0.065);
      note(motion ? 275 : 55, 650, 335, 0.07, 0.045);
    }
    if (settling) {
      const flipped = now.board - (fresh ? 0 : before.board);
      // The board's final runout staggers by absolute slot, including when
      // the flop or turn was already on the table before the last call.
      const reveal = flipped > 0 ? 400 + (now.board - 1) * 105 : 0;
      const delay = motion ? Math.max(bettor ? 360 : 0, reveal) : 0;
      recipients.forEach(({ to, amount }, i) => fly(pot, to, delay + i * 46, 450, amount));
      [523.25, 659.25, 783.99].forEach((pitch, i) => {
        note(delay + i * 85, pitch, pitch, 0.31, 0.045);
      });
    }
  }

  const onVisibility = () => { if (document.hidden) stop(); };
  document.addEventListener("visibilitychange", onVisibility);
  reduced.addEventListener("change", stop);
  return {
    unlock,
    update,
    dispose() {
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", stop);
      stop();
      mute();
    },
  };
}

export function useTableMotion(
  root: RefObject<HTMLDivElement | null>,
  view: View,
  sound: boolean,
  theme: Theme,
  ready: boolean,
): () => void {
  const player = useRef<ReturnType<typeof createPlayer> | null>(null);
  useLayoutEffect(() => {
    const instance = createPlayer();
    player.current = instance;
    return () => {
      player.current = null;
      instance.dispose();
    };
  }, []);
  useLayoutEffect(() => {
    // Commit before paint, but discard React Strict Mode's trial mount.
    const instance = player.current;
    queueMicrotask(() => {
      if (instance === player.current && root.current) instance?.update(root.current, view, sound, theme, ready);
    });
  });
  return useCallback(() => player.current?.unlock(), []);
}
