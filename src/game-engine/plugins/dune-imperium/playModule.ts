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
      "起义 · 3–4人。每轮结束时，若有玩家达到10胜利点，或冲突牌已用尽，进入终局。未启用契约时，每份契约改为2索拉里。",
      "Uprising · 3–4 players. Check at the end of each round. If anyone has at least 10 VP or the conflict deck is empty, start the endgame. Without CHOAM, gain 2 Solari instead of each contract.",
    ),
    expansions: [
      { id: "choam", description: text("加入公共契约和相关卡牌", "Public contracts and related cards"), label: text("宇联商会契约", "CHOAM contracts") },
      { id: "bloodlines", description: text("加入指挥官、技能与扩展领袖", "Commanders, skills and additional leaders"), label: text("血脉永续", "Bloodlines") },
      { id: "technology", requires: "bloodlines", description: text("加入3叠技术板块", "Three technology stacks"), label: text("技术模组", "Technology") },
    ],
  },
  formatEvents: formatDuneEvents,
  createMockSeat: createDuneSeat,
  roomIdPrefix: "dune-imperium",
};
