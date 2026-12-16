import { describe, expect, it, vi } from "vitest";
import { createComputerSeat, enabledExpansions } from "./lobby-options";

describe("expansion selection", () => {
  const label = { zh: "扩展", en: "Expansion" };
  const options = [
    { id: "third", label, requires: "second" },
    { id: "second", label, requires: "first" },
    { id: "first", label },
    { id: "independent", label },
  ];

  it("starts empty and keeps only supported choices in plugin order", () => {
    expect(enabledExpansions(options, undefined)).toEqual([]);
    expect(enabledExpansions(options, ["unknown", "independent", "first", "first"]))
      .toEqual(["first", "independent"]);
  });

  it("clears dependent choices recursively and rejects cycles", () => {
    expect(enabledExpansions(options, ["first", "second", "third"])).toEqual(["third", "second", "first"]);
    expect(enabledExpansions(options, ["second", "third", "independent"])).toEqual(["independent"]);
    expect(enabledExpansions([
      { id: "first", label, requires: "second" },
      { id: "second", label, requires: "first" },
    ], ["first", "second"])).toEqual([]);
  });
});

describe("computer seat policy", () => {
  const createSeat = (id: string) => ({
    id,
    think: async () => ({ action: { type: "pass", playerId: id, payload: {} } }),
  });

  it("never loads credentials or constructs a model for local decisions", async () => {
    const loadKey = vi.fn(async () => "configured");
    const createModel = vi.fn(createSeat);
    const result = await createComputerSeat("a", "local", createSeat, loadKey, createModel);
    expect(result.isLlm).toBe(false);
    expect(loadKey).not.toHaveBeenCalled();
    expect(createModel).not.toHaveBeenCalled();
  });

  it("uses the requested external seat independently and preserves automatic selection in other games", async () => {
    const createModel = vi.fn(createSeat);
    const loadKey = async () => "configured";
    const external = await createComputerSeat("a", "external", createSeat, loadKey, createModel);
    const automatic = await createComputerSeat("b", undefined, createSeat, loadKey, createModel);
    expect(external.isLlm).toBe(true);
    expect(automatic.isLlm).toBe(true);
    expect(createModel).toHaveBeenCalledTimes(2);
    expect(external.seat.id).toBe("a");
    expect(automatic.seat.id).toBe("b");
    const unavailable = await createComputerSeat("c", undefined, createSeat, async () => null, createModel);
    expect(unavailable.isLlm).toBe(false);
    expect(createModel).toHaveBeenCalledTimes(2);
  });
});
