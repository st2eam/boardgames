"use client";

import { createContext, useContext } from "react";
import type { LobbySeat } from "@/game-engine/runtime";
import type { PlayLogEntry, PlayPresentation } from "./plugin-types";

export const PlayPresentationContext = createContext<PlayPresentation>({});

export function usePlayPresentation(): PlayPresentation {
  return useContext(PlayPresentationContext);
}

/** Keep the session's seat records intact, including names supplied to AI seats. */
export function displaySeats(seats: LobbySeat[], nameOf?: PlayPresentation["nameOf"]): LobbySeat[] {
  if (!nameOf) return seats;
  return seats.map((seat, index) => ({
    ...seat,
    name: nameOf(seat.id, seat.name, index),
  }));
}

export function seatNames(seats: LobbySeat[]): Record<string, string> {
  return Object.fromEntries(seats.map(({ id, name }) => [id, name]));
}

/**
 * Format the same public events with both sets of names at insertion time.
 * One line can mention several seats, including people with identical names.
 * Keep the first pass's IDs and timestamps, using only text from the second.
 */
export function formatPresentedLog(
  format: (names: Record<string, string>) => PlayLogEntry[],
  seats: LobbySeat[],
  presentation: PlayPresentation,
): PlayLogEntry[] {
  const entries = format(seatNames(seats));
  const label = presentation.logNameOf ?? presentation.nameOf;
  if (!label || !entries.length) return entries;
  const local = format(seatNames(displaySeats(seats, label)));
  return entries.map((line, i) => ({ ...line, displayText: local[i]?.text ?? line.text }));
}
