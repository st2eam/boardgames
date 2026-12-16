import { text, type Effect } from "./catalog";
import type { Rng } from "@/game-engine/core";
import type { Conflict } from "./state";

// Original reward sets for the digital adaptation. Stars pair with any symbol.
function conflict(level: number, zh: string, en: string, symbol: string,
  first: Effect, second: Effect, third: Effect, location?: string): Conflict {
  return { name: text(zh, en), level, symbol, rewards: [first, second, third], ...(location ? { location } : {}) };
}

const firstLevel = [
  conflict(1, "晨雾商队", "Dawn caravan", "▲", { spice: 2, solari: 2 }, { water: 1 }, { solari: 1 }),
  conflict(1, "隐秘水库", "Hidden cistern", "◆", { water: 2, intrigue: 1 }, { spice: 1 }, { solari: 1 }),
  conflict(1, "城郊通道", "City approaches", "●", { solari: 4 }, { intrigue: 1 }, { spice: 1 }, "arrakeen"),
];
const secondLevel = [
  conflict(2, "香料之路", "Spice road", "▲", { points: 1, spice: 1 }, { spice: 2 }, { solari: 2 }),
  conflict(2, "夜袭精炼厂", "Refinery at night", "◆", { points: 1 }, { solari: 4 }, { solari: 2 }, "spiceRefinery"),
  conflict(2, "沙海救援", "Desert rescue", "●", { points: 1, water: 1 }, { water: 1, spice: 1 }, { spice: 1 }),
  conflict(2, "议会交锋", "Council dispute", "▲", { points: 1, intrigue: 1 }, { intrigue: 1, solari: 2 }, { intrigue: 1 }),
  conflict(2, "争夺盆地", "Basin claims", "●", { points: 1 }, { spice: 3 }, { water: 1 }, "imperialBasin"),
  conflict(2, "城门集结", "Muster at the gate", "◆", { points: 1 }, { water: 2 }, { solari: 2 }, "arrakeen"),
  conflict(2, "走私航线", "Smuggler route", "◆", { spice: 4, solari: 4 }, { spice: 2 }, { spice: 1 }),
  conflict(2, "秘密交易", "A secret bargain", "●", { intrigue: 2, solari: 5 }, { solari: 3 }, { intrigue: 1 }),
  conflict(2, "远征营地", "Expedition camp", "▲", { points: 1 }, { intrigue: 1, water: 1 }, { solari: 2 }),
];
const thirdLevel = [
  conflict(3, "厄拉奇恩风暴", "Storm over Arrakeen", "▲", { points: 2 }, { points: 1 }, { spice: 2 }, "arrakeen"),
  conflict(3, "盆地决战", "Basin showdown", "◆", { points: 2 }, { points: 1 }, { water: 1, spice: 1 }, "imperialBasin"),
  conflict(3, "最后的航运", "Final shipment", "●", { points: 2 }, { points: 1 }, { intrigue: 1, spice: 1 }, "spiceRefinery"),
  conflict(3, "沙海霸权", "Dominion of sand", "▲", { points: 2 }, { points: 1 }, { solari: 5 }),
];

export function conflictDeck(random: Rng, bloodlines: boolean) {
  const early = [...firstLevel];
  const middle = [...secondLevel];
  if (bloodlines) {
    early.push(conflict(1, "指挥官试炼", "Command trial", "★", { solari: 4, water: 1 }, { solari: 2 }, { spice: 1 }));
    middle.push(conflict(2, "联合远征", "Joint expedition", "★", { points: 1 }, { spice: 2 }, { intrigue: 1 }));
  }
  return [random.pick(early), ...random.shuffle(middle).slice(0, 5), ...random.shuffle(thirdLevel)];
}
