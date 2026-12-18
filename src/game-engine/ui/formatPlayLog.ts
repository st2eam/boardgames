import type { PlayLogEntry } from "./plugin-types";

/** @deprecated Prefer PluginPlayModule.formatEvents — kept for PlayLogSidebar typing. */
export type { PlayLogEntry } from "./plugin-types";

/** Keep the model's public history independent of local names and UI notices. */
export function battleLogLinesForAi(entries: PlayLogEntry[], max = 100): string[] {
  return entries
    .filter(
      (e) =>
        !/^(think-|think-parallel-|fallback-|illegal)/.test(e.id) &&
        e.text.trim().length > 0,
    )
    .slice(-max)
    .map((e) => e.text);
}
