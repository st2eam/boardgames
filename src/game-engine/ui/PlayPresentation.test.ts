import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { LobbySeat } from "@/game-engine/runtime";
import { PlayShell } from "./PlayShell";
import { LobbyView } from "./LobbyView";
import { PlayLogChatPanel } from "./PlayLogChatPanel";
import { battleLogLinesForAi } from "./formatPlayLog";
import { displaySeats, formatPresentedLog, PlayPresentationContext, seatNames } from "./PlayPresentation";
import type { PlayPresentation, PluginPlayModule } from "./plugin-types";

const seats: LobbySeat[] = [
  { id: "human", name: "Alex", kind: "human", ready: true },
  { id: "ai-7", name: "Alex", kind: "ai", ready: true },
  { id: "guest", name: "Kai", kind: "ai", ready: true },
];

function labels(alias: string): PlayPresentation {
  return {
    nameOf: (id, name) => id === "ai-7" ? alias : name,
    logNameOf: (id, name, index) => id === "ai-7" ? `#${index + 1} ${alias}` : name,
  };
}

describe("local play presentation", () => {
  it("preserves the original identities when an AI and human share a name", () => {
    const current = displaySeats(seats, labels("Nova").nameOf);
    expect(seatNames(current)).toEqual({ human: "Alex", "ai-7": "Nova", guest: "Kai" });
    expect(seatNames(seats)["ai-7"]).toBe("Alex");
    expect(displaySeats(seats)).toBe(seats);
  });

  it("captures each action's labels including split awards and isolates the model's history", () => {
    let seq = 0;
    const format = (names: Record<string, string>) => [{
      at: ++seq, id: `end-${seq}`,
      text: `${names.human} +35, ${names["ai-7"]} +34`,
    }];
    const first = formatPresentedLog(format, seats, labels("Nova"));
    const next = formatPresentedLog(format, seats, labels("Maple"));
    const log = [...first, ...next];
    expect(first[0]).toMatchObject({ id: "end-1", at: 1, displayText: "Alex +35, #2 Nova +34" });
    expect(next[0].displayText).toBe("Alex +35, #2 Maple +34");
    expect(battleLogLinesForAi([...log, { id: "think-ai-7", at: 4, text: "thinking" }]))
      .toEqual(["Alex +35, Alex +34", "Alex +35, Alex +34"]);

    const panel = renderToStaticMarkup(createElement(PlayLogChatPanel, {
      locale: "en", playLog: log,
      chat: [{ playerId: "ai-7", at: 1, text: "Hi Alex" }],
      nameOf: (id) => seatNames(displaySeats(seats, labels("Maple").nameOf))[id],
    }));
    expect(panel).toContain("Alex +35, #2 Nova +34");
    expect(panel).toContain("Alex +35, #2 Maple +34");
    expect(panel).not.toContain("Alex +35, Alex +34");
    expect(panel).toContain("Maple</span>: Hi Alex");
  });

  it("uses the exact seat order supplied by the incoming lobby revision", () => {
    const format = (names: Record<string, string>) => [
      { id: "call", at: 1, text: names["ai-7"] + " calls" },
    ];
    const reordered = [seats[1], seats[0], seats[2]];
    expect(formatPresentedLog(format, reordered, labels("Nova"))[0].displayText).toBe("#1 Nova calls");
    expect(formatPresentedLog(format, seats, { nameOf: labels("Maple").nameOf })[0].displayText)
      .toBe("Maple calls");
  });

  it("runs an existing game's formatter once and keeps its original entries", () => {
    const entries = [{ id: "action", at: 1, text: "Alex passes" }];
    const format = vi.fn(() => entries);
    expect(formatPresentedLog(format, seats, {})).toBe(entries);
    expect(format).toHaveBeenCalledOnce();
  });
});

const plainModule: PluginPlayModule = {
  id: "test",
  plugin: {
    id: "test", name: "Test", version: "1",
    metadata: { minPlayers: 2, maxPlayers: 4, pacing: "turn" },
    createGame: () => ({}), validateAction: () => true,
    applyAction: (state) => ({ state, events: [] }),
    projectView: () => ({}), checkVictory: () => null,
    serialize: JSON.stringify, deserialize: JSON.parse,
  },
  Table: () => null,
  formatEvents: () => [],
  createMockSeat: () => { throw new Error("not in a match"); },
  lobby: { banner: { title: { zh: "默认横幅", en: "Default banner" }, image: "default.webp" } },
};

function renderLobby(presentation?: PlayPresentation, guest = false) {
  const playModule: PluginPlayModule = presentation ? {
    ...plainModule,
    PresentationProvider: ({ children }) =>
      createElement(PlayPresentationContext.Provider, { value: presentation }, children),
  } : plainModule;
  return renderToStaticMarkup(createElement(PlayShell, {
    gameName: "Test", locale: "en", playModule, loadApiKey: async () => null,
    roomIdFromUrl: guest ? "room" : null,
  }));
}

describe("optional play module presentation", () => {
  it("keeps local seats and start controls available without an invite in a packaged lobby", () => {
    const markup = renderToStaticMarkup(createElement(LobbyView, {
      locale: "en", roomStatus: "offline", shareUrl: "",
      lobby: { seats, hostPlayerId: "human" },
      displayName: "Alex", onDisplayName: vi.fn(),
      onAddAi: () => undefined, onStart: vi.fn(), onReady: vi.fn(),
    }));
    expect(markup).toContain("Add AI");
    expect(markup).toContain("Start match");
    expect(markup).toContain('data-lobby-seat-id="ai-7"');
    expect(markup).not.toMatch(/Invite link|Connecting|DeepSeek|Set API key/);
  });

  it.each([false, true])("provides settings and custom artwork in the lobby (guest=%s)", (guest) => {
    const markup = renderLobby({
      settings: createElement("button", { type: "button" }, "Appearance"),
      banner: createElement("div", null, "Custom banner"),
    }, guest);
    expect(markup).toContain("Appearance");
    expect(markup).toContain("Custom banner");
    expect(markup).not.toContain("Default banner");
  });

  it("preserves existing artwork unless explicitly hidden", () => {
    expect(renderLobby()).toContain("Default banner");
    expect(renderLobby({})).toContain("Default banner");
    expect(renderLobby({ banner: null })).not.toContain("Default banner");
  });
});
