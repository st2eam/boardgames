import { afterEach, describe, expect, it, vi } from "vitest";
import { text } from "@/game-engine/plugins/dune-imperium/catalog";
import { createDuneState } from "@/game-engine/plugins/dune-imperium/setup";
import { describeCard, cardById } from "@/game-engine/plugins/dune-imperium/library";
import { DeepSeekAdapter } from "@/lib/ai/DeepSeekAdapter";
import { createDeepSeekDuneSeat } from "./DeepSeekDuneSeat";

// Deliberately include host-only fields. The request must use an allowlist
// even if a future view projection accidentally gains a private property.
function sampleView() {
  const state = createDuneState({
    seed: "unpublished-seed", playerIds: ["ours", "rival", "third"], playerNames: {},
  });
  state.players[1].hand = ["private-rival-hand"];
  state.players[1].intrigues = ["private-rival-intrigue"];
  state.players[1].deck = ["private-rival-deck"];
  return {
    ...state, currentPlayerId: "ours", step: 49, phase: "actions",
    hand: ["signetRing", "dagger"], intrigues: ["147"], chat: ["private-table-chat"],
    prompt: text("进行行动", "Act now"),
    legal: [
      { type: "agent", label: text("前往厄拉奇恩", "Visit Arrakeen"), card: "signetRing", location: "arrakeen" },
      { type: "reveal", label: text("揭示手牌", "Reveal hand") },
    ],
  };
}

function mockResponses(...answers: string[]) {
  return vi.spyOn(DeepSeekAdapter.prototype, "streamChat").mockImplementation(async (_, onChunk) => {
    const answer = answers.shift() ?? "";
    onChunk({ content: answer.slice(0, 3) });
    onChunk({ content: answer.slice(3) });
    return { finishReason: "end_turn" };
  });
}

describe("Dune model seat", () => {
  afterEach(() => vi.restoreAllMocks());

  it("selects only a local legal choice and shares a bounded public log plus the seat's private cards", async () => {
    const requests = mockResponses('{"index":1}');
    const seat = createDeepSeekDuneSeat("ours", "test-placeholder");
    const progress = vi.fn();
    const battleLog = ["old-log", ...Array(15).fill("earlier public action"), "latest public action"];
    const decision = await seat.think(sampleView(), { battleLog, onProgress: progress });

    expect(decision).toEqual({ action: { type: "reveal", playerId: "ours", payload: { index: 1, step: 49 } } });
    expect(requests).toHaveBeenCalledOnce();
    const request = requests.mock.calls[0][0];
    expect(request.model).toBe("deepseek-v4-flash");
    expect(request.thinking).toEqual({ type: "disabled" });
    expect(request.tools).toBeUndefined();
    const prompt = JSON.stringify(request);
    expect(prompt).toContain("latest public action");
    expect(prompt).toContain("前往厄拉奇恩");
    expect(prompt).toContain(describeCard(cardById("147"), "zh"));
    expect(prompt).toContain("印戒");
    expect(prompt).not.toMatch(/private-|old-log|unpublished-seed|test-placeholder|imperiumDeck|intrigueDeck|technologyStacks/);
    expect(progress).toHaveBeenCalledExactlyOnceWith({ note: "deepseek-v4-flash · 1/2" });
  });

  it.each(["not JSON", "null", "1", '{"index":-1}', '{"index":2}', '{"index":0.5}', '{"index":"1"}',
    '{"index":0,"action":"untrusted"}'])("corrects an invalid response once (%s)", async answer => {
    const requests = mockResponses(answer, '{"index":0}');
    const seat = createDeepSeekDuneSeat("ours", "", "en");
    const result = await seat.think(sampleView());
    expect(result.action).toEqual({ type: "agent", playerId: "ours", payload: { index: 0, step: 49 } });
    expect(requests).toHaveBeenCalledTimes(2);
    const correction = requests.mock.calls[1][0].messages[0].content;
    expect(correction).toContain("Visit Arrakeen");
    expect(correction).toContain("Invalid choice");
    expect(correction).not.toContain("untrusted");
  });

  it("leaves local fallback to the host if both answers fail", async () => {
    const requests = mockResponses("invalid", '{"index":999}', '{"index":0}');
    const seat = createDeepSeekDuneSeat("ours", "");
    await expect(seat.think(sampleView())).rejects.toThrow("no valid index");
    expect(requests).toHaveBeenCalledTimes(2);
  });

  it("makes no model request for forced, unavailable or out-of-turn decisions", async () => {
    const requests = mockResponses();
    const seat = createDeepSeekDuneSeat("ours", "");
    const view = sampleView();
    await expect(seat.think({ ...view, currentPlayerId: "rival" })).rejects.toThrow("no legal choice");
    await expect(seat.think({ ...view, legal: [] })).rejects.toThrow("no legal choice");
    const decision = await seat.think({ ...view, legal: view.legal.slice(0, 1) });
    expect(decision.action.payload).toEqual({ index: 0, step: 49 });
    expect(requests).not.toHaveBeenCalled();
  });
});
