# Azul Rules

<!-- rule-section: overview -->
## Overview

Azul is a tile-drafting game by Michael Kiesling for **2–4 players** and takes about **30–45 minutes**. Each round, draft tiles from factory displays or the center, fill pattern lines, and transfer tiles to your wall for points.

<!-- rule-section: objective -->
### Game objective

Decorate the walls of the Royal Palace of Évora. Place new tiles next to ones already on your wall, build toward end-game bonuses, and keep tiles off your floor line. The highest final score wins.

<!-- rule-section: components -->
## Components

- 100 tiles, 20 in each of 5 colors
- 4 player boards and 4 scoring markers
- 9 factory displays, 1 starting player marker, 1 cloth bag, and 1 rulebook

The left side of your board has pattern lines that hold **1 to 5** tiles. The **5 × 5** wall is on the right. The score track is at the top and the 7-space floor line is at the bottom.

<!-- rule-section: setup -->
## Setup

<!-- rule-ui: sidebar default=setup-board -->
1. <!-- rule-item: setup-board -->
   **Set out player boards**

   Give each player 1 board. Everyone uses the colored wall and starts at **0** points. For the gray-wall variant, everyone uses the gray side instead.

2. <!-- rule-item: setup-factories -->
   **Lay out the factories**

   Make a circle of factory displays around the table center. Use **5 for 2 players, 7 for 3, or 9 for 4**. Return unused boards, scoring markers, and displays to the box.

3. <!-- rule-item: setup-bag -->
   **Fill the bag and displays**

   Put all 100 tiles in the bag. Whoever last visited Portugal takes the starting player marker and randomly draws **4 tiles** for each display.

<!-- rule-ui: tabs default=draft -->
<!-- rule-section: rounds -->
## The round

Draft until the table is empty, then tile your wall and score. If the end condition was not met, refill the displays for the next round.

<!-- rule-section: draft -->
### Draft tiles

The starting player puts the marker in the center and takes the first turn. Turns continue clockwise. Choose **one source and one color** and take all tiles of that color from the chosen source.

![Two blue tiles are picked from the factory. Its red and yellow tiles move to the center.](/images/rules/azul/draft.svg)

- **From a factory.** Choose 1 display, take every tile of the chosen color, and push its remaining tiles into the center.
- **From the center.** Take every tile of the chosen color from the center. The first player to draft from the center this round also takes the starting player marker and puts it in the leftmost free space of their floor line.

Put the tiles you drafted in **one pattern line**, filling it from right to left. A line that already contains tiles accepts only that color. A line cannot accept a color already present in its matching wall row. Put any tiles you cannot or choose not to place into your floor line from left to right. If the floor line is full, place further tiles in the box lid without additional penalty.

Start wall-tiling once the center and every display are empty of tiles.

<!-- rule-section: wall -->
### Tile the wall and deduct penalties

Players can resolve their boards at the same time. Check your pattern lines **from top to bottom**. For each full line, transfer its rightmost tile to the matching color in the same wall row and score that tile immediately. Leave incomplete lines in place. After the transfers, put the leftover tiles from the lines you transferred from into the box lid.

![Full pattern line 3 sends its rightmost tile to the matching wall row. The other two tiles go in the box lid.](/images/rules/azul/wall.svg)

After scoring all placements, deduct the penalties for occupied floor spaces. The starting player marker also costs points if it occupies a space. Your score cannot fall below **0**. Clear the floor line into the box lid, keeping the starting player marker in front of you.

| Floor spaces (left to right) | Penalty per tile |
| --- | ---: |
| 1–2 | −1 |
| 3–5 | −2 |
| 6–7 | −3 |

<!-- rule-section: refill -->
### Prepare the next round

If someone has filled a **5-space horizontal wall row**, finish scoring the round and proceed to final scoring. Otherwise, the starting player marker's holder draws **4 tiles** for each display and takes the first turn of the next round.

When the bag empties, refill it from the box lid and continue drawing. If neither the bag nor the lid has any tiles left, start the next round with whatever is on the displays.

<!-- rule-section: adjacency -->
## Scoring adjacent tiles

Count uninterrupted horizontal and vertical runs that touch the new tile. Stop at gaps and ignore diagonals.

![The new tile completes a run of three across and two down. Counting the new tile in both runs earns five points.](/images/rules/azul/adjacency.svg)

- **No edge neighbors:** Score **1 point**.
- **A run in one direction:** Score the number of tiles in that run, including the new tile.
- **Runs in both directions:** Count each run separately and add them. The new tile counts in both runs. The diagram scores **3 + 2 = 5 points**.

<!-- rule-section: final-scoring -->
## Final scoring

When someone fills a horizontal wall row, everyone still finishes wall placement and floor penalties for the round. Then add all earned wall bonuses.

| Completed goal | Points each |
| --- | ---: |
| A horizontal row of 5 tiles | +2 |
| A vertical column of 5 tiles | +7 |
| All 5 tiles of a color on the wall | +10 |

The highest score wins. Tied players compare the number of full horizontal wall rows. If that is still tied, they share the win.

<!-- rule-section: gray-wall -->
## Gray-wall variant

Everyone flips to the gray side. A transferred tile can go in any legal empty space in the same wall row. Each color may appear only once in each row and each column. When resolving pattern lines from top to bottom, if a full line has no legal wall space, immediately send every tile in it to the floor line. All other rules apply.

<!-- rule-section: sources -->
## Sources

- [Next Move Games base-game rulebook (English, pages 2–6)](https://cdn.svc.asmodee.net/production-nextmove/uploads/sites/4/2024/06/EN-Azul-Rules-Next-Move-web.pdf)
- [BoardGameGeek game entry](https://boardgamegeek.com/boardgame/230802)
