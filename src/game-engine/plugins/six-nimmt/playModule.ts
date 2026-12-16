import type { Action } from "@/game-engine/core";
import type { PluginPlayModule } from "@/game-engine/ui";
import {
  maxPlayersForMode,
  minPlayersForMode,
  normalizeNimmtMode,
  type NimmtMode,
} from "./modes";
import { createMockSixNimmtSeat } from "./mockSeat";
import { sixNimmtPlugin } from "./plugin";
import { SixNimmtTable } from "./ui/SixNimmtTable";
import { formatNimmtEvents } from "./ui/formatEvents";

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

/** Host paces one placement beat during resolving. */
function tryAutoAdvance(view: unknown): Action | null {
  const v = view as { phase?: string };
  if (v.phase !== "resolving") return null;
  return { type: "resolveStep", playerId: "", payload: {} };
}

export const sixNimmtPlayModule: PluginPlayModule = {
  id: "six-nimmt",
  plugin: sixNimmtPlugin as PluginPlayModule["plugin"],
  Table: SixNimmtTable,
  lobby: {
    editions: {
      normalize: normalizeNimmtMode,
      maxPlayers: (edition) => maxPlayersForMode(normalizeNimmtMode(edition)),
      options: NIMMT_MODE_OPTIONS,
    },
    startSeatError(count, edition, locale) {
      const mode = normalizeNimmtMode(edition);
      const minimum = minPlayersForMode(mode);
      const maximum = maxPlayersForMode(mode);
      if (count < minimum || count > maximum) {
        return locale === "zh"
          ? `该模式需要 ${minimum}–${maximum} 人`
          : `This mode needs ${minimum}–${maximum} players`;
      }
    },
  },
  formatEvents: formatNimmtEvents,
  createMockSeat: createMockSixNimmtSeat,
  tryAutoAdvance,
  roomIdPrefix: "sn",
};
