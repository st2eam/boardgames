import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";

export function cardFaceUrl(value: number): string {
  const n = Math.max(0, Math.min(13, Math.floor(value)));
  const file = `cabo_${String(n).padStart(2, "0")}.webp`;
  return gameImageUrl("cabo", file);
}

export function cardBackUrl(): string {
  return gameImageUrl("cabo", "cabo_back.webp");
}
