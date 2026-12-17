import { text, type Access, type Effect, type Faction, type Text } from "./catalog";
import type { DuneState, DuneView, Player, PublicPlayer } from "./state";

export interface Location {
  id: string;
  name: Text;
  access: Access;
  combat: boolean;
  description: Text;
  posts: string[];
  control: boolean;
  effect: Effect;
  threshold?: Faction;
  worms?: number;
}

// Each post links neighboring locations on this edition's schematic board.
function space(id: string, name: Text, access: Access, posts: string, combat: boolean,
  description: Text, effect: Effect, extra?: Partial<Location>): Location {
  return { id, name, access, combat, posts: posts.split(""), description, effect, control: false, ...extra };
}

export const locations: Location[] = [
  space("sardaukar", text("萨多卡", "Sardaukar"), "emperor", "A", false,
    text("付4香料 · 4兵、1阴谋", "4 spice → 4 troops, 1 intrigue"), { spice: -4, troops: 4, intrigue: 1, emperor: 1 }),
  space("dutifulService", text("恪尽职守", "Dutiful Service"), "emperor", "A", false,
    text("取契约，未开启或用尽则取2索拉里", "Contract or 2 Solari if unavailable"), { contract: 1, emperor: 1 }),
  space("heighliner", text("公会运输舰", "Heighliner"), "guild", "B", true,
    text("付5香料 · 5兵", "5 spice → 5 troops"), { spice: -5, troops: 5, guild: 1 }),
  space("deliverSupplies", text("运送资源", "Deliver Supplies"), "guild", "B", false,
    text("获得1水", "Gain 1 water"), { water: 1, guild: 1 }),
  space("espionage", text("谍报", "Espionage"), "sisterhood", "C", false,
    text("付1香料 · 摸1牌、部署1间谍", "1 spice → draw 1, place a spy"), { spice: -1, draw: 1, spy: 1, sisterhood: 1 }),
  space("secrets", text("秘密", "Secrets"), "sisterhood", "C", false,
    text("取1阴谋，从持有至少4张的对手各取1张", "1 intrigue, steal 1 from each rival holding 4+"), { intrigue: 1, sisterhood: 1 }),
  space("desertTactics", text("沙漠战术", "Desert Tactics"), "fremen", "D", true,
    text("付1水 · 1兵、精简1牌", "1 water → 1 troop, trash a card"), { water: -1, troops: 1, trash: 1, fremen: 1 }),
  space("fremkit", text("弗雷曼装备", "Fremkit"), "fremen", "D", true,
    text("摸1牌", "Draw 1"), { draw: 1, fremen: 1 }),
  space("assemblyHall", text("议事堂", "Assembly Hall"), "landsraad", "E", false,
    text("取1阴谋 · 驻留至揭示加1说服力", "1 intrigue, +1 persuasion if still here at reveal"), { intrigue: 1 }),
  space("gatherSupport", text("集结力量", "Gather Support"), "landsraad", "E", false,
    text("2兵 · 可付2索拉里取1水", "2 troops, optionally pay 2 Solari for 1 water"), { troops: 2 }),
  space("highCouncil", text("最高委员会", "High Council"), "landsraad", "G", false,
    text("付5索拉里 · 永久加2说服力，再访得2香料、1阴谋、3兵", "5 Solari → council seat, revisit for 2 spice, 1 intrigue, 3 troops"), { solari: -5 }),
  space("imperialPrivilege", text("帝国特权", "Imperial Privilege"), "landsraad", "G", false,
    text("皇帝2 · 付3索拉里，召回1特工并摸1牌", "Emperor 2 · 3 Solari → recall an agent, draw 1"), { solari: -3, draw: 1, recall: 1 }, { threshold: "emperor" }),
  space("swordmaster", text("剑术大师", "Swordmaster"), "landsraad", "G", false,
    text("首位付8索拉里，后续付6，获得第三名特工", "First 8 Solari, then 6 → third agent"), { solari: -8 }),
  space("arrakeen", text("厄拉奇恩", "Arrakeen"), "city", "I", true,
    text("1兵、摸1牌", "1 troop, draw 1"), { troops: 1, draw: 1 }, { control: true }),
  space("spiceRefinery", text("香料精炼厂", "Spice Refinery"), "city", "HI", true,
    text("2索拉里 · 或付1香料取4索拉里", "2 Solari or pay 1 spice for 4"), { solari: 2 }, { control: true }),
  space("researchStation", text("研究站", "Research Station"), "city", "FH", true,
    text("付2水 · 2兵、摸2牌", "2 water → 2 troops, draw 2"), { water: -2, troops: 2, draw: 2 }),
  space("sietchTabr", text("泰布穴地", "Sietch Tabr"), "city", "F", true,
    text("弗雷曼2 · 1水，另取钩和1兵或拆墙", "Fremen 2 · 1 water, take hooks and 1 troop or breach wall"), { water: 1, troops: 1 }, { threshold: "fremen" }),
  space("imperialBasin", text("帝国盆地", "Imperial Basin"), "spiceTrade", "J", true,
    text("1香料与积存香料", "1 spice plus accumulated spice"), { spice: 1 }, { control: true }),
  space("haggaBasin", text("哈加盆地", "Hagga Basin"), "spiceTrade", "K", true,
    text("付1水 · 2香料或1沙虫，另取积存香料", "1 water → 2 spice or 1 worm, plus bonus spice"), { water: -1, spice: 2 }, { worms: 1 }),
  space("deepDesert", text("深沙漠", "Deep Desert"), "spiceTrade", "L", true,
    text("付3水 · 4香料或2沙虫，另取积存香料", "3 water → 4 spice or 2 worms, plus bonus spice"), { water: -3, spice: 4 }, { worms: 2 }),
  space("acceptContract", text("接受契约", "Accept Contract"), "spiceTrade", "M", false,
    text("摸1牌 · 取契约，未开启或用尽则取2索拉里", "Draw 1, contract or 2 Solari if unavailable"), { draw: 1, contract: 1 }),
  space("shipping", text("航运", "Shipping"), "spiceTrade", "M", false,
    text("公会2 · 付3香料，取5索拉里和1任意影响力", "Guild 2 · 3 spice → 5 Solari, 1 influence"), { spice: -3, solari: 5, influence: 1 }, { threshold: "guild" }),
];
const tueksSietch = space("tueksSietch", text("图克的穴地", "Tuek’s Sietch"), "spiceTrade", "", true,
  text("拿1香料或摸1牌，再收取此处的全部额外香料", "Gain 1 spice or draw 1 card, then collect all bonus spice here"),
  { spice: 1 });
