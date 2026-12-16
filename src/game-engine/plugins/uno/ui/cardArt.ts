import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";

export function unoBackUrl(edition?: string): string {
  const file = edition === "no-mercy" ? "uno_back_no_mercy.webp" : "uno_back.webp";
  return gameImageUrl("uno", file);
}
