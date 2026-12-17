import { expect } from "vitest";
import { legalChoices } from "../choices";
import { applyDuneAction, duneAction } from "../rules";
import type { Choice, DuneState } from "../state";

export function act(state: DuneState, fields: Partial<Choice>, manual = false) {
  const choices = legalChoices(state);
  const index = choices.findIndex(entry => Object.entries(fields).every(([key, value]) => entry[key as keyof Choice] === value));
  expect(index, JSON.stringify(fields)).toBeGreaterThanOrEqual(0);
  const action = duneAction(state.step, state.currentPlayerId!, choices, index);
  if (manual) action.payload.manual = true;
  const result = applyDuneAction(state, action);
  for (const key of Object.keys(state)) if (!(key in result.state)) Reflect.deleteProperty(state, key);
  Object.assign(state, result.state);
  return result.events;
}