const withSietch = [...locations, tueksSietch];
export const board: Record<string, Location> = Object.fromEntries(withSietch.map(place => [place.id, place]));

// The bonus pile is created during Esmar's draft and travels with every seat's view.
export function activeLocations(state: Pick<DuneView, "spiceBonus">) {
  return state.spiceBonus.tueksSietch !== undefined ? withSietch : locations;
}
export const posts = [...new Set(locations.flatMap(place => place.posts))].sort();
export function makerSpaces(state: Pick<DuneView, "spiceBonus">) {
  return Object.keys(state.spiceBonus);
}

export function canPay(player: Pick<Player, "solari" | "spice" | "water">, effect: Effect) {
  return (["water", "solari", "spice"] as const).every(key => player[key] + (effect[key] ?? 0) >= 0);
}

export function canSummon(state: Pick<DuneState,"conflict" | "shieldWall">, player?: Pick<Player,"leader">) {
  if (player?.leader === "193") return true;
  if (state.shieldWall && state.conflict.location) return false;
  return true;
}

export function swordmasterPrice(seats: { swordmaster: boolean }[], player?: { leader: string | null; technologies?: string[] }) {
  return (seats.some(other => other.swordmaster) ? 6 : 8) - (player?.leader === "192" ? 2 : 0) - Number(!!player?.technologies?.includes("168"));
}

export function spaceBenefits(state: Pick<DuneView,"conflict" | "shieldWall"> & { players: Pick<Player,"swordmaster">[] }, player: Pick<PublicPlayer,"leader" | "technologies" | "council" | "solari" | "spice" | "water" | "hooks">, place: Location) {
  const effects: Record<string, Effect> = place.id === tueksSietch.id
    ? { spice: place.effect, draw: { draw: 1 } }
    : { normal: place.effect };
  if (place.id === "swordmaster") effects.normal = { solari: -swordmasterPrice(state.players, player) };
  if (place.id === "highCouncil" && player.council) effects.normal = { solari: -5, spice: 2, troops: 3, intrigue: 1 };
  if (place.id === "spiceRefinery") effects.refine = { spice: -1, solari: 4 };
  if (place.id === "gatherSupport") effects.water = { troops: 2, solari: -2, water: 1 };
  if (place.id === "sietchTabr") effects.waterOnly = { water: 1 };
  if (place.id === "sietchTabr" && state.shieldWall) effects.breach = { water: 1 };
  if (place.worms && player.hooks && canSummon(state, player)) {
    effects.worms = { water: place.effect.water, sandworm: place.worms };
  }
  if (place.id !== "swordmaster" && player.technologies.includes("168")) {
    for (const [key,effect] of Object.entries(effects)) {
      if ((effect.spice ?? 0) < 0) effects[key] = { ...effect, spice: effect.spice! + 1 };
      if ((effect.solari ?? 0) < 0) effects[key] = { ...effect, solari: effect.solari! + 1 };
    }
  }
  return Object.entries(effects);
}

export function optionsAt(...args: Parameters<typeof spaceBenefits>) {
  return spaceBenefits(...args).filter(([, effect]) => canPay(args[1], effect));
}
