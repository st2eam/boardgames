import type { Event } from "@/game-engine/core";
import type { PlayLogEntry } from "@/game-engine/ui";
import { CATEGORY_NAME } from "../handEval";
import { rankLabel, type Rank, type Card } from "../cards";

const suits: Record<string, string> = { s: "♠", h: "♥", c: "♣", d: "♦" };

function nameOf(
  id: string,
  names?: Record<string, string>,
): string {
  return names?.[id] ?? id;
}

function holeLabel(
  hole: { id: string; rank?: number; suit?: string }[] | undefined,
): string {
  if (!hole?.length) return "";
  return hole
    .map((c) =>
      c.rank != null && c.suit
        ? (c.rank === 10 ? "10" : rankLabel(c.rank as Rank)) + suits[c.suit]
        : "??",
    )
    .join(" ");
}

export function formatHoldemEvents(
  events: Event[],
  locale: string,
  names?: Record<string, string>,
): PlayLogEntry[] {
  const zh = locale === "zh";
  const out: PlayLogEntry[] = [];
  const at = Date.now();

  for (const e of events) {
    const p = e.payload as Record<string, unknown>;
    if (e.type === "holdem/fold") {
      const id = p.playerId as string;
      out.push({
        id: `fold-${id}-${at}-${out.length}`,
        at,
        speakerId: id,
        text: zh
          ? `${nameOf(id, names)} 弃牌`
          : `${nameOf(id, names)} folds`,
      });
    } else if (e.type === "holdem/check") {
      const id = p.playerId as string;
      out.push({
        id: `check-${id}-${at}-${out.length}`,
        at,
        speakerId: id,
        text: zh
          ? `${nameOf(id, names)} 过牌`
          : `${nameOf(id, names)} checks`,
      });
    } else if (e.type === "holdem/call") {
      const id = p.playerId as string;
      const allIn = Boolean(p.allIn);
      const amount = p.amount as number;
      out.push({
        id: `call-${id}-${at}-${out.length}`,
        at,
        speakerId: id,
        text: zh
          ? `${nameOf(id, names)} ${allIn ? "全下" : "跟注"} ${amount}`
          : `${nameOf(id, names)} ${allIn ? "all-in" : "calls"} ${amount}`,
      });
    } else if (e.type === "holdem/raise") {
      const id = p.playerId as string;
      const to = p.toAmount as number;
      const allIn = Boolean(p.allIn);
      out.push({
        id: `raise-${id}-${at}-${out.length}`,
        at,
        speakerId: id,
        text: zh
          ? `${nameOf(id, names)} ${allIn ? "全下" : p.opening ? "下注" : "加注至"} ${to}`
          : `${nameOf(id, names)} ${allIn ? "all-in" : p.opening ? "bets" : "raises to"} ${to}`,
      });
    } else if (e.type === "holdem/boardDealt") {
      const street = p.street as string;
      const phase = { flop: "翻牌", turn: "转牌", river: "河牌" }[street] ?? street;
      const cards = holeLabel(p.cards as Card[]);
      out.push({
        id: `board-${street}-${at}-${out.length}`,
        at,
        text: zh
          ? `${phase} · ${cards}`
          : `${street} · ${cards}`,
        tone: "info",
      });
    } else if (e.type === "holdem/handEnded") {
      const winners = (p.winners as string[]) ?? [];
      const pot = typeof p.pot === "number" ? p.pot : null;
      const amounts = (p.amounts as Record<string, number> | undefined) ?? {};
      const reason = p.reason as string | undefined;
      const showdown = (p.showdown as
        | {
            playerId: string;
            score: number[];
            hole?: { id: string; rank: number; suit: string }[];
          }[]
        | undefined) ?? [];
      const awardBits = winners
        .map((id) => {
          const n = amounts[id];
          if (n == null) return nameOf(id, names);
          return zh
            ? `${nameOf(id, names)} 分得 ${n}`
            : `${nameOf(id, names)} receives ${n}`;
        })
        .join(zh ? "、" : ", ");
      out.push({
        id: `end-${at}-${out.length}`,
        at,
        text: zh
          ? `本手结束 · ${awardBits}${pot != null ? ` · 底池 ${pot}` : ""}`
          : `Hand over · ${awardBits}${pot != null ? ` · pot ${pot}` : ""}`,
        tone: "win",
      });
      if (reason === "showdown" && showdown.length > 0) {
        for (const s of showdown) {
          const cat = CATEGORY_NAME[
            (s.score?.[0] ?? 0) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
          ];
          const cards = holeLabel(s.hole);
          out.push({
            id: `show-${s.playerId}-${at}-${out.length}`,
            at,
            speakerId: s.playerId,
            text: zh
              ? `${nameOf(s.playerId, names)} 亮牌 ${cards}${cat ? ` · ${cat.zh}` : ""}`
              : `${nameOf(s.playerId, names)} shows ${cards}${cat ? ` · ${cat.en}` : ""}`,
            tone: "info",
          });
        }
      }
    }
  }
  return out;
}
