import type { PluginPlayModule } from "@/game-engine/ui";
import { normalizeStakes } from "./rules";
import { texasHoldemPlugin } from "./plugin";
import { createAggressiveHoldemSeat } from "./mockSeat";
import { TexasHoldemTable } from "./ui/TexasHoldemTable";
import { formatHoldemEvents } from "./ui/formatEvents";

export const texasHoldemPlayModule: PluginPlayModule = {
  id: "texas-holdem",
  plugin: texasHoldemPlugin as PluginPlayModule["plugin"],
  Table: TexasHoldemTable,
  lobby: {
    chooseComputerMode: true,
    computerNames: [
      { zh: "枫糖", en: "Maple" }, { zh: "栗子", en: "Hazel" },
      { zh: "夜露", en: "Dew" }, { zh: "白桦", en: "Birch" },
      { zh: "苔苔", en: "Moss" }, { zh: "山岚", en: "Mist" },
      { zh: "橡果", en: "Acorn" }, { zh: "雪松", en: "Cedar" },
    ],
    privateTurnHandoff: true,
    banner: { title: { zh: "松林夜局", en: "Pinewood Poker" }, image: "grove.webp" },
    preloadImages: ["grove.webp", "forest-players.webp", "cones.webp"],
    stakes: { initial: normalizeStakes({}), normalize: normalizeStakes },
  },
  computerPacing: { decisionMilliseconds: 720, betweenMilliseconds: 280 },
  rematch: {
    keepSessionLog: true,
    message: { zh: "下一手 · 房主发牌", en: "Next hand · host dealt" },
  },
  formatEvents: formatHoldemEvents,
  createMockSeat: createAggressiveHoldemSeat,
  roomIdPrefix: "th",
};
