# Dune Imperium Uprising

The [Uprising page](../../content/games/dune-imperium-uprising/) opens
`/boardgames/{locale}/games/dune-imperium-uprising/play/` in Chinese or English.
Its [Game Engine plugin](../../src/game-engine/plugins/dune-imperium/) is
`dune-imperium`. This digital adaptation covers three or four seats. A person
can play against two or three computer opponents. The base Imperium board,
House Hagal opponents, six-player teams, Rise of Ix and Immortality are outside
this ruleset.

## Set up the table

The host adds computer seats or invites other players. Human seats use separate
devices so hands and intrigue cards stay private. Each computer starts
in local mode. Choose the external model explicitly for any seat that should
use it. The host must configure a key before starting with an external seat.

| Lobby option | Effect |
| --- | --- |
| CHOAM (`choam`) | Opens the public contracts and adds contract-dependent cards. |
| Bloodlines (`bloodlines`) | Adds commanders, skills, and eligible leaders and cards. |
| Technology (`technology`) | Requires Bloodlines and opens three technology stacks. Removing Bloodlines clears this option. |

All modules start off. A card enters the pool only when every module it requires
is enabled. Guests see the host's choices. Starting locks the options for the
match. A rematch keeps the seats and options and deals again with a new seed.

## Play

1. Choose a leader. Select a card image to inspect the effect used at this table.
2. On an agent turn, open a hand card to see legal destinations, or select a
   location to see playable cards, occupied posts and costs. Choose the exact
   action to commit, including any spy recall or alternative payment.
3. Use **Actions** for pending choices such as influence, deployments, purchases
   and optional abilities. Finish the turn when the offered choices are resolved.
   Reveal the remaining hand to spend persuasion, then finish the reveal.
4. Open **Market** for the row, reserve and available expansion items. Select
   a seat for its resources, influence, possessions and discarded cards.
   **Combat** shows strength and this round's prizes. **Log** opens the shared
   battle history and chat. Activate controls with Enter or Space and close an
   inspection with Escape.
5. Seats with participating units respond to combat in turn. Complete the round
   before checking for ten points or an empty conflict deck. Each player can
   resolve endgame intrigues before final ranking.

## Rules and information boundaries

The host validates the seat, action type, choice index and step against the
current legal list. The interface and both computer modes use that same list.
An action advances the state through queued choices. The host retains the full
state, deck order and shuffle seed. Each player sees public information, their
own hand and intrigues, and their available choices. Shared events must contain
only public information. The same boundary applies to reconnects.

The [external seat](../../src/features/play/ai/DeepSeekDuneSeat.ts) sends a
decision summary, the acting computer's private information and recent public
history to DeepSeek. It requests a single legal index. A forced move needs no
model call. Invalid output gets a retry. A failed or timed-out request falls
back to the local policy for that decision. The host's key stays outside the
game configuration, seat projections and battle history.

## Adaptation and artwork

The [project rules](../../content/games/dune-imperium-uprising/en/rules.md),
[Bloodlines notes](../../content/games/dune-imperium-bloodlines/en/rules.md)
and [card reference](../../content/games/dune-imperium/rankings.json) inform
the implementation. The [existing English images](../../public/images/tier-lists/dune-imperium/)
are visual references. The bilingual descriptions in the inspector and legal
action labels specify the effects used here. The [desert backdrop, districts and
starter illustrations](../../public/images/game-engine/dune-imperium/) are original
artwork for the adaptation.

Locations are grouped by access type. Lettered posts connect spaces in a
schematic map. The plugin defines its own deck counts, conflict names and
prizes. Leaders with personal boards, tracks or private decks use simplified effects.
The public contract pool excludes private contracts and Ix starters. Card
effects, timings and conditions are encoded in the plugin catalog. Ranking
commentary and printed image text do not drive resolution.

## Verification

To run 100 deterministic games for each of the six valid module combinations
at both player counts, use the full simulation suite.

```sh
DUNE_SWEEP=full npm run test:game-engine -- src/game-engine/plugins/dune-imperium/tests/match.test.ts
```

Run `npm run test:game-engine`, `npm run lint` and `npm run build`. Check
the two languages, legal and stale actions, setup combinations, model fallback,
per-seat privacy, combat awards and complete games with a fixed seed. Verify
the dock, hand scrolling, card inspection and log on desktop and both phone
orientations. Use `npm run test:mobile` and `npm run test:network` for shared
shell and room regressions.
