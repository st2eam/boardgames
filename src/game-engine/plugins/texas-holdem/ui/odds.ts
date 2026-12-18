import type { projectHoldemView } from "../projectView";

/** Break-even share of the pots available now, excluding future betting. */
export function potOdds(view: ReturnType<typeof projectHoldemView>): {
  call: number;
  contestable: number;
  required: number | null;
} {
  const { you } = view;
  const offer = view.legal.find((action) => action.type === "call");
  if (
    view.phase !== "playing" || !you || view.currentPlayerId !== you.id ||
    you.folded || you.allIn || !offer
  ) {
    return { call: 0, contestable: 0, required: null };
  }

  const call = Math.min(you.stack, offer.callAmount ?? you.toCall);
  // Include earlier streets and folded contributions. Any part above our
  // total commitment goes to a side pot or is returned to its owner.
  const cap = you.handBet + call;
  const contestable = view.seats.reduce(
    (sum, seat) => seat.id === you.id ? sum : sum + Math.min(cap, seat.handBet),
    cap,
  );
  return { call, contestable, required: call > 0 ? call / contestable : null };
}
