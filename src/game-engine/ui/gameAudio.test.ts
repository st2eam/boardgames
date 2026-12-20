import { describe, expect, it } from "vitest";
import { eventAudioCues, eventSoundCue, gameAudioEventKey } from "./gameAudio";
import { audioPackFor } from "./gameAudioManifest";
import { existsSync } from "node:fs";
import { join } from "node:path";

describe("game audio event feedback", () => {
  it("maps common feedback events to distinct cue families", () => {
    expect(eventSoundCue({ type: "WinnerDeclared", payload: {} })).toBe("victory");
    expect(eventSoundCue({ type: "CardRevealed", payload: { card: 1 } })).toBe("card");
    expect(eventSoundCue({ type: "NeedChooseRow", payload: {} })).toBe("warning");
    expect(eventSoundCue({ type: "ResourceGained", payload: {} })).toBe("success");
    expect(eventSoundCue({ type: "TurnStarted", payload: {} })).toBe("notification");
    expect(eventSoundCue({ type: "ActionAccepted", payload: {} })).toBe("action");
  });

  it("honors semantic cues attached to plugin events", () => {
    expect(eventSoundCue({ type: "dune/public", payload: { audioCue: "agent" } })).toBe("agent");
    expect(eventSoundCue({ type: "dune/public", payload: { audioCue: "sandworm" } })).toBe("sandworm");
  });

  it("keeps transport duplicates stable while preserving event order", () => {
    const event = { type: "CardRevealed", payload: { card: "Dune" }, actionSeq: 4 };
    expect(gameAudioEventKey(event, 0, "room-a")).toBe(gameAudioEventKey({ ...event }, 0, "room-a"));
    expect(gameAudioEventKey(event, 0, "room-a")).not.toBe(gameAudioEventKey(event, 1, "room-a"));
    expect(gameAudioEventKey(event, 0, "room-a")).not.toBe(gameAudioEventKey(event, 0, "room-b"));
  });

  it("queues every distinct event and filters only repeated snapshots", () => {
    const seen = new Set<string>();
    const events = [
      { type: "dune/public", payload: { audioCue: "agent" }, actionSeq: 4 },
      { type: "dune/public", payload: { audioCue: "agent" }, actionSeq: 4 },
    ];
    expect(eventAudioCues(events, "room-a", seen)).toEqual(["agent", "agent"]);
    expect(eventAudioCues(events, "room-a", seen)).toEqual([]);
  });

  it("uses the extracted Dune pack only for Dune", () => {
    expect(audioPackFor("dune-imperium").click).toContain("dune-imperium");
    expect(audioPackFor("uno").click).toContain("default");
  });

  it("ships dedicated Dune assets for semantic actions", () => {
    const cues = ["agent", "reveal", "recruit", "sandworm", "spy", "combat", "resource"] as const;
    const pack = audioPackFor("dune-imperium");
    for (const cue of cues) {
      expect(pack[cue]).toBe(`game-engine/dune-imperium/${cue}.ogg`);
      expect(existsSync(join(process.cwd(), "public", "audio", pack[cue]))).toBe(true);
    }
  });
});
