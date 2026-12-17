import { text, type Effect } from "./catalog";
import type { Rng } from "@/game-engine/core";
import type { Conflict } from "./state";

// Battle symbols: mouse ●, crysknife ▲, ornithopter ◆, wild ★.
function conflict(level: number, zh: string, en: string, symbol: string,
  first: Effect, second: Effect, third: Effect, location?: string): Conflict {
  return { name: text(zh, en), level, symbol, rewards: [first, second, third], ...(location ? { location } : {}) };
}

const firstLevel = [
  conflict(1, "遭遇战", "Skirmish", "▲", { influence: 1 }, { intrigue: 1, spice: 1 }, { spice: 1 }),
  conflict(1, "遭遇战", "Skirmish", "●", { solari: 2 }, { solari: 3 }, { solari: 2 }),
  conflict(1, "遭遇战", "Skirmish", "◆", { intrigue: 1, solari: 1 }, { intrigue: 1, solari: 2 }, { intrigue: 1 }),
];
const secondLevel = [
  conflict(2, "宇联商会安保", "CHOAM Security", "▲", { guild: 1, contract: 1, troops: 1 }, { water: 1, solari: 2, troops: 2 }, { intrigue: 1, troops: 1 }),
  conflict(2, "贸易争端", "Trade Dispute", "●", { contract: 1, water: 1, trash: 1 }, { water: 1, spice: 1, trash: 1 }, { water: 1, troops: 1 }),
  conflict(2, "保卫穴地", "Protect the Sietches", "●", { fremen: 1, water: 1, troops: 1 }, { spice: 3, troops: 1 }, { spice: 2 }),
  conflict(2, "确保帝国盆地", "Secure Imperial Basin", "●", { spice: 2, troops: 1 }, { water: 2, troops: 1 }, { water: 1, troops: 1 }, "imperialBasin"),
  conflict(2, "夺取精炼厂", "Seize Spice Refinery", "▲", { spy: 1, spice: 2 }, { intrigue: 1, spice: 1, troops: 1 }, { spice: 2 }, "spiceRefinery"),
  conflict(2, "暗中角逐", "Shadow Contest", "◆", { sisterhood: 1, intrigue: 1 }, { intrigue: 1, spice: 1, troops: 1 }, { spice: 1, troops: 1 }),
  conflict(2, "围攻厄拉奇恩", "Siege of Arrakeen", "◆", { solari: 2, troops: 2 }, { solari: 4, troops: 1 }, { solari: 3 }, "arrakeen"),
  conflict(2, "香料货船", "Spice Freighters", "▲", { influence: 1, ability: "freighters" }, { water: 1, spice: 1, troops: 1 }, { spice: 1, troops: 1 }),
  conflict(2, "忠诚考验", "Test of Loyalty", "◆", { emperor: 1, spy: 1, solari: 2 }, { solari: 4, troops: 1 }, { solari: 3 }),
];
const thirdLevel = [
  conflict(3, "厄拉奇恩之战", "Battle for Arrakeen", "▲", { points: 1, ability: "paySpies" }, { intrigue: 1, spice: 1, solari: 3 }, { spice: 2, solari: 2 }, "arrakeen"),
  conflict(3, "帝国盆地之战", "Battle for Imperial Basin", "◆", { points: 1, ability: "paySpice" }, { spice: 5 }, { spice: 3 }, "imperialBasin"),
  conflict(3, "精炼厂之战", "Battle for Spice Refinery", "●", { points: 1, ability: "paySolari" }, { intrigue: 1, spice: 3 }, { spice: 3 }, "spiceRefinery"),
  conflict(3, "宣传", "Propaganda", "★", { influence: 2 }, { intrigue: 1, spice: 3 }, { spice: 3 }),
];

export function conflictDeck(random: Rng, bloodlines: boolean) {
  const early = [...firstLevel];
  const middle = [...secondLevel];
  if (bloodlines) {
    early.push(conflict(1, "遭遇战", "Skirmish", "★", { trash: 1 }, { water: 1, solari: 1 }, { solari: 2 }));
    middle.push(conflict(2, "南方风暴", "Storms in the South", "★", { ability: "deep", spice: 2 }, { intrigue: 2, solari: 2 }, { intrigue: 1, solari: 2 }));
  }
  return [random.pick(early), ...random.shuffle(middle).slice(0, 5), ...random.shuffle(thirdLevel)];
}
