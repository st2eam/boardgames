import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cardBackUrl as caboBack, cardFaceUrl as caboFace } from "./cabo/ui/cardArt";
import { buildExpansionDeck, buildFullDeck } from "./love-letter/cards";
import { cardBackUrl, cardFaceUrl } from "./love-letter/ui/cardArt";
import { trioBackUrl, trioFaceUrl } from "./trio/ui/cardArt";
import { unoBackUrl } from "./uno/ui/cardArt";

describe("game artwork", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("resolves the shipped card faces and backs from the site base path", () => {
    vi.stubGlobal("window", { location: { pathname: "/boardgames/zh/" } });
    const images = new Set([
      ...buildExpansionDeck().map(({ rank, role }) => cardFaceUrl(rank, role)),
      cardBackUrl(),
      ...Array.from({ length: 14 }, (_, value) => caboFace(value)),
      caboBack(),
      ...Array.from({ length: 12 }, (_, index) => trioFaceUrl(index + 1)),
      trioBackUrl(),
      unoBackUrl(),
      unoBackUrl("no-mercy"),
    ]);
    for (const url of images) {
      expect(url).toMatch(/^\/boardgames\/images\/game-engine\//);
      expect(existsSync(join("public", url.slice("/boardgames/".length))), url).toBe(true);
    }
  });

  it("uses the same full-game artwork by rank and by role in standalone previews", () => {
    for (const { rank, role } of buildFullDeck()) {
      expect(cardFaceUrl(rank)).toBe(cardFaceUrl(rank, role));
    }
    expect(cardFaceUrl(9)).toBe("/images/game-engine/love-letter/9-princess.png");
  });
});
