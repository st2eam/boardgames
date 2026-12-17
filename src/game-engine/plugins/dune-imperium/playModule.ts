import type { PluginPlayModule } from "@/game-engine/ui";
import { text } from "./catalog";
import { createDuneSeat } from "./opponents";
import { dunePlugin } from "./plugin";
import { DuneTable } from "./ui/DuneTable";
import { formatDuneEvents } from "./ui/formatEvents";

export const dunePlayModule: PluginPlayModule = {
  id: dunePlugin.id,
  requireMatchingVersion: true,
  plugin: dunePlugin as PluginPlayModule["plugin"],
  Table: DuneTable,
  computerPacing: { decisionMilliseconds: 460, betweenMilliseconds: 100 },
  lobby: {
    allowHotseat: false,
    chooseComputerMode: true,
    notice: text(
      "3–4 人适配版 · 部分领袖专属牌、契约份数与牌效仍有差异，详见桌面说明。",
      "3–4 seats · Some leader decks, contract counts and abilities differ. Use the table descriptions.",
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
