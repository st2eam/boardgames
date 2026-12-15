import type { Rankings } from "@/types/rankings";

export const categories = ["cards", "leaders", "tech", "contracts", "intrigues"] as const;

const episodes = { leaders: 1, cards: 2, tech: 3, contracts: 4, intrigues: 5 };

export function reviewVideo(category: keyof Rankings, seconds?: number) {
  const part = episodes[category];
  const href = `https://www.bilibili.com/video/BV1mypG6gEzx/?p=${part}`;
  const label = `P${part}`;
  if (seconds === undefined) return { href, label };
  const hours = Math.floor(seconds / 3600);
  const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  const time = `${hours ? hours + ":" : ""}${minutes}:${String(seconds % 60).padStart(2, "0")}`;
  return { href: `${href}&t=${seconds}`, label: `${label} · ${time}` };
}

// The reviewers show both the leader and Imperium results at the end of part 2.
export const finalBoards = {
  leaders: reviewVideo("cards", 4377),
  cards: reviewVideo("cards", 4390),
  tech: reviewVideo("tech", 1188),
  contracts: reviewVideo("contracts", 998),
  intrigues: reviewVideo("intrigues", 1827),
};
