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
    stakes: { initial: normalizeStakes({}), normalize: normalizeStakes },
  },
  rematch: {
    keepSessionLog: true,
    message: { zh: "下一手 · 房主发牌", en: "Next hand · host dealt" },
  },
  formatEvents: formatHoldemEvents,
  createMockSeat: createAggressiveHoldemSeat,
  roomIdPrefix: "th",
};
