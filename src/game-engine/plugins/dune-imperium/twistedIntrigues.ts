import { text, type Card, type Text } from "./catalog";

function twisted(id: string, name: Text, rule: Text, timing: "plot" | "combat" | "both" = "plot"): Card {
  const phase = timing === "both" ? text("谋略或战斗", "Plot or Combat")
    : timing === "combat" ? text("战斗", "Combat") : text("谋略", "Plot");
  return {
    id, name, requires: ["bloodlines"],
    rules: text("扭曲阴谋 · " + phase.zh + "\n" + rule.zh, "Twisted Intrigue · " + phase.en + "\n" + rule.en),
  };
}

// One copy each. This supply is separate from the public Intrigue deck.
export const twistedIntrigues = [
  twisted("twistedAmbitious", text("野心", "Ambitious"),
    text("损失3名士兵，选择一个有对手领先于你的阵营，提升1点影响力。",
      "Lose 3 troops to advance one step in a faction where you trail a rival.")),
  twisted("twistedCalculating", text("算计", "Calculating"),
    text("你的参战单位每有一种，获得1索拉里。",
      "Gain 1 Solari per distinct unit type you have in the conflict.")),
  twisted("twistedControlled", text("自制", "Controlled"),
    text("谋略时查看自己的牌库顶牌，放回、弃掉或支付1索拉里摸取。战斗时改为获得1剑。",
      "As a plot, inspect your top card. Leave it, discard it or pay 1 Solari to draw it. In combat gain 1 sword instead."), "both"),
  twisted("twistedDevious", text("诡计", "Devious"),
    text("销毁1张手牌，或从军营部署至多2名士兵到冲突区。",
      "Trash a hand card or send up to 2 garrison troops into battle.")),
  twisted("twistedDiscerning", text("洞察", "Discerning"),
    text("弃掉1张手牌，摸1张牌。若持有同盟，也可直接摸1张牌。",
      "Discard a hand card to draw a card. With an alliance you may draw without discarding.")),
  twisted("twistedInsidious", text("挑拨", "Insidious"),
    text("将另1张阴谋交给1名对手，获得1香料。若交出的是普通阴谋，再获得1香料。",
      "Give another intrigue to an opponent for 1 spice. If it is a regular intrigue, gain 1 more spice.")),
  twisted("twistedResourceful", text("应变", "Resourceful"),
    text("本回合打出的牌额外拥有兰兹拉德、城市和香料贸易图标。",
      "This turn your agent card also grants Landsraad, city and spice trade access.")),
  twisted("twistedSadistic", text("残虐", "Sadistic"),
    text("损失1名士兵，摸1张牌。", "Lose 1 troop to draw a card.")),
  twisted("twistedShrewd", text("精算", "Shrewd"),
    text("损失冲突区的1名士兵，获得1香料。", "Lose 1 fighting troop for 1 spice."), "combat"),
  twisted("twistedSinister", text("阴险", "Sinister"),
    text("损失2名士兵，获得1张阴谋和1索拉里。",
      "Lose 2 troops for 1 intrigue and 1 Solari."), "combat"),
  twisted("twistedUnnatural", text("异变", "Unnatural"),
    text("销毁另1张阴谋，获得1张阴谋。若销毁的是普通阴谋，再征召1名士兵。",
      "Trash another intrigue to draw a replacement. If you trashed a regular intrigue, recruit 1 troop too.")),
  twisted("twistedWithdrawn", text("隐忍", "Withdrawn"),
    text("只能在你的回合开始时打出本牌。跳过本回合。", "Play only at the start of your turn. Skip this turn.")),
];

const identifiers = new Set(twistedIntrigues.map(card => card.id));
export function isTwistedIntrigue(id: string) {
  return identifiers.has(id);
}
