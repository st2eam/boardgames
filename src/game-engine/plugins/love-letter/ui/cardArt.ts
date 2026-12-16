import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";
import { artFileForRole, FULL_GAME_ROLES, type CardRole } from "../cards";

/** Prefer role so classic / expansion ranks still use correct art files. */
export function cardFaceUrl(rank: number, role?: string): string {
  const cardRole = (role as CardRole | undefined) ?? FULL_GAME_ROLES[rank] ?? "guard";
  return gameImageUrl("love-letter", artFileForRole(cardRole));
}

export function cardBackUrl(): string {
  return gameImageUrl("love-letter", "back.png");
}

export function cardLabel(
  c: { rank: number; name?: { en: string; zh: string } },
  locale: string,
): string {
  return c.name?.[locale === "zh" ? "zh" : "en"] ?? String(c.rank);
}
