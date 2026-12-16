import type { PluginPlayModule } from "@/game-engine/ui";
import { normalizeTrioMode, trioModeOptions } from "./editions";
import { createMockTrioSeat } from "./mockSeat";
import { trioPlugin } from "./plugin";
import { TrioTable } from "./ui/TrioTable";
import { formatTrioEvents } from "./ui/formatEvents";

export const trioPlayModule: PluginPlayModule = {
  id: "trio",
  plugin: trioPlugin as PluginPlayModule["plugin"],
  Table: TrioTable,
  lobby: {
    editions: { normalize: normalizeTrioMode, options: trioModeOptions() },
  },
  formatEvents: formatTrioEvents,
  createMockSeat: createMockTrioSeat,
  roomIdPrefix: "trio",
};
