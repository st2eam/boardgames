import { ThemeMark } from "./themes/Portrait";
import { useTableTheme } from "./themes/ThemeProvider";
import { rankLabel, type Rank } from "../cards";

const suits = {
  s: "M50 2C44 15 6 35 6 58C6 83 36 89 46 69Q45 86 30 96H70Q55 86 54 69C64 89 94 83 94 58C94 35 56 15 50 2Z",
  h: "M50 95C38 76 4 54 4 29C4 2 36 -4 50 20C64 -4 96 2 96 29C96 54 62 76 50 95Z",
  c: "M50 3A24 24 0 0 1 68 43A23 23 0 1 1 54 71Q55 88 70 96H30Q45 88 46 71A23 23 0 1 1 32 43A24 24 0 0 1 50 3Z",
  d: "M50 1 90 50 50 99 10 50Z",
};
const labels = { s: ["黑桃", "spades"], h: ["红桃", "hearts"], d: ["方块", "diamonds"], c: ["梅花", "clubs"] };

type Face = { id: string; rank?: number; suit?: string };

export function PlayingCard({ card, zh, delay, highlight, deal }: {
  card: Face;
  zh: boolean;
  delay?: number;
  highlight?: boolean;
  deal?: boolean;
}) {
  const { theme } = useTableTheme();
  const suit = card.suit as keyof typeof suits;
  if (!card.rank || !suits[suit]) {
    return (
      <div className="holdem-card holdem-back" data-deal-card={deal || undefined}
        role="img" aria-label={zh ? "暗牌" : "Face-down card"}>
        <ThemeMark theme={theme} />
      </div>
    );
  }
  const rank = card.rank === 10 ? "10" : rankLabel(card.rank as Rank);
  const symbol = <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d={suits[suit]} /></svg>;
  return (
    <div role="img" aria-label={zh ? labels[suit][0] + rank : rank + " of " + labels[suit][1]}
      className="holdem-card" data-red={suit === "h" || suit === "d" || undefined}
      data-testid="holdem-card-face" data-flip={delay != null || undefined}
      data-deal-card={deal || undefined} data-best={highlight || undefined}
      style={delay == null ? undefined : { animationDelay: delay + "ms" }}>
      <div className="holdem-index">{rank}{symbol}</div>
      {symbol}
    </div>
  );
}
