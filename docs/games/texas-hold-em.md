# Texas Hold'em — Game Engine Play Design

Per-game design for Game Engine.
Platform: [`.agents/skills/browser-board-game-engine/`](../../.agents/skills/browser-board-game-engine/).  
Shelf: [`docs/architecture.md`](../architecture.md).  
The felt table, betting controls, and motion feedback follow the [project component conventions](../../.agents/skills/component-development/SKILL.md).

| | |
|---|---|
| **Status** | Shipped on `main` — playable Host / hotseat / AI |
| **Slug** | `texas-hold-em` |
| **Plugin** | `texas-holdem` |
| **Match** | **Cash session**: hands repeat until host leaves; host deals **下一手** |
| **Players** | **2–9** |
| **Play UI** | TOKEN (default), Pinewood Poker (松林夜局), Brass Works (黄铜工坊) |
| **Card art** | `src/game-engine/plugins/texas-holdem/ui/PlayingCard.tsx` renders ranks and suits directly |
| **AI** | Local strategy by default. The host can opt individual seats into DeepSeek. |

---

## 1. Goal

Rules page → **开始游戏** → lobby (custom SB/BB/stack) → Host room →
hotseat / AI / share-link → hand ends → host **下一手** (stacks carry, button rotates)
until the room is dissolved.

---

## 2. Decisions

| Topic | Choice |
|-------|--------|
| Approach | A — PlayShell + `src/game-engine/plugins/texas-holdem` + PeerJS |
| Stakes | Lobby **custom**: `smallBlind`, `bigBlind`, `startingStack` (defaults 1/2/200) |
| AI | The host runs the local seat without a key. Only an explicitly selected DeepSeek seat uses the external model and the public battle log. |
| Actions | Seat labels show the active player, action and committed amount. The journal keeps the full hand history. |
| Motion | Web Animations API for dealing and wagers, CSS for card turns and folds |
| Showdown | Contested hands appear at each seat. Folded and uncontested opponents' cards stay hidden. |
| Out | Tournament, straddle, ante, timers, Pixi |

---

## 3. Lobby config

| Field | Default | Validation |
|-------|---------|------------|
| `smallBlind` | 1 | integer, 1–2,500 |
| `bigBlind` | 2 | 2× SB to 5,000 |
| `startingStack` | 200 | ≥ 20× BB; ≤ 100_000 |

Synced via `HostSession.setGameConfig` + lobby broadcast (like Love Letter edition).

---

## 4. Rules (v1)

- 52-card deck; BTN / SB / BB (HU: BTN posts SB)
- Streets: `preflop` → `flop` → `turn` → `river` → `showdown` | fold-win
- Actions: `fold` \| `check` \| `call` \| `raise` (`payload.toAmount` = total chips committed this street after raise)
- All-in + **side pots**; showdown best 5 of 7
- Privacy: only the owner sees their hole cards before showdown. Other viewers receive seat and slot identifiers independent of card identity. Showdown reveals contested hands.
- A short all-in retains the previous full raise increment. Earlier callers can raise again once cumulative increases reach that increment. With no opponent able to respond, the remaining player can only call or fold if money is due.
- Return uncalled bets before awarding a pot. Split each pot once, combining layers with the same eligible players. Award odd units clockwise from the left of the button.
- Finished hands expose `winners[]` and a pot breakdown. A hand that ends on the blinds sends the board and settlement events with the rematch.
- `holdem/handEnded` (showdown) includes hole faces for log “亮牌 / Show”

---

## 5. Local decisions

