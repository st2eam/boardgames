import { describe, expect, it } from "vitest";
import { createDuneState } from "../setup";
import { projectDuneView } from "../projectView";

describe("Agent placement previews", () => {
  it("prices the selected card, destination and passive bonuses without exposing draws", () => {
    const state = createDuneState({ seed: "estimates", playerIds: ["a","b","c"], playerNames: {} });
    state.phase = "actions";
    state.currentPlayerId = "a";
    const [self, other] = state.players;
    Object.assign(self, { hand:["duneTheDesertPlanet","dagger","convincingArgument","reconnaissance"],
      leader:"196", agents:2, solari:5, deck:["convincingArgument"] });
    const before = structuredClone(state);
    const view = projectDuneView(state, "a");
    const estimate = (location:string) => view.dispatchPersuasion?.[view.legal.findIndex(c => c.location === location)];
    expect(view.persuasionOnReveal).toBe(4);
    expect(estimate("haggaBasin")).toBe(3);
    expect(estimate("assemblyHall")).toBe(5);
    expect(estimate("highCouncil")).toBe(6);
    expect(estimate("arrakeen")).toBe(3);
    expect(state).toEqual(before);
    self.deck = ["dagger"];
    other.hand = ["diplomacy"];
    expect(projectDuneView(state,"a").dispatchPersuasion).toEqual(view.dispatchPersuasion);
    expect(projectDuneView(state,"b").dispatchPersuasion).toBeUndefined();
    expect(projectDuneView(state,null).dispatchPersuasion).toBeUndefined();
  });
});
