import { describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { allThemes, defaultTheme, displayName, getTheme, portraitIndex, themes } from "../ui/themes/registry";
import { preferences } from "../ui/themes/preferences";
import { gear, arc, transfer } from "../ui/themes/wager";

describe("Hold'em local themes", () => {
  it("has nine distinct seats and a complete offline manifest per theme", () => {
    expect(defaultTheme.id).toBe("token");
    expect(new Set(Array.from({ length: 9 }, (_, i) => portraitIndex(i))).size).toBe(9);
    for (const theme of allThemes) {
      expect(getTheme(theme.id)).toBe(theme);
      for (const lang of [0, 1]) expect(new Set(theme.names.map((name) => name[lang])).size).toBe(9);
      for (const file of Object.values(theme.art)) {
        expect(existsSync("public/images/game-engine/texas-holdem/" + file)).toBe(true);
      }
    }
    expect(themes.token.wager).toBe(transfer);
    expect(themes.forest.wager).toBe(arc);
    expect(themes.steam.wager).toBe(gear);
  });

  it("aliases original AI seats only, even when a human with the same name disconnects", () => {
    const names = allThemes.map((theme) => displayName(theme, true, "ai-1", "AI 1", 2));
    expect(names).toEqual(["余弦", "栗子", "铜豆"]);
    for (const theme of allThemes) {
      expect(displayName(theme, true, "guest-2", "栗子", 2)).toBe("栗子");
      expect(displayName(theme, false, "host", "ai-1", 2)).toBe("ai-1");
    }
  });

  it("uses TOKEN for a missing, corrupt or inaccessible preference", async () => {
    for (const value of [null, "", "ocean", "__proto__", 1]) expect(getTheme(value)).toBe(defaultTheme);
    const unavailable = async () => { throw new Error("read-only"); };
    const local = preferences({ read: unavailable, write: unavailable });
    expect(await local.restore()).toBe(defaultTheme);
    await expect(local.save("forest")).resolves.toBeUndefined();
  });

  it("ignores outdated reads and orders rapid switches even across a failed write", async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error("read-only")).mockResolvedValue(undefined);
    let restore!: (id: string) => void;
    const local = preferences({ read: () => new Promise((r) => { restore = r; }), write });
    const pending = local.restore();
    void local.save("forest");
    const latest = local.save("steam");
    restore("token");
    expect(await pending).toBeNull();
    await latest;
    expect(write.mock.calls).toEqual([["forest"], ["steam"]]);
  });
});