| Layer | Behavior |
|-------|----------|
| Preflop | Reuse the trainer's position charts. Adjust opening and response decisions for stack depth, prior bets and the number of opponents. |
| Equity | `localEquity.ts` samples weighted ranges and unseen community cards without replacement. It considers only eligible side pots and enumerates opponent hands on heads-up rivers. |
| River | `riverSolver.ts` runs 64 alternating CFR+ iterations for two players with one bet size, a check to showdown and a call or fold. See [Tammelin's CFR+ paper](https://arxiv.org/abs/1407.5042). |
| Action | `createAggressiveHoldemSeat` in `mockSeat.ts` uses the seat's private view and legal actions. It also serves as fallback for a failed external decision. |

The river model omits raises and alternative sizes. Range weights, earlier streets, multiway play and some value bets use heuristics. A convergence check for one river subgame does not establish equilibrium play across a hand.

---

## 6. Architecture

```
GameHeader [开始游戏] → /games/texas-hold-em/play/
  LobbyView [SB/BB/Stack] → setGameConfig
  HostSession createGame({ …stakes, playerIds, seed })
  texas-holdem plugin
  TexasHoldemTable (seats, history, odds, controls and motion)
```

| Boundary | Rule |
|----------|------|
| Shelf | `play.json` → `pluginId: texas-holdem` |
| Runtime | gameConfig stakes; no poker rules in HostSession |
| Plugin | Pure rules + `projectView` + `formatEvents` (hand history) |
| AiSeat | Host only; legal Actions + optional `speak` |

---

## 7. Controls and privacy

- Press **F** to fold, **C** to check or call and **R** to bet or raise. Keyboard shortcuts pause while typing, adjusting inputs or using a modal.
- Set the total bet for this round with the amount field, slider, step buttons or presets. Pot fractions cover a call first, then add a fraction of the resulting pot. Selecting all-in sets the amount. Press the action button to commit.
- Open **牌谱与赔率** to see community cards, action history, awards and chat. At a call decision the threshold equals the cost to call divided by the eligible pot after calling, excluding future action and inaccessible side pots.
- Shared-device turns remove the card elements during handoff. The next player confirms before receiving a private view. The device keeps its sound setting.
- The browser decodes artwork for all themes in the background. Until a set is ready, geometric portraits and numeric wagers keep the table playable. After loading the page, local AI and hotseat play can continue offline. A first visit to the website, remote seats and external models need a connection.

---

## 8. Table and motion

- The site header stays in the lobby. During a hand, the top bar contains the exit, hand number, blinds, theme settings, sound and journal. The bottom dock holds the viewer's status and actions.
- The viewer sits at the lower edge. Opponents sit clockwise. Their seat numbers follow the room order, independent of viewing direction. D, SB and BB identify positions. On narrow portrait tables with seven to nine players, the opponent rail scrolls to the actor.
- The journal docks on the right on large screens and opens in the shared `PlaySideSheet` on smaller screens.
- Deal in two passes. Turn new board cards in sequence. Fold cards toward the table. Move numbers, pine cones or gears between the bettor, pot and winners. Outline the winning hand in the theme’s accent color.
- Respect reduced motion and stop animations when the page is hidden. Audio is optional and starts muted.

---

### Local table themes

The [theme provider](../../src/game-engine/plugins/texas-holdem/ui/themes/ThemeProvider.tsx) wraps the same play session throughout the lobby, match and rematch. Its settings are local. Neither the invitation nor the room protocol carries a theme. Switching leaves the pending bet intact. Active animations finish with their original artwork. The next movement uses the new theme.

AI seats use the local nickname and portrait for their position. Human names survive disconnections and temporary computer control. The log freezes each line’s local display text at receipt, including seat numbers for split pots. The original log text and seat names remain available to the model.

To add a theme, declare its relative image paths in [assets.json](../../src/game-engine/plugins/texas-holdem/ui/themes/assets.json), register its bilingual labels, nine identities, artwork and wager strategy in [registry.ts](../../src/game-engine/plugins/texas-holdem/ui/themes/registry.ts), and scope its styling in [themes.css](../../src/game-engine/plugins/texas-holdem/ui/themes/themes.css). Reuse a motion strategy when the trajectory matches. The selector, preload list and offline packager follow the registry and manifest.

The website stores the theme per browser profile. The [offline package](../../scripts/holdem-offline/README.md) includes all themes and uses the system user's preference, independent of the randomly assigned loopback port. An invalid value falls back to TOKEN.

## 9. Testing

```bash
npm run test:game-engine
npm run test:mobile -- holdem-offline
npm run test:network -- --grep "Hold'em"
node --test scripts/holdem-offline/offline.test.mjs
```

The engine suite covers card privacy, blinds, reopening, settlement, equity, a river best-response check and legal play with up to nine seats. Browser tests cover offline showdown and the next hand, six and nine seats, pot sizing, reduced motion, keyboard shortcuts, the journal and private handoffs.

---

## 10. Deferred

- Sit&Go / tournament, rake, time banks, solver-backed GTO ranges
