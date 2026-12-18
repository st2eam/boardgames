import type { PlayerId } from "@/game-engine/core";

export type Pot = {
  amount: number;
  /** Eligible player ids (not folded when pot formed; may be all-in) */
  eligible: PlayerId[];
};

/**
 * Build main + side pots from per-player contributions this hand
 * and fold flags. Classic “layer” algorithm.
 */
export function buildPots(
  contributions: Record<string, number>,
  folded: Set<string>,
): Pot[] {
  const levels = [
    ...new Set(
      Object.values(contributions).filter((v) => v > 0),
    ),
  ].sort((a, b) => a - b);
  if (levels.length === 0) return [];

  const pots: Pot[] = [];
  let prev = 0;
  for (const level of levels) {
    const layer = level - prev;
    if (layer <= 0) continue;
    const eligible = Object.keys(contributions).filter(
      (id) => (contributions[id] ?? 0) >= level && !folded.has(id),
    );
    // Chips from everyone who put at least `level` (including folded)
    const payers = Object.keys(contributions).filter(
      (id) => (contributions[id] ?? 0) >= level,
    );
    const amount = layer * payers.length;
    // Eligible sets only shrink as levels increase. Folded contributions
    // must not create extra odd-chip awards between identical contenders.
    const prior = pots.at(-1);
    if (prior && prior.eligible.length === eligible.length) {
      prior.amount += amount;
    } else if (amount > 0 && eligible.length > 0) {
      pots.push({ amount, eligible });
    } else if (amount > 0 && eligible.length === 0) {
      // Dead money: attach to previous pot, or keep for any still-active player
      if (pots.length) {
        pots[pots.length - 1]!.amount += amount;
      } else {
        const anyAlive = Object.keys(contributions).filter(
          (id) => !folded.has(id),
        );
        if (anyAlive.length) {
          pots.push({ amount, eligible: anyAlive });
        }
      }
    }
    prev = level;
  }
  return pots;
}
