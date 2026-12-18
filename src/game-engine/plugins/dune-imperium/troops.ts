import { text } from "./catalog";
import { leaveConflict } from "./effects";
import type { Choice, DuneState, Player } from "./state";

type Losses = NonNullable<Choice["losses"]>;
export const troopZones = {
  garrison: text("驻军士兵", "garrison troops"),
  deployed: text("参战士兵", "troops in combat"),
  commanders: text("驻军指挥官", "garrison commanders"),
  deployedCommanders: text("参战指挥官", "commanders in combat"),
};

// Exact payments only. A commander is a troop, a worm or agent is not.
export function troopPayments(player: Player, cost: number, conflictOnly: boolean) {
  const options: Losses[] = [];
  const zones = Object.keys(troopZones) as (keyof Losses)[];
  function visit(index: number, remaining: number, losses: Losses) {
    if (!remaining) {
      options.push(losses);
      return;
    }
    const zone = zones[index];
    if (!zone) return;
    visit(index + 1, remaining, losses);
    if (conflictOnly && (zone === "garrison" || zone === "commanders")) return;
    for (let count = 1; count <= Math.min(player[zone], remaining); count++) {
      visit(index + 1, remaining - count, { ...losses, [zone]: count });
    }
  }
  visit(0, cost, {});
  return options;
}

export function loseTroops(state: DuneState, player: Player, losses: Losses) {
  const { garrison = 0, deployed = 0, commanders = 0, deployedCommanders = 0 } = losses;
  player.garrison -= garrison;
  leaveConflict(state, player, deployed, deployedCommanders);
  player.commanders -= commanders;
  player.reserveCommanders += commanders + deployedCommanders;
  // Spend non-deployable troops first and preserve new recruits where possible.
  player.protectedTroops = Math.max(0, player.protectedTroops - garrison);
  player.recruited = Math.min(player.recruited, player.garrison - player.protectedTroops);
  player.newCommanders = Math.min(player.newCommanders, player.commanders);
}
