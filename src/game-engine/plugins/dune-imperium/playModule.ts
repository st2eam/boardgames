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
    banner: { title: text("沙丘：帝国：起义", "Dune · Imperium Uprising"), image: "desert.webp" },
    allowHotseat: false,
    chooseComputerMode: true,
    notice: text(
      "起义 · 3–4 席 · 轮末达到 10 分或冲突牌耗尽进入终局。未开启契约时，契约格改得 2 索拉里。",
      "Uprising · 3–4 seats · Endgame at round end with 10 points or no conflicts left. Without CHOAM, contract spaces grant 2 Solari.",
    ),
    expansions: [
      { id: "choam", description: text("开放公共契约和相关牌", "Public contracts and related cards"), label: text("宇联商会契约", "CHOAM contracts") },
      { id: "bloodlines", description: text("加入指挥官、技能与扩展领袖", "Commanders, skills and additional leaders"), label: text("血脉永续", "Bloodlines") },
      { id: "technology", requires: "bloodlines", description: text("开放三叠技术板块", "Three technology stacks"), label: text("技术模组", "Technology") },
    ],
  },
  formatEvents: formatDuneEvents,
  createMockSeat: createDuneSeat,
  roomIdPrefix: "dune-imperium",
};
