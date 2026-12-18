import type { TableControls } from "./DuneCards";
import "./shield-wall.css";

export function ShieldWall({ controls }: { controls: TableControls }) {
  const { view, language, inspect } = controls;
  const zh = language === "zh";
  const state = !view.shieldWall ? "breached" : view.conflict.location ? "protected" : "intact";
  const label = {
    intact: zh ? "盾墙完好" : "Shield Wall intact",
    protected: zh ? "本次冲突受盾墙保护，禁止召唤沙虫" : "The Shield Wall blocks sandworm summons in this conflict.",
    breached: zh ? "盾墙已摧毁" : "Shield Wall breached",
  }[state];

  return (
    <div className="shield-wall" data-state={state}>
      {/* Same coordinates as the destination and observation layers. */}
      <svg className="wall-boundary" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
        <path className="wall-rim" d="M336 200L348 187H907L924 206V248L910 266H765L742 290H710L687 266H348L336 252Z" />
        <path className="wall-inset" d="M339 204L351 191H905L921 208V247L908 263H766M685 263H350L339 251V204" />
      </svg>
      <button type="button" className="shield" data-testid="shield-wall"
        aria-haspopup="dialog" aria-label={label} title={label}
        onClick={() => inspect({ kind: "conflict" })}>
        <svg viewBox="0 0 126 62" aria-hidden="true">
          <path className="wall-crest" d="M8 23L23 10H103L118 23L88 49H38Z" />
          <g className="wall-peaks" strokeLinejoin="round">
            <g className="wall-west">
              <path fill="#c59560" d="M20 36L38 19L44 23L57 13L64 16L59 21L62 25L54 30L56 36L47 41H33Z" />
              <path fill="#765036" d="M29 36L39 19L45 24L41 30L57 13L53 27L47 36L55 32L47 41H33Z" />
              <path fill="#fbe6b9" d="M20 36L38 19L44 23L57 13L64 16L57 16L48 24L44 27L38 22Z" />
              <path fill="#e8b373" d="M38 38L47 27L55 21L45 35Z" />
            </g>
            <g className="wall-east">
              <path fill="#cea062" d="M49 41L57 36L55 30L63 25L60 21L65 16L77 28L86 22L106 36L93 41Z" />
              <path fill="#916341" d="M65 16L64 26L58 30L61 33L54 39L73 34L77 28ZM86 22L84 31L75 38L95 35Z" />
              <path fill="#f8e5b6" d="M65 16L77 28L86 22L106 36L86 25L76 32Z" />
              <path fill="#674731" d="M58 41L74 30L70 36L79 34L73 41ZM85 39L91 33L97 38Z" />
            </g>
          </g>
        </svg>
      </button>
    </div>
  );
}
