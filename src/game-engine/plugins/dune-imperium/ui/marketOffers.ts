import type { DuneView } from "../state";
import { cardById } from "../library";

export function marketOffers(view:DuneView) {
  return [...view.market,...view.reserve,...view.heldMarket ?? []].map((id,slot)=>{
    const held=slot>=view.market.length+view.reserve.length;
    const price=Math.max(0,(cardById(id).cost ?? 0)-Number(held));
    const buy=view.legal.find(c=>c.type==="buyCard" && c.slot===slot && c.card===id);
    return {id,slot,held,price,buy,reserve:!held && slot>=view.market.length};
  });
}
