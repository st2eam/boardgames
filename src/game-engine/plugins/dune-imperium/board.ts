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
    text("支付4香料。征召4名士兵，获得1张阴谋。", "Pay 4 spice. Recruit 4 troops. Gain 1 intrigue."), { spice: -4, troops: 4, intrigue: 1, emperor: 1 }),
  space("dutifulService", text("恪尽职守", "Dutiful Service"), "emperor", "A", false,
    text("接受1份契约。若没有可选契约，改为获得2索拉里。", "Accept 1 contract. If none are available, gain 2 Solari instead."), { contract: 1, emperor: 1 }),
  space("heighliner", text("公会运输舰", "Heighliner"), "guild", "B", true,
    text("支付5香料，征召5名士兵。", "Pay 5 spice to recruit 5 troops."), { spice: -5, troops: 5, guild: 1 }),
  space("deliverSupplies", text("运送资源", "Deliver Supplies"), "guild", "B", false,
    text("获得1水。", "Gain 1 water."), { water: 1, guild: 1 }),
  space("espionage", text("谍报", "Espionage"), "sisterhood", "C", false,
    text("支付1香料。摸1张牌，放置1名间谍。", "Pay 1 spice. Draw 1 card. Place 1 spy."), { spice: -1, draw: 1, spy: 1, sisterhood: 1 }),
  space("secrets", text("秘密", "Secrets"), "sisterhood", "C", false,
    text("获得1张阴谋。从每名持有至少4张阴谋的对手处随机偷取1张。对手有基因锁保险库时，需至少5张。", "Gain 1 intrigue. Steal 1 random intrigue from each opponent with at least 4. For opponents with a Gene-Locked Vault, the minimum is 5 intrigues."), { intrigue: 1, sisterhood: 1 }),
  space("desertTactics", text("沙漠战术", "Desert Tactics"), "fremen", "D", true,
    text("支付1水。征召1名士兵，可销毁1张牌。", "Pay 1 water. Recruit 1 troop. You may trash 1 card."), { water: -1, troops: 1, trash: 1, fremen: 1 }),
  space("fremkit", text("弗雷曼装备", "Fremkit"), "fremen", "D", true,
    text("摸1张牌。", "Draw 1 card."), { draw: 1, fremen: 1 }),
  space("assemblyHall", text("议事堂", "Assembly Hall"), "landsraad", "E", false,
    text("获得1张阴谋。揭示时，若你的特工仍在此处，获得1说服力。", "Gain 1 intrigue. At reveal, if your agent is still here, gain 1 persuasion."), { intrigue: 1 }),
  space("gatherSupport", text("集结力量", "Gather Support"), "landsraad", "E", false,
    text("征召2名士兵。你还可以支付2索拉里，获得1水。", "Recruit 2 troops. You may also pay 2 Solari for 1 water."), { troops: 2 }),
  space("highCouncil", text("最高委员会", "High Council"), "landsraad", "G", false,
    text("每次支付5索拉里。首次获得议席，此后每次揭示获得2说服力。再次到访时，获得2香料和1张阴谋，并征召3名士兵。", "Pay 5 Solari per visit. Your first visit gives you a seat worth 2 persuasion each reveal. On later visits, gain 2 spice and 1 intrigue. Also recruit 3 troops on those visits."), { solari: -5 }),
  space("imperialPrivilege", text("帝国特权", "Imperial Privilege"), "landsraad", "G", false,
    text("需要至少2点皇帝影响力。支付3索拉里。摸1张牌，召回另一名特工。你还可以弃1张阴谋，再获得1张阴谋。", "You need at least 2 Emperor influence. Pay 3 Solari. Draw 1 card. Recall another agent. You may also discard 1 intrigue for a new one."), { solari: -3, draw: 1, recall: 1 }, { threshold: "emperor" }),
  space("swordmaster", text("剑术大师", "Swordmaster"), "landsraad", "G", false,
    text("获得第3名特工。首位获得剑术大师的玩家需支付8索拉里，其他玩家需支付6索拉里。以上费用未计折扣。", "Gain a third agent. The first player to do this pays 8 Solari before discounts. The base cost for others is 6 Solari."), { solari: -8 }),
  space("arrakeen", text("厄拉奇恩", "Arrakeen"), "city", "I", true,
    text("征召1名士兵。摸1张牌。", "Recruit 1 troop. Draw 1 card."), { troops: 1, draw: 1 }, { control: true }),
  space("spiceRefinery", text("香料精炼厂", "Spice Refinery"), "city", "HI", true,
    text("获得2索拉里，或支付1香料获得4索拉里。", "Gain 2 Solari or pay 1 spice for 4 Solari."), { solari: 2 }, { control: true }),
  space("researchStation", text("研究站", "Research Station"), "city", "FH", true,
    text("支付2水。征召2名士兵，摸2张牌。", "Pay 2 water. Recruit 2 troops. Draw 2 cards."), { water: -2, troops: 2, draw: 2 }),
  space("sietchTabr", text("泰布穴地", "Sietch Tabr"), "city", "F", true,
    text("需要至少2点弗雷曼影响力。获得1水。你还可以选择获得制造者钩并征召1名士兵，或摧毁盾墙。", "You need at least 2 Fremen influence. Gain 1 water. You may also take Maker hooks and recruit 1 troop, or breach the Shield Wall."), { water: 1, troops: 1 }, { threshold: "fremen" }),
  space("imperialBasin", text("帝国盆地", "Imperial Basin"), "spiceTrade", "J", true,
    text("获得1香料和此处的全部额外香料。", "Gain 1 spice plus all bonus spice here."), { spice: 1 }, { control: true }),
  space("haggaBasin", text("哈加盆地", "Hagga Basin"), "spiceTrade", "K", true,
    text("支付1水。获得2香料，或召唤1条沙虫。两种选择都能获得此处的全部额外香料。", "Pay 1 water. Gain 2 spice or summon 1 sandworm. In either case, take all bonus spice here."), { water: -1, spice: 2 }, { worms: 1 }),
  space("deepDesert", text("深沙漠", "Deep Desert"), "spiceTrade", "L", true,
    text("支付3水。获得4香料，或召唤2条沙虫。两种选择都能获得此处的全部额外香料。", "Pay 3 water. Gain 4 spice or summon 2 sandworms. In either case, take all bonus spice here."), { water: -3, spice: 4 }, { worms: 2 }),
  space("acceptContract", text("接受契约", "Accept Contract"), "spiceTrade", "M", false,
    text("摸1张牌。接受1份契约。若没有可选契约，改为获得2索拉里。", "Draw 1 card. Accept 1 contract. If no contract is available, gain 2 Solari instead of the contract."), { draw: 1, contract: 1 }),
  space("shipping", text("航运", "Shipping"), "spiceTrade", "M", false,
    text("需要至少2点宇航公会影响力。支付3香料。获得5索拉里，任选一个阵营提升1点影响力。", "You need at least 2 Guild influence. Pay 3 spice. Gain 5 Solari. Gain 1 influence with a faction of your choice."), { spice: -3, solari: 5, influence: 1 }, { threshold: "guild" }),
];
const tueksSietch = space("tueksSietch", text("图克的穴地", "Tuek’s Sietch"), "spiceTrade", "", true,
  text("获得1香料或摸1张牌。再获得此处的全部额外香料。", "Gain 1 spice or draw 1 card. Then take all bonus spice here."),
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
