import { describe, expect, it } from "vitest";
import { duneAudioCueForChoice } from "../audio";
import { text } from "../catalog";
import { createDuneState } from "../setup";
import type { Choice } from "../state";
import { act } from "./act";

function choice(type: string, label = "", effect?: Choice["effect"]): Choice {
  return { type, label: text(label, label), ...(effect ? { effect } : {}) };
}

describe("Dune semantic audio cues", () => {
  it.each([
    ["sendAgent", "agent"],
    ["reveal", "reveal"],
    ["buyCard", "card"],
    ["playIntrigue", "card"],
    ["commander", "recruit"],
    ["reenlist", "recruit"],
    ["spy", "spy"],
    ["recall", "spy"],
    ["deploy", "combat"],
    ["retreat", "combat"],
    ["technology", "resource"],
    ["pass", "notification"],
  ])("maps %s to %s", (type, expected) => {
    expect(duneAudioCueForChoice(choice(type))).toBe(expected);
  });

  it("prioritizes a sandworm effect over the generic ability cue", () => {
    expect(duneAudioCueForChoice(choice("ability", "召唤沙虫", { sandworm: 1 }))).toBe("sandworm");
    expect(duneAudioCueForChoice(choice("playIntrigue", "Summon sandworms"))).toBe("sandworm");
  });

  it("recognizes troop recruitment effects", () => {
    expect(duneAudioCueForChoice(choice("ability", "Recruit two troops", { troops: 2 }))).toBe("recruit");
  });

  it("attaches the cue to the public event emitted for a reveal", () => {
    const state = createDuneState({ seed: "audio", playerIds: ["a", "b", "c"], playerNames: {} });
    state.phase = "actions";
    state.currentPlayerId = "a";
    state.players[0].leader = "198";
    state.players[0].hand = ["convincingArgument"];
    const events = act(state, { type: "reveal" }, true);
    expect(events[0].payload).toMatchObject({ audioCue: "reveal" });
  });

  it("attaches the agent cue to a dispatch event", () => {
    const state = createDuneState({ seed: "audio-agent", playerIds: ["a", "b", "c"], playerNames: {} });
    state.phase = "actions";
    state.currentPlayerId = "a";
    state.players[0].hand = ["dagger"];
    const events = act(state, { card: "dagger", location: "gatherSupport" }, true);
    expect(events[0].payload).toMatchObject({ audioCue: "agent" });
  });
});
