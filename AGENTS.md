<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Agent entry

Read **[`docs/architecture.md`](docs/architecture.md)** before changing structure. Use the workflow and project skills that match the task.

## Workflow skills

| Task | Required workflow | Upstream |
|------|-------------------|----------|
| Web development involving HTML, CSS, browser APIs, or client-side JavaScript | Start with the [local `modern-web-guidance` skill](.agents/skills/modern-web-guidance/SKILL.md). Search for the relevant web platform patterns and retrieve the matching guidance before implementing them. | [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) |
| UI design, redesign, or visual review | Use the [local `impeccable` skill](.agents/skills/impeccable/SKILL.md) for design direction and review. Apply the project's [component conventions](.agents/skills/component-development/SKILL.md) and reuse its Tailwind tokens and shared components. | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) |
| Polishing existing Chinese prose in rules, docs, or interface copy | Use the installed `humanizer-zh` skill, or read the upstream [`SKILL.md`](https://github.com/op7418/Humanizer-zh/blob/main/SKILL.md) if it is unavailable locally. Preserve facts, game terminology, rule conditions, and the author's tone. Keep rule directives and link targets intact when polishing prose. | [op7418/Humanizer-zh](https://github.com/op7418/Humanizer-zh) |

When a task includes both UI design and implementation, use Impeccable for design decisions and Modern Web Guidance before implementing web platform behavior. Check changed layouts and interactions at mobile and desktop widths, including keyboard access and visible focus where applicable.

## Project skills

| Task | Read |
|------|------|
| Add/edit a route | [`.agents/skills/page-development`](.agents/skills/page-development/SKILL.md) |
| UI / layout / tokens | [`.agents/skills/component-development`](.agents/skills/component-development/SKILL.md) |
| Unified rules + inline interactions | [`.agents/skills/hybrid-interactive-rules`](.agents/skills/hybrid-interactive-rules/SKILL.md) |
| New game content | [`.agents/skills/add-game`](.agents/skills/add-game/SKILL.md) |
| Score tracker | [`.agents/skills/add-score-tracker`](.agents/skills/add-score-tracker/SKILL.md) — default skip |
| Trainer | [`.agents/skills/add-trainer`](.agents/skills/add-trainer/SKILL.md) |
| BBGE play | [`.agents/skills/browser-board-game-engine`](.agents/skills/browser-board-game-engine/SKILL.md) |
| Verify code or game content changes | [`.agents/skills/testing`](.agents/skills/testing/SKILL.md) |

The stack is **Next.js static export + Tailwind**. Follow the [architecture decisions](docs/decisions/) for stack constraints and see [`CLAUDE.md`](CLAUDE.md) for daily commands. Edit source content in `content/games/` and let the build regenerate `public/data/`. When polishing bilingual rules, verify that the two versions agree on mechanics, numbers, and exceptions.

After verification passes, follow the [verify-then-push workflow](.cursor/rules/verify-then-push.mdc).
