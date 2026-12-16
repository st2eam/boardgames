---
name: testing
description: Choose and verify checks for Game Shelf repository changes before publishing. Use for code, game content, tooling and documentation changes.
---

# Testing / verify

Use this checklist as the shared verification entry point. Combine all applicable rows. Reuse a passing result for unchanged inputs in the same task. Rerun affected checks when their inputs change.

## Baseline

Inspect `git diff --check` and the intended files. For documentation or agent guidance, check links, examples, front matter and consistency with the commands in `package.json`. Game content counts as build input, even when it is Markdown.

Always run lint and the production build before publishing repository changes.

```bash
npm run lint
npm run build
```

`build` runs `prebuild` (game data, covers and SEO) and `postbuild` (SW precache and SEO). Check the static output for new routes.

## Additional checks

| Affected area | Required checks |
|---|---|
| Rules parser or document structure | `npm run test:rules` for the parser. For game rules also run `node scripts/validate-game-content.mjs` and compare mechanics, numbers and exceptions in both locales. |
| Play, engine, plugins, `src/game-engine/`, `src/features/play/` | `npm run test:game-engine` |
| UI layout or interaction | Check the changed flow on mobile and desktop, including keyboard and visible focus. Run `npm run test:mobile` for changes affecting the mobile flows covered by Playwright. |
| LAN or public multiplayer networking | `npm run test:network` using the configured preview servers and Playwright browsers. |

## Done means

- [ ] Report failures, warnings and checks blocked by missing prerequisites. Do not claim a skipped required check passed.
- [ ] Only after applicable checks pass, follow the [publication workflow](../../../.cursor/rules/verify-then-push.mdc).

Do not skip `build` after content or route changes. Do not add a token/axios test harness.
