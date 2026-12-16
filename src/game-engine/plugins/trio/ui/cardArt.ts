import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";

export function trioFaceUrl(value: number): string {
  const n = Math.max(1, Math.min(12, Math.floor(value)));
  return gameImageUrl("trio", `trio_${String(n).padStart(2, "0")}.webp`);
}

export function trioBackUrl(): string {
  return gameImageUrl("trio", "trio_back.webp");
}
