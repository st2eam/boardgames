import type { AiSeat } from "@/game-engine/ai";
import type { ComputerMode } from "@/game-engine/runtime";
import type { PluginPlayModule } from "./plugin-types";

export type ExpansionOptions = NonNullable<NonNullable<PluginPlayModule["lobby"]>["expansions"]>;

/** Use plugin order and require a complete, acyclic chain of selected prerequisites. */
export function enabledExpansions(options: ExpansionOptions, selected: unknown): string[] {
  const requested = new Set(Array.isArray(selected) ? selected : []);
  const enabled = new Set<string>();
  for (let pass = 0; pass < options.length; pass++) {
    const previousSize = enabled.size;
    for (const { id, requires } of options) {
      if (requested.has(id) && (!requires || enabled.has(requires))) enabled.add(id);
    }
    if (enabled.size === previousSize) break;
  }
  return options.map(({ id }) => id).filter((id) => enabled.has(id));
}

export async function createComputerSeat(
  id: string,
  mode: ComputerMode | undefined,
  createLocalSeat: (id: string) => AiSeat,
  loadApiKey: () => Promise<string | null>,
  createModelSeat?: (id: string, apiKey: string) => AiSeat,
) {
  if (mode !== "local" && createModelSeat) {
    const key = (await loadApiKey())?.trim();
    if (key) return { seat: createModelSeat(id, key), isLlm: true };
  }
  return { seat: createLocalSeat(id), isLlm: false };
}
