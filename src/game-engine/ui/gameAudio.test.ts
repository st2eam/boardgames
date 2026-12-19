import { describe, expect, it } from "vitest";
import { eventSoundCue, gameAudioEventKey } from "./gameAudio";
import { audioPackFor } from "./gameAudioManifest";

describe("game audio event feedback", () => {
  it("maps common feedback events to distinct cue families", () => {
    expect(eventSoundCue({ type: "WinnerDeclared", payload: {} })).toBe("victory");
    expect(eventSoundCue({ type: "CardRevealed", payload: { card: 1 } })).toBe("card");
    expect(eventSoundCue({ type: "NeedChooseRow", payload: {} })).toBe("warning");
    expect(eventSoundCue({ type: "ResourceGained", payload: {} })).toBe("success");
    expect(eventSoundCue({ type: "TurnStarted", payload: {} })).toBe("notification");
    expect(eventSoundCue({ type: "ActionAccepted", payload: {} })).toBe("action");
  });

  it("keeps transport duplicates stable while preserving event order", () => {
    const event = { type: "CardRevealed", payload: { card: "Dune" }, actionSeq: 4 };
    expect(gameAudioEventKey(event, 0, "room-a")).toBe(gameAudioEventKey({ ...event }, 0, "room-a"));
    expect(gameAudioEventKey(event, 0, "room-a")).not.toBe(gameAudioEventKey(event, 1, "room-a"));
    expect(gameAudioEventKey(event, 0, "room-a")).not.toBe(gameAudioEventKey(event, 0, "room-b"));
  });

  it("uses the extracted Dune pack only for Dune", () => {
    expect(audioPackFor("dune-imperium").click).toContain("dune-imperium");
    expect(audioPackFor("uno").click).toContain("default");
  });
});
