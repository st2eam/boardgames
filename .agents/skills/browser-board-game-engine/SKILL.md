---
name: browser-board-game-engine
description: >-
  Architect and implement Game Engine, a modular,
  plugin-based, deterministic, multiplayer-first, browser-native tabletop
  platform. Use when building game plugins, engine runtime, host-browser
  networking, replay/RNG, BGA-style DOM or Pixi board UI, or when the user mentions
  Game Engine, game plugin, host authority, or playable online
  tabletop (Texas Hold'em, Avalon, Love Letter, Carcassonne, Catan, etc.).
---

# Game Engine

Build a **platform**, not a single game. Game rules live only in plugins.

This skill is for the **playable engine**. Do not confuse with The Game Shelf
content skill [add-game](../add-game/SKILL.md) (rules site Markdown/meta only).

---

## Docs (read before implementing)

| Doc | Purpose |
|-----|---------|
| [architecture.md](architecture.md) | Modules, data flow, sync, lifecycle |
| [plugin-api.md](plugin-api.md) | Plugin handbook: Action / Event / GameState / UI / hooks |
| [vision.md](vision.md) | Philosophy, subsystem catalog, long-term vision |

**Order:** skim golden rules below → read `architecture.md` for the slice you touch → read `plugin-api.md` when writing or changing a plugin.

---

## Companion skills (UI / interaction)

When implementing lobby, seats, boards, cards, dialogs, or motion — also load
and follow UI skills (do not invent a parallel design system):

| Skill | When |
|-------|------|
| [Component development](../component-development/SKILL.md) | Project palette, typography, layout, and components |
| [Impeccable](../impeccable/SKILL.md) | Visual design and review for tables and lobbies |
| `.agents/skills/frontend-design/SKILL.md` or user `frontend-design` | Distinctive production UI |
| Project tokens | Prefer existing Game Shelf tokens (`primary` / `accent` / `surface`) when embedding in this repo |

**Rule:** Engine UI stays reusable and theme-driven (CSS variables). Plugins
compose engine components; they do not hardcode colors or one-off chrome.

---

## Golden Rules (non-negotiable)

1. Engine never knows game rules.
2. Plugins never know networking.
3. Rendering never modifies state.
4. State is immutable; every action → new state.
5. Actions are deterministic; never `Math.random()` — seeded PRNG only.
6. Events are append-only and replayable.
7. Clients submit Actions only; Host Browser is authoritative.
8. Sync Actions / Events / Diffs — not full state every frame.
9. Offline-first whenever possible.
10. Features must be reusable across games.

---

## Default stack

TypeScript · React · Motion · WebRTC · IndexedDB · Immer · Zod
(Optional PixiJS/GSAP for canvas-heavy boards; Love Letter v1 uses BGA-style DOM + Motion.)

Prefer functional updates (Immer). Validate Actions with Zod at boundaries.
Canvas play UIs: `next/dynamic(..., { ssr: false })` when using Pixi.

---

## V1 slice (approved 2026-08-07)

Full detail: [architecture.md §11](architecture.md).

| Decision | Value |
|----------|--------|
| Approach | A — Shelf + `src/game-engine/*` + PeerJS-like signaling + WebRTC |
| Playable | Love Letter; Texas Hold'em; **6 nimmt!** classic (2–10) |
| Design doc | [`docs/games/love-letter.md`](../../../docs/games/love-letter.md) |
| Multiplayer | Host + share link join from day one |
| AI | Reusable `AiSeat` on Host; `deepseek-v4-flash` + optional `speak`; `opts.battleLog` from PlayShell; mock without key |
| Play UI | BGA-style DOM table; shared `BattleLogList` / `PlaySideSheet`; Motion; viewport-locked |
| Replay tools | **Out** — no replay viewer/SDK UI |
| Entry | `GameHeader` **开始游戏** → lobby **经典/完整/拓展** → `?edition=` |

Game Engine design notes for each game are in [`docs/games/<slug>.md`](../../../docs/games/).
Love Letter design (source of truth): [`docs/games/love-letter.md`](../../../docs/games/love-letter.md).

## Implementation order (v1) — shipped on main

```
Task Progress:
- [x] 1. src/game-engine/core: GameState, seeded RNG, Action/Event envelopes
- [x] 2. src/game-engine/runtime: Create→Lobby→Initialize→Playing→Finished (no Replay UI)
- [x] 3. src/game-engine/plugins/love-letter game helpers
- [x] 4. plugin love-letter: Full + Premium classic rules + projectView + pending flows
- [x] 5. Shelf: play.json (+ editions), hasPlay, GameHeader Play first, /play/?edition=
- [x] 6. src/game-engine/network: PeerJS + WebRTC data channel
- [x] 7. Host authority + action/event broadcast + best-effort rejoin
- [x] 8. AiSeat: DeepSeek flash for Actions + mock; 90s idle timeout (resets on stream)
- [x] 9. src/game-engine/ui PlayShell + BGA LoveLetterTable (panels, log, chat, Motion)
- [x] 10. Theme tokens + i18n; npm run test:game-engine
```

Share generic types and helpers through `core/`, `ui/`, and `ai.ts`. Each plugin owns
its rules and offline AI. Keep DeepSeek calls in `src/features/play/ai/`.

Plugin shape: **[plugin-api.md](plugin-api.md)**. AiSeat: **[plugin-api.md §16](plugin-api.md)**.

---

## Adding a new playable game (Shelf + plugin)

Use together with [add-game](../add-game/SKILL.md) **Step 6d**. Content binding alone is insufficient.

The site resolves `play.json` → `pluginId` in [`src/features/play/registry.ts`](../../../src/features/play/registry.ts).
`PlayPageClient` passes the selected module and optional model factory to
`PlayShell`. The shared shell handles the lobby, networking, privacy, AI pacing,
and battle log injection.

1. Document the game in `docs/games/<slug>.md`.
2. Implement rules, state, `projectView`, offline AI (`mockSeat.ts`), and tests in
   `src/game-engine/plugins/<pluginId>/`.
3. Implement `PluginTableProps` in the plugin’s `ui/` directory. Use
   `BattleLogList` and `PlaySideSheet` for 战报.
4. Export a `PluginPlayModule` in `playModule.ts` with the rules, table,
   `formatEvents`, and `createMockSeat`. Declare supported editions, player
   limits, and rematch options here.
5. Add one entry to `playModules` in the site registry. For model support,
   bind a seat factory from `src/features/play/ai/` in that same entry.
6. Bind `pluginId` and `pluginVersion` in `content/games/<slug>/play.json`.
7. Follow the [verification checklist](../testing/SKILL.md), including the
   Game Engine suite and any affected network or mobile flows.

**Conventions (all turn-based plugins):**

- `projectView` exposes public `currentPlayerId` (HostSession reads it)
- `createGame({ playerIds, playerNames, seed }, ctx)`
- Private info only in viewer projection; Host UI uses local seats only
- LLM seats output legal **Actions** (`deepseek-v4-flash`); no auto chat
- **`formatEvents`** must produce per-player action lines (these become AI `battleLog`)
- DeepSeek factory `(id, apiKey, locale?)` — `speak` in 简体中文 when `locale !== "en"`
- DeepSeek `think` **must** include `battleLogPromptBlock(opts?.battleLog, zh)`
- Table 战报: `@/game-engine/ui` `BattleLogList` + mobile `PlaySideSheet` (`70dvh`) — do not invent a third scroller
- Prefer DOM + Motion; Pixi only when the board needs a canvas

### AI seats + battle log (normative)

| Piece | Where | Rule |
|-------|--------|------|
| `AiThinkOptions.battleLog` | `@/game-engine/ai` | `string[]` of chronological play-log texts |
| Inject | `PlayShell` | Snapshot before `think`; strips `think-*` / `fallback-*` / `illegal*` UI noise; last ~100 lines |
| Prompt helper | `src/features/play/ai/aiBattleLog.ts` | `battleLogPromptBlock(log, zh)` |
| LLM factory | `src/features/play/registry.ts` | `PlayPageClient` supplies `locale` and `slug` to the selected factory |
| Mock | plugin `createMockSeat` | Deterministic (hash mix, no `Math.random`); optional Chinese `speak` |

When adding a game: if the LLM cannot see prior rounds / other seats’ actions, you forgot the battle-log block.

Reference: [`docs/games/love-letter.md`](../../../docs/games/love-letter.md) + `loveLetterPlayModule`.

---

## Action / Event loop

```
Player → Action → Host validate → applyAction → Events → Broadcast → UI render
```

UI (DOM or Pixi) subscribe to Events / state snapshots. They never mutate GameState.

Details: [architecture.md §5–§6](architecture.md).

---

## Repository layout

```
src/game-engine/
  core/ runtime/ network/ ai.ts ui/
  plugins/<pluginId>/
src/features/play/
  PlayPageClient.tsx
  registry.ts
  ai/
public/images/game-engine/<pluginId>/
```

Import shared modules through `@/game-engine/core`, `@/game-engine/ui`, and
the other engine directories. See [architecture.md §8](architecture.md) for
the responsibility of each directory.

**UI entry (normative):** embed in The Game Shelf game page action row
(`GameHeader`) as the **first** button, then Flow / Score / Trainer /
Calculator → route `/[locale]/games/[slug]/play/`, gated by
`content/games/<slug>/play.json`. Details: [architecture.md §9](architecture.md).

---

## Definition of done (v1)

- [x] No game rules in runtime/network; no DeepSeek calls inside plugins
- [x] Deterministic with fixed seed (`npm run test:game-engine`)
- [x] Actions validated then applied immutably; views hide private cards
- [x] Host hotseat / AI can finish a Full Game round; PeerJS join path wired
- [x] AI thinking status; LLM plays cards (no auto chat)
- [x] Play button first + homepage Play Now when `play.json` present
- [x] BGA-style table: discards, priest confirm, zoom, Motion play/draw
- [x] **No** replay viewer / replay tooling shipped
- [x] Plugin tests cover illegal play, projectView, priest reveal, autopilot

---

## Additional resources

- Love Letter v1 design: [`docs/games/love-letter.md`](../../../docs/games/love-letter.md)
- [architecture.md](architecture.md) — modules, data flow, sync, lifecycle
- [plugin-api.md](plugin-api.md) — plugin developer handbook
- [vision.md](vision.md) — platform vision (original full spec)
- Game Shelf content and rule pages: [../add-game/SKILL.md](../add-game/SKILL.md)
