import { describe, expect, it } from "vitest";
import {
  shelfEaseDrawer,
  shelfEaseInOut,
  shelfEaseOut,
  shelfIndicator,
  shelfMouse,
  shelfPanel,
  shelfPress,
  shelfSwap,
} from "@/shared/ui/shelf-motion";

describe("Game Engine motion tokens", () => {
  it("keeps the BeUI easing curves stable", () => {
    expect(shelfEaseOut).toEqual([0.16, 1, 0.3, 1]);
    expect(shelfEaseInOut).toEqual([0.77, 0, 0.175, 1]);
    expect(shelfEaseDrawer).toEqual([0.32, 0.72, 0, 1]);
  });

  it("keeps shared spring physics stable", () => {
    expect(shelfPress).toMatchObject({ stiffness: 500, damping: 30, mass: 0.6 });
    expect(shelfSwap).toMatchObject({ stiffness: 460, damping: 30, mass: 0.55 });
    expect(shelfPanel).toMatchObject({ stiffness: 420, damping: 40, mass: 0.5 });
    expect(shelfIndicator).toMatchObject({ stiffness: 360, damping: 32, mass: 0.6 });
    expect(shelfMouse).toMatchObject({ stiffness: 200, damping: 15, mass: 0.3 });
  });
});
