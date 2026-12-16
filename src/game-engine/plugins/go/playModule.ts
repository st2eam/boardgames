import type { PluginPlayModule } from "@/game-engine/ui";
import { goEditionOptions } from "./rules";
import { normalizeGoEdition } from "./state";
import { goPlugin } from "./plugin";
import { createStrategicGoSeat } from "./mockSeat";
import { GoTable } from "./ui/GoTable";
import { formatGoEvents } from "./ui/formatEvents";

export const goPlayModule: PluginPlayModule = {
  id: "go",
  plugin: goPlugin as PluginPlayModule["plugin"],
  Table: GoTable,
  lobby: {
    editions: { normalize: normalizeGoEdition, options: goEditionOptions() },
    startSeatError(count, _edition, locale) {
      if (count !== 2) {
        return locale === "zh" ? "围棋需要恰好 2 人" : "Go needs exactly 2 players";
      }
    },
  },
  formatEvents: formatGoEvents,
  createMockSeat: createStrategicGoSeat,
  roomIdPrefix: "go",
};
