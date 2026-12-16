import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getPlayModule, playModules } from "./registry";

describe("play module registry", () => {
  it("binds each rule plugin once and constructs the right offline seat", () => {
    const ids = playModules.map(({ playModule }) => playModule.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { playModule } of playModules) {
      expect(playModule.plugin.id).toBe(playModule.id);
      expect(playModule.createMockSeat("seat").id).toBe("seat");
    }
  });

  it("resolves every play.json binding, including editions that share a plugin", () => {
    const games = join(process.cwd(), "content/games");
    const bindings = new Set<string>();
    for (const slug of readdirSync(games)) {
      const file = join(games, slug, "play.json");
      if (!existsSync(file)) continue;
      const { pluginId } = JSON.parse(readFileSync(file, "utf8"));
      expect(getPlayModule(pluginId).playModule.id, slug).toBe(pluginId);
      bindings.add(pluginId);
    }
    expect(bindings.size).toBeGreaterThan(0);
  });

  it("rejects unknown plugins", () => {
    expect(() => getPlayModule("no-such-plugin")).toThrow(/Unknown Game Engine/);
  });
});
