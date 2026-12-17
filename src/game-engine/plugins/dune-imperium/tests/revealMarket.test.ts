import { describe, expect, it } from "vitest";
import { current } from "../effects";
import { applyDuneAction } from "../rules";
import { projectDuneView } from "../projectView";
import { createDuneState } from "../setup";
import { act } from "./act";

function table(...hand: string[]) {
  const state = createDuneState({ seed: "receipt", playerIds: ["a", "b", "c"], playerNames: {},
    enabledExpansions: ["bloodlines"] });
  state.phase = "actions";
  state.currentPlayerId = "a";
  for (const player of state.players) player.leader = "196";
  state.market = ["11", "11"];
  Object.assign(current(state), { hand, persuasion: 6 });
  act(state, { type: "reveal" });
  return state;
}

describe("Reveal market", () => {
  it("keeps acquisitions ordered, private and limited to this reveal, including duplicates", () => {
    const state = table("dagger");
    const receipt = () => projectDuneView(state, "a").acquiredThisReveal;
    expect(receipt()).toEqual([]);
    act(state, { type: "buyCard", slot: 0 });
    act(state, { type: "buyCard", card: "537" });
    act(state, { type: "buyCard", slot: 1 });
    expect(receipt()).toEqual(["11", "537", "11"]);
    expect(current(state).persuasion).toBe(2);
    expect(projectDuneView(state, "b").acquiredThisReveal).toBeUndefined();
    expect(projectDuneView(state, null).players[0]).not.toHaveProperty("acquiredThisReveal");
    act(state, { type: "pass" });
    expect(receipt()).toBeUndefined();
  });

  it("records the free card received from Engineered Miracle", () => {
    const state = table("98");
    act(state, { type: "ability", card: "11", slot: 1 });
    expect(current(state)).toMatchObject({ acquiredThisReveal: ["11"], spentPersuasion: 0 });
  });

  it("includes cards acquired directly into reveal without charging persuasion", () => {
    const state = table();
    Object.assign(current(state), { sandworms: 1, intrigues: ["148"] });
    act(state, { type: "playIntrigue", card: "148", slot: 0 });
    expect(current(state)).toMatchObject({
      acquiredThisReveal: ["11"], revealedCards: ["11"], spentPersuasion: 0, persuasion: 7,
    });
  });

  it("restores the receipt after a reversible reserve purchase", () => {
    const state = table();
    act(state, { type: "buyCard", card: "537" });
    const restored = applyDuneAction(state, {
      type: "undo", playerId: "a", payload: { step: state.step, index: -1 },
    }).state;
    expect(current(restored)).toMatchObject({ acquiredThisReveal: [], persuasion: 6 });
  });

  it("keeps the correct discounted cost and receipt for reserved cards in older states", () => {
    const state = table();
    delete current(state).acquiredThisReveal;
    current(state).heldMarket = ["14"];
    act(state, { type: "buyCard", slot: state.market.length + state.reserve.length });
    expect(current(state)).toMatchObject({ acquiredThisReveal: ["14"], spentPersuasion: 0 });
  });
});
