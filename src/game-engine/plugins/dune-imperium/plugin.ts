import type { GamePlugin } from "@/game-engine/core";
import { projectDuneView } from "./projectView";
import { applyDuneAction, checkDuneVictory, validateDuneAction } from "./rules";
import { createDuneState } from "./setup";
import type { DuneAction, DuneConfig, DuneState } from "./state";

export const dunePlugin: GamePlugin<DuneState, DuneAction, DuneConfig> = {
  id: "dune-imperium",
  name: "Dune: Imperium – Uprising",
  version: "0.3.0",
  metadata: { minPlayers: 3, maxPlayers: 4, pacing: "turn", tags: ["deck-building", "worker-placement", "conflict"] },
  createGame: createDuneState,
  validateAction: validateDuneAction,
  applyAction: applyDuneAction,
  checkVictory: checkDuneVictory,
  projectView: projectDuneView,
  serialize: JSON.stringify,
  deserialize: payload => JSON.parse(payload) as DuneState,
};
