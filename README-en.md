# The Game Shelf

> [中文版](README.md)

The Game Shelf is a bilingual board game reference with interactive rules, strategy courses, and browser-based play. [Open the live site](https://st2eam.github.io/boardgames/).

## Features

- Browse the English or Chinese catalog by category, player count, or game family.
- Read the interactive guide or switch to the complete rules. Export Markdown or print a PDF.
- Use score trackers, trainers, and the Riichi Mahjong han and fu calculator on supported game pages.
- Play supported games in your browser. Online guests can rejoin their seats by refreshing the original invite page while the host remains connected.
- Ask the DeepSeek chat assistant about the site’s rules with your own API key. The browser reads game metadata and rule JSON for its context. The key and chat history are stored in IndexedDB.

The [game index](content/games/index.json) lists **82** games, including expansions and variants. Run `node scripts/print-project-stats.mjs` for counts.

## Quick Start

Use Node.js 22 or later.

```bash
npm ci
npm run dev
```

Open [the English catalog](http://localhost:3000/boardgames/en/) or [the Chinese catalog](http://localhost:3000/boardgames/zh/). Development startup and production builds generate the public rule data, cover manifests, thumbnails, and SEO files from source.

## LAN Play

```bash
npm run build
npm run preview:lan
```

1. On the host device, open the LAN address printed by the preview server. Choose an address on the same network as the guests.
2. Open a supported game, start play, and share the invite link with guests on that network.
3. Start the match after everyone joins. Keep the preview server and host tab open for the duration.

A built LAN preview can run offline. The public site uses PeerJS invitations. See the [network protocol](docs/game-engine-networking.md) for connection and recovery details.

## Deployment

The [GitHub Pages workflow](.github/workflows/deploy.yml) publishes the static export from `out/` under `/boardgames/`. Run `npm run build` for a full build or `npm run build:cached` to reuse a matching local export. See the [build pipeline](docs/architecture.md#build-pipeline) for the generated files and deployment constraints.

## Adding a New Game

Use the [add-game skill](.agents/skills/add-game/SKILL.md) to register a game, expansion, or variant in `content/games/`. Follow the [rule writing guide](docs/rules-guide-system.md) for bilingual Markdown and interaction directives.

| Reference | Covers |
|---|---|
| [Architecture](docs/architecture.md) | Directory roles, data flow, and extension points |
| [Development guide](docs/development-guide.md) | Code and content changes |
| [Score system](docs/score-system.md) | When to add a dedicated tracker |
| [Playable game specs](docs/games/) | Game Engine plugins and table behavior |
| [Testing skill](.agents/skills/testing/SKILL.md) | Build, lint, and regression checks |
| [Agent instructions](AGENTS.md) | Project workflows and local skills |
