// The controller owns timing, sound and cleanup. Capture the visual at launch so
// changing the table theme cannot repaint a moving object halfway through a bet.
type Flight = {
  x: number;
  y: number;
  amount: number;
  large: boolean;
  images: Record<string, string>;
};
export type WagerStrategy = (item: HTMLElement, flight: Flight) => Keyframe[];

function tumble(x: number, y: number, turns: number): Keyframe[] {
  const lift = Math.min(48, Math.hypot(x, y) * 0.2);
  return [
    { transform: "translate(0, 0) scale(.55) rotate(-18deg)", opacity: 0 },
    { opacity: 1, offset: 0.14 },
    { transform: `translate(${x / 2}px, ${y / 2 - lift}px) scale(1.07) rotate(${turns / 2}deg)`, offset: 0.5 },
    { opacity: 1, offset: 0.84 },
    { transform: `translate(${x}px, ${y}px) scale(.65) rotate(${turns}deg)`, opacity: 0 },
  ];
}

export const arc: WagerStrategy = (item, { x, y, images, large }) => {
  item.style.background = images["--unit-image"] + (large ? " 100% 0" : " 0 0") + " / 200% 200% no-repeat";
  return tumble(x, y, 24);
};

export const gear: WagerStrategy = (item, { x, y, images, large }) => {
  item.style.background = images[large ? "--large-image" : "--unit-image"] + " center / contain no-repeat";
  return tumble(x, y, x > 0 ? 310 : -310);
};

export const transfer: WagerStrategy = (item, { x, y, amount }) => {
  item.classList.add("holdem-transfer");
  item.textContent = amount.toLocaleString("en-US");
  item.style.setProperty("--direction", Math.atan2(y, x) + "rad");
  return [
    { transform: "scale(.8)", opacity: 0 },
    { opacity: 1, offset: .12 },
    { transform: `translate(${x * .8}px, ${y * .8}px)`, opacity: 1, offset: .78 },
    { transform: `translate(${x}px, ${y}px) scale(.85)`, opacity: 0 },
  ];
};
