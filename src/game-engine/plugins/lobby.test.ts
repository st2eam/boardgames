import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlayShell, type PluginPlayModule } from "@/game-engine/ui";
import { caboPlayModule } from "./cabo/playModule";
import { goPlayModule } from "./go/playModule";
import { loveLetterPlayModule } from "./love-letter/playModule";
import { sixNimmtPlayModule } from "./six-nimmt/playModule";
import { texasHoldemPlayModule } from "./texas-holdem/playModule";
import { trioPlayModule } from "./trio/playModule";
import { unoPlayModule } from "./uno/playModule";

function renderLobby(playModule: PluginPlayModule, edition?: string) {
  // Changing the identifier must not disable controls declared by the plugin.
  return renderToStaticMarkup(createElement(PlayShell, {
    playModule: { ...playModule, id: "another-game" },
    gameName: "Test",
    locale: "zh",
    edition,
    loadApiKey: async () => null,
  }));
}

describe("plugin lobby settings", () => {
  it.each([
    { game: loveLetterPlayModule, edition: "premium", maximum: 4 },
    { game: loveLetterPlayModule, edition: "unknown", maximum: 6 },
    { game: loveLetterPlayModule, edition: "expansion", maximum: 8 },
    { game: sixNimmtPlayModule, edition: "fan-even-odd", maximum: 10 },
    { game: sixNimmtPlayModule, edition: "buffalo", maximum: 6 },
    { game: unoPlayModule, edition: "no-mercy", maximum: 6 },
    { game: unoPlayModule, edition: "flip", maximum: 10 },
    { game: trioPlayModule, edition: "spicy", maximum: 6 },
    { game: goPlayModule, edition: "13x13", maximum: 2 },
  ])("renders $game.id edition $edition with its seat limit", ({ game, edition, maximum }) => {
    const markup = renderLobby(game, edition);
    expect(markup).toContain(`0/${maximum}`);
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  it("keeps mode-specific start conditions and localized messages", () => {
    const check = sixNimmtPlayModule.lobby!.startSeatError!;
    expect(check(1, "buffalo", "zh")).toBeUndefined();
    expect(check(1, "classic", "zh")).toBe("该模式需要 2–10 人");
    expect(check(7, "pro", "en")).toBe("This mode needs 2–6 players");
    expect(renderLobby(goPlayModule)).toContain("围棋需要恰好 2 人");
    expect(renderLobby(trioPlayModule)).toContain("至少需要 3 人");
  });

  it("uses the plugin's stakes and rematch policy only when configured", () => {
    const stakes = texasHoldemPlayModule.lobby!.stakes!;
    expect(stakes.initial).toEqual({ smallBlind: 1, bigBlind: 2, startingStack: 200 });
    expect(stakes.normalize({ ...stakes.initial, smallBlind: 10 })).toEqual({
      smallBlind: 10, bigBlind: 20, startingStack: 400,
    });
    const poker = renderLobby(texasHoldemPlayModule);
    expect(poker).toContain("盲注与起始分数");
    expect(poker).toContain("起始分数");
    expect(poker).not.toContain("筹码");
    expect(renderLobby(caboPlayModule)).not.toContain("盲注与起始分数");
    expect(renderLobby(caboPlayModule, "classic")).not.toContain("选择版本");
    expect(texasHoldemPlayModule.rematch?.keepSessionLog).toBe(true);
    expect(loveLetterPlayModule.rematch?.keepSessionLog).toBe(true);
    expect(caboPlayModule.rematch).toBeUndefined();
  });
});
