import { cardById, imageForCard } from "../library";

// Focus points in the 330 × 231 leader cards. The title, player aids and
// discard markings lie outside the illustration and must stay out of the HUD.
const faces: Record<string, [number, number, number?]> = {
  180: [225, 96], 185: [209, 93], 186: [210, 89, 98], 187: [195, 85, 104],
  188: [196, 91], 189: [205, 98], 190: [210, 90, 106], 191: [190, 90],
  192: [194, 99], 193: [217, 96], 194: [190, 94], 195: [100, 92, 92],
  196: [196, 93], 197: [208, 90, 106], 198: [215, 98], 199: [193, 96],
  200: [103, 98], 201: [204, 96], 202: [125, 99],
};

export function Portrait({ id, className }: { id: string; className?: string }) {
  const [x, y, h = 112] = faces[id] ?? [165, 98];
  const w = Math.min(1.55 * h, (x - 28) * 2, (302 - x) * 2);
  return (
    <span aria-hidden="true" className={`dune-portrait ${className ?? ""}`}>
      <svg width="100%" height="100%" viewBox={`${x-w/2} ${y-h/2} ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
        <image href={imageForCard(cardById(id))} width="330" height="231"/>
      </svg>
    </span>
  );
}
