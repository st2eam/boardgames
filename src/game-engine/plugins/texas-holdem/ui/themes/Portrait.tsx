import { portraitIndex, type Theme } from "./registry";

const marks = [
  ["#aaa4ff", "M4 31L15 16L25 31L36 16L46 31"],
  ["#ffac8d", "M5 27C10 -8 40 58 45 21M5 38C10 3 40 69 45 32"],
  ["#a9e7ed", "M7 15H25V33H43M14 40L37 9"],
  ["#f7c671", "M25 6L43 37H7ZM25 21L35 37H15Z"],
  ["#ed98ce", "M9 17H41M9 33H41M17 9V41M33 9V41"],
  ["#7fdbad", "M12 35A16 16 0 1 1 38 15A16 16 0 1 1 12 35M6 40L44 10"],
  ["#f39087", "M8 8H20V20H8ZM30 8H42V20H30ZM8 30H20V42H8ZM30 30H42V42H30Z"],
  ["#84b4ff", "M6 12L19 25L6 38M18 12L31 25L18 38M30 12L43 25L30 38"],
  ["#d0ff6b", "M6 37L22 11H32L16 37ZM26 37L42 11"],
];

export function ThemeMark({ theme }: { theme: Theme }) {
  return <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4"><path d={theme.mark} /></svg>;
}

export function LobbySeatBadge({ index }: { index: number }) {
  return (
    <span className="holdem-lobby-badge">
      <Portrait index={index} />
      <span className="holdem-seat-number">{index + 1}</span>
    </span>
  );
}

export function Portrait({ index }: { index: number }) {
  const cell = portraitIndex(index);
  const [color, path] = marks[cell];
  return (
    <span className="holdem-portrait" aria-hidden="true" data-testid="holdem-portrait"
      style={{ backgroundPosition: (cell % 3) * 50 + "% " + Math.floor(cell / 3) * 50 + "%" }}>
      <svg viewBox="0 0 50 50" fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </span>
  );
}
