# Per-game play designs (Game Engine)

One design doc per playable slug (or shared family when one plugin serves editions):

```
docs/games/<slug>.md
```

| File | Game | Status |
|------|------|--------|
| [love-letter.md](love-letter.md) | Love Letter — classic / full / expansion | Shipped — multi-round ♥ match + AI + battleLog |
| [texas-hold-em.md](texas-hold-em.md) | Texas Hold'em — NLHE cash session (2–9) | Shipped — aggressive pot-odds AI, bubbles, shared log UI |
| [6-nimmt-30th-anniversary.md](6-nimmt-30th-anniversary.md) | 6 nimmt! — classic / pro / fan / buffalo | Shipped — trap-aware mock + LLM + shared log scroll |
| [go.md](go.md) | Go — 9×9 / 13×13 / 19×19 | Shipped — capture-first mock + Go Teacher + battleLog |
| [cabo.md](cabo.md) | CABO — 2–4 memory card game | Shipped — multi-round cumulative + AI + battleLog |
| [dune-imperium-uprising.md](dune-imperium-uprising.md) | Dune Imperium Uprising | Adapted 3–4 seat game, optional modules and per-seat computer choices |
| [uno.md](uno.md) | UNO — classic / Flip / No Mercy | Shipped — shared plugin + editions + AI + battleLog |
| [trio.md](trio.md) | TRIO — simple / spicy | Shipped — memory flips + card art + AI + battleLog |
| [super-mega-lucky-box.md](super-mega-lucky-box.md) | Super Mega Lucky Box — four-round simultaneous number bingo | Shipped — fixed original 60-card deck + hotseat / invite / AI |

Platform skill: [`.agents/skills/browser-board-game-engine/`](../../.agents/skills/browser-board-game-engine/SKILL.md).  
Shelf feature map: [`docs/architecture.md`](../architecture.md).  
Add-game skill (content + play checklist): [`.agents/skills/add-game/SKILL.md`](../../.agents/skills/add-game/SKILL.md).

The site binds each plugin and its optional model factory in [`src/features/play/registry.ts`](../../src/features/play/registry.ts). Each [game plugin](../../src/game-engine/plugins/) declares lobby and rematch settings in `playModule.ts` and implements offline AI in `mockSeat.ts`. Keep these docs aligned with the running Play UI and plugin Actions when behavior changes.

---

## AI seats (normative, 2026-08-07)

All playables use a host-only `AiSeat`. The default is DeepSeek `deepseek-v4-flash` when a key is present and the local heuristic otherwise. Games that expose per-seat choices, including Uprising, default to local play and require explicit selection for external decisions. Illegal model actions get one feedback retry, then local fallback.

**Every LLM `think` receives `opts.battleLog`** — chronological `formatEvents` lines for all seats (recent ~100; UI “thinking…” noise stripped). New DeepSeek seats **must** append `battleLogPromptBlock` (`src/features/play/ai/aiBattleLog.ts`). `speak` defaults to 简体中文 when `locale !== "en"` (Action JSON types stay English).

| Plugin | Mock / heuristic | LLM persona |
|--------|------------------|-------------|
| `love-letter` | Keep power cards; Guard/Bishop use `seen` + discards; Handmaid protects highs; never volunteer Princess | Clever human — deduction + timing + battle log |
| `texas-holdem` | Aggressive pot-odds: smash strong hands; with air/draws call or raise when the price is right (not tight-TAG) | Same — value hard, enter on pot odds |
| `six-nimmt` | Avoid 5th-card traps; smallest-gap fits; choose lowest-bullhead rows when forced | Careful human — minimize heads, use log to anticipate rows |
| `go` | Liberty/atari/area policy (+ resign when lost) | Hybrid: policy moves + LLM speak (+ Go Teacher) |
| `cabo` | Swap away highs; peek/spy abilities; call when estimate low | Memory human — track discards, cautious CABO + battle log |
| `dune-imperium` | Rank legal actions from the seat's view | Choose one legal index using the seat's cards, public position and recent log |
| `uno` | Prefer action cards; call UNO; stack in No Mercy | Table talk human — pressure next seat + battle log |
| `trio` | Chase current value via own extremes / center | Memory human — track returned cards + battle log |

**UI:** battle logs use shared `@/game-engine/ui` `BattleLogList` + mobile `PlaySideSheet` (`70dvh`).

Mocks must stay **deterministic** (no `Math.random()`); use hash mixes over seat/cards/street when mixing frequencies.
