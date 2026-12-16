import type { PluginPlayModule } from "@/game-engine/ui";
import { text } from "./catalog";
import { createDuneSeat } from "./opponents";
import { dunePlugin } from "./plugin";
import { DuneTable } from "./ui/DuneTable";
import { formatDuneEvents } from "./ui/formatEvents";

export const dunePlayModule: PluginPlayModule = {
  id: dunePlugin.id,
  plugin: dunePlugin as PluginPlayModule["plugin"],
  Table: DuneTable,
  computerPacing: { decisionMilliseconds: 460, betweenMilliseconds: 100 },
  lobby: {
    allowHotseat: false,
    chooseComputerMode: true,
    notice: text(
      "3–4 人适配版 · 牌数、部分牌效、哨站和冲突奖励有调整，以桌面说明为准。",
      "3–4 seats · Adapted deck counts, abilities, spy posts and conflict rewards. Use the table descriptions.",
    ),
    expansions: [
      { id: "choam", label: text("宇联商会契约", "CHOAM contracts") },
      { id: "bloodlines", label: text("血脉永续", "Bloodlines") },
      { id: "technology", requires: "bloodlines", label: text("技术模组", "Technology") },
    ],
  },
  formatEvents: formatDuneEvents,
  createMockSeat: createDuneSeat,
  roomIdPrefix: "dune-imperium",
};
