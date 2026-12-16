import type { Event } from "@/game-engine/core";
import type { PlayLogEntry } from "@/game-engine/ui";
import type { PublicLog } from "../rules";

export function formatDuneEvents(events: Event[], locale: string, names?: Record<string, string>): PlayLogEntry[] {
  return events.filter(event => event.type === "dune/public").map((event, index) => {
    const { label, playerId } = event.payload as PublicLog;
    const prefix = playerId ? (names?.[playerId] ?? playerId) + " · " : "";
    return { id: "dune-" + event.actionSeq + "-" + index, at: Date.now(), speakerId: playerId,
      text: prefix + label[locale === "zh" ? "zh" : "en"] };
  });
}
