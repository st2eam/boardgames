# Go (围棋) — Game Engine Play Design

| | |
|---|---|
| **Status** | Shipped MVP on `main` — Host / AI / hotseat + in-table Go Teacher chat |
| **Plugin** | `src/game-engine/plugins/go` (`pluginId: go`) |
| **Editions** | **`9x9`** (default) · **`13x13`** · **`19x19`** |
| **Players** | Exactly **2** |
| **Play UI** | Board-first (`GoTable` + fluid SVG `GoBoard`); thin toolbar |
| **Teacher** | [`GoTableWithTutor`](../../src/features/play/GoTableWithTutor.tsx) adds the `GoTutorPanel` drawer to the plugin table. The drawer starts collapsed and reads live `boardAscii`. |

Platform: [`.agents/skills/browser-board-game-engine/`](../../.agents/skills/browser-board-game-engine/).

---

## Goal

Rules / trainer → **开始游戏** → lobby pick board size → human vs AI (or hotseat) → click intersections to play → ask **围棋老师** in the side panel while the game runs.

---

## Rules (teaching simplification)

- Alternating play; Black first; White receives **komi** (9×9 → 6.5, 13×13 / 19×19 → 7.5)
- Capture by liberties; **suicide illegal** unless the move captures
- **Simple ko** (no immediate recapture of a 1-stone ko)
- **Pass** / **Resign**; two consecutive passes → **Chinese-area–style** score (stones + exclusive empty) + komi
- Not a full tournament ruleset (no multi-stone superko, no dead-stone marking UI)

---

## Actions

| type | payload |
|------|---------|
| `play` | `{ row, col }` 0-based from top-left |
| `pass` | `{}` |
| `resign` | `{}` |

`projectView` exposes `legal[]`, `boardAscii`, `stones`, scores, etc. for AI + teacher.

---

## AI / chat

| Layer | Behavior |
|-------|----------|
| Policy (`chooseGoPolicyAction`) | Math brain: capture / save-atari / atari threats / eye-fill penalty / opening shape + Chinese-area 1-ply on a shortlist |
| Mock (`createStrategicGoSeat`) | `src/game-engine/plugins/go/mockSeat.ts` wraps the policy for offline play and fallback |
| LLM (`DeepSeekGoSeat`) | **Hybrid**: policy picks Action; DeepSeek only writes `speak` (locale `zh` → 简体中文). Speak → seat bubbles + battle log (same as Hold'em) |
| Teacher | In-table `GoTutorPanel` (no floating FAB); live `boardAscii`; tutoring only — does not auto-move unless asked |

Board fills the play viewport; status banner height is pinned to avoid layout jump.
