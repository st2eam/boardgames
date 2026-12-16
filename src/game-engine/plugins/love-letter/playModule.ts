import type { Action, PlayerId } from "@/game-engine/core";
import type { PluginPlayModule } from "@/game-engine/ui";
import { maxPlayersForEdition, normalizeEdition } from "./cards";
import { createMockLoveLetterSeat } from "./mockSeat";
import { loveLetterPlugin } from "./plugin";
import { LoveLetterTable } from "./ui/LoveLetterTable";
import { formatLoveLetterEvents } from "./ui/formatEvents";

function tryAutoAiAction(view: unknown, playerId: PlayerId): Action | null {
  const v = view as {
    pending?: { type?: string; playerId?: string };
  };
  if (v.pending?.playerId !== playerId) return null;
  if (
    v.pending.type === "priestReveal" ||
    v.pending.type === "baronessReveal"
  ) {
    return { type: "acknowledgePriest", playerId, payload: {} };
  }
  if (v.pending.type === "bishopRedraw") {
    // Keep hand by default (redraw is optional)
    return {
      type: "acknowledgePriest",
      playerId,
      payload: { redraw: false },
    };
  }
  return null;
}

/** Registerable play package for Love Letter (Full Game). */
export const loveLetterPlayModule: PluginPlayModule = {
  id: "love-letter",
  plugin: loveLetterPlugin as PluginPlayModule["plugin"],
  Table: LoveLetterTable,
  lobby: {
    editions: {
      normalize: normalizeEdition,
      maxPlayers: (edition) => maxPlayersForEdition(normalizeEdition(edition)),
      options: [
        {
          id: "classic",
          label: { zh: "经典版（16 张）", en: "Classic (16 cards)" },
          hint: {
            zh: "2–4 人 · 公主 = 8 · 无间谍/大臣",
            en: "2–4 players · Princess = 8 · no Spy/Chancellor",
          },
        },
        {
          id: "full",
          label: { zh: "完整版（21 张）", en: "Full Game (21 cards)" },
          hint: {
            zh: "2–6 人 · 间谍、大臣 · 公主 = 9",
            en: "2–6 players · Spy & Chancellor · Princess = 9",
          },
        },
        {
          id: "expansion",
          label: { zh: "拓展版（37 张）", en: "Expansion (37 cards)" },
          hint: {
            zh: "2–8 人 · 完整版 + 主教/太后/警官等",
            en: "2–8 players · Full + Bishop, Dowager, Constable…",
          },
        },
      ],
    },
  },
  rematch: {
    keepSessionLog: true,
    message: { zh: "下一轮 · 房主发牌", en: "Next round · host dealt" },
  },
  formatEvents: formatLoveLetterEvents,
  createMockSeat: createMockLoveLetterSeat,
  tryAutoAiAction,
  roomIdPrefix: "ll",
};
