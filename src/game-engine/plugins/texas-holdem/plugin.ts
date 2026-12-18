import type { ApplyContext, GamePlugin } from "@/game-engine/core";
import {
  applyHoldemAction,
  checkHoldemVictory,
  continueHoldemMatch,
  createHoldemState,
  validateHoldemAction,
} from "./rules";
import { createHoldemObserver } from "./observations";
import { projectHoldemView } from "./projectView";
import type { HoldemAction, HoldemConfig, HoldemState } from "./state";

export const texasHoldemPlugin: GamePlugin<
  HoldemState,
  HoldemAction,
  HoldemConfig
> & {
  continueMatch: typeof continueHoldemMatch;
} = {
  id: "texas-holdem",
  name: "Texas Hold'em",
  version: "0.1.0",
  metadata: {
    minPlayers: 2,
    maxPlayers: 9,
    pacing: "turn",
    tags: ["cards", "poker"],
  },

  createGame(config: HoldemConfig, ctx: ApplyContext) {
    return createHoldemState(
      { ...config, seed: config.seed ?? "texas-holdem" },
      ctx,
    );
  },

  /** Cash session: keep stacks, rotate button, deal next hand. */
  continueMatch: continueHoldemMatch,
  createLocalObserver: createHoldemObserver,

  validateAction(state, action) {
    return validateHoldemAction(state, action);
  },

  applyAction: applyHoldemAction,

  checkVictory(state) {
    return checkHoldemVictory(state);
  },

  projectView(state, viewerId) {
    return projectHoldemView(state, viewerId);
  },

  serialize(state) {
    return JSON.stringify(state);
  },

  deserialize(payload) {
    return JSON.parse(payload) as HoldemState;
  },
};
