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

1. Inspect a leader, then confirm the choice.
2. Select a hand card to highlight destinations or start from a location to
   highlight eligible cards. Dragging a card onto a location also previews
   orders. Press Escape to cancel before submitting. Orders that recall spies show a separate
   confirmation. Committed draws cannot be undone.
3. When you send an agent, the game deducts the entry cost. Select each space,
   faction, card or contract effect in the order you want. After you reveal,
   fixed numeric effects settle immediately, while abilities and conditional effects remain choices. You can buy cards between
   effects. Deploy troops and commanders using the strength preview, or keep
   them in the garrison.
4. Open **Market** for the row, reserve and available expansion items. Select
   a seat for its resources, influence, possessions and discarded cards.
   **Combat** shows live strength, prizes and the previous settlement. **Log** opens the shared
   battle history and chat. Activate controls with Enter or Space and close an
   inspection with Escape.
5. Seats with participating units respond to combat in turn. Complete the round
   before checking for ten points or an empty conflict deck. Each player can
   resolve endgame intrigues before final ranking.

Use **View board** to put a pending decision aside, then **Resume** to return.
A dismissal never counts as passing. Revealing and purchasing each require
confirmation. The host offers **Undo** only for the latest reversible decision.
This excludes changes to hidden cards, new information, randomness, priority
transfers and turn or round transitions. Restoring a checkpoint advances the
step counter and appends a public undo event. No previous state is projected
or offered to the computer seats.

See the [interaction checks and location artwork](dune-imperium-interactions.zh.md).

## Rules and information boundaries

The host validates the seat, action type, choice index and step against the
current legal list. The interface and both computer modes use that same list.
An action advances the state through queued choices. The host retains the full
state, deck order and shuffle seed. The host checks the game version on join
and reconnect before handing over a seat. Each player sees public information, their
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
action labels specify the effects used here. The [seven supplied starter faces](../../public/images/game-engine/dune-imperium/starter-cards/)
are used for all ten starting cards. The original desert backdrop remains.

The base board uses 22 locations, 13 observation posts and 24 connections.
Drafting Esmar Tuek adds [Tuek’s Sietch](../../public/images/game-engine/dune-imperium/tueks-sietch.png)
as a combat Maker space with no linked spy post. All seats may visit. Choose
one spice or one draw, then collect any accumulated spice. Esmar gains one
Solari for visiting or one intrigue when a rival visits. His Signet may add
spice before collecting the pile or afterwards, as explained on page 12 of the
[Bloodlines rulebook](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_BLOODLINES_Rulebook.pdf#page=12).

The board shows the illustration or emblem from each of the [22 supplied tiles](../../public/images/game-engine/dune-imperium/locations/).
The table calculates costs and rewards for the current game. Bloodlines games also show the Sardaukar commander locations, public skills and technology stacks in the map supply panel. Select **View tile**
during dispatch to inspect the full printed space. Closing it returns to the
dispatch choices. Spaces you cannot visit open their details directly.

The base decks have 65
Imperium and 40 Intrigue cards. With all three options enabled they have
101 and 62 respectively. Physical copies share a card definition. Purchases
address an exact slot, including the discounted cards set aside by Manipulate.

### Piter De Vries

Drafting Piter shuffles a separate supply of [12 Twisted Intrigues](../../src/game-engine/plugins/dune-imperium/twistedIntrigues.ts).
At the start of each round he draws one before anyone takes a turn. This
does not activate Suspensor Suits. The resulting hand counts toward theft.
A player who steals or receives one of these cards can play it normally.
Played and exchanged Twisted Intrigues stay out of the public draw pile.

The [Russian reference](https://dune-imperium.ru/piter-de-vriz/) and
[English faces](https://dunecardshub.com/cards/481/bloodlines-twisted-intrigue-controlled)
provide the effects. The table reuses the local leader illustration and
shows bilingual action choices. Nine cards are plots, two are combat cards,
and Controlled has a separate option in each phase. The host offers exact
troop payments, including commanders. Only Shrewd restricts losses to the
conflict. The host keeps the inspected top card and the identity of gifted
intrigues out of public events.

### Steersman Y’rkoon

The [source notes and ten card references](dune-imperium-navigation.zh.md)
use the numbers in the gallery filenames. The rules text and effects live in
[navigationCards.ts](../../src/game-engine/plugins/dune-imperium/navigationCards.ts)
and [navigation.ts](../../src/game-engine/plugins/dune-imperium/navigation.ts).
Only the active seat receives the five candidates. The player may undo picks
before locking four slots. Confirming discards the unchosen card and continues
the leader draft. Open the player panel to review the remaining course.
[Bloodlines, page 12](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_BLOODLINES_Rulebook.pdf#page=12)
allows repeated triggers after losing and recovering influence.

### CHOAM and card verification

The [physical reference with all 20 contract fronts](dune-imperium-contracts.zh.md)
shows two copies each of Espionage for 3 Solari and Harvest 3+ for 3 Solari.
The remaining 16 designs have one copy each. Drafting Shaddam moves both
Sardaukar tokens from the supply to his exclusive options, including any
already face up. Bloodlines adds eight tokens. Ix starters remain separate.

[Contract tests](../../src/game-engine/plugins/dune-imperium/tests/contracts.test.ts)
check timing, copies and the physical supply. [Commander tests](../../src/game-engine/plugins/dune-imperium/tests/commanderTiming.test.ts)
cover retreat, loss, delayed recruits and the shared two-unit limit from
[Bloodlines pp. 4–5](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_BLOODLINES_Rulebook.pdf#page=4).
[Imperium tests](../../src/game-engine/plugins/dune-imperium/tests/imperiumEffects.test.ts)
exercise each of the 80 faces in both resolution modes, including cards
without Agent icons. Individual positions check costs, conditions and timing.
A legal path through each card does not establish equivalence for every
possible combination.

## Verification

The full simulation suite runs 100 deterministic games per module combination
at each player count. Half exercise automatic resolution and half request
individual effects. Six configurations and two seat counts give 1,200 games.

```sh
DUNE_SWEEP=full npm run test:game-engine -- src/game-engine/plugins/dune-imperium/tests/match.test.ts
```

Run `npm run test:game-engine`, `npm run lint` and `npm run build`. Check
the two languages, legal and stale actions, setup combinations, model fallback,
per-seat privacy, combat awards and complete games with a fixed seed. Verify
the dock, hand scrolling, card inspection and log on desktop and both phone
orientations. Use `npm run test:mobile` and `npm run test:network` for shared
shell and room regressions.
