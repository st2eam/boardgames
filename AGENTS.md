<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Agent entry

Read **[`docs/architecture.md`](docs/architecture.md)** before changing structure. Use the workflow and project skills that match the task.

Use the project paths below when a personal skill has the same name. Consult the bundled Next.js guide for code involving Next.js. A copy-only edit, a file rename or a standalone tooling script needs no framework or browser lookup unless it affects rendering or browser behavior.

## Workflow skills

| Task | Required workflow | Upstream |
|------|-------------------|----------|
| Web development involving HTML, CSS, browser APIs, or client-side JavaScript | Start with the [local `modern-web-guidance` skill](.agents/skills/modern-web-guidance/SKILL.md). Search for the relevant web platform patterns and retrieve the matching guidance before implementing them. | [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) |
| UI design, redesign, or visual review | Use the [local `impeccable` skill](.agents/skills/impeccable/SKILL.md) for design direction and review. Apply the project's [component conventions](.agents/skills/component-development/SKILL.md) and reuse its Tailwind tokens and shared components. | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) |
| Polishing existing Chinese prose in rules, docs, or interface copy | Use the [local `humanizer-zh` skill](.agents/skills/humanizer-zh/SKILL.md). Preserve facts, game terminology, rule conditions, and the author's tone. Keep rule directives and link targets intact when polishing prose. | [op7418/Humanizer-zh](https://github.com/op7418/Humanizer-zh) |

For UI implementation, use the local Impeccable and component guidance for design and Modern Web Guidance for browser behavior. Reuse relevant guidance already checked for the same version and pattern in this task. Check changed layouts and interactions at mobile and desktop widths, including keyboard access and visible focus where applicable.

## Project skills

| Task | Read |
|------|------|
| Add/edit a route | [`.agents/skills/page-development`](.agents/skills/page-development/SKILL.md) |
| UI / layout / tokens | [`.agents/skills/component-development`](.agents/skills/component-development/SKILL.md) |
| Unified rules + inline interactions | [`.agents/skills/hybrid-interactive-rules`](.agents/skills/hybrid-interactive-rules/SKILL.md) |
| New game content | [`.agents/skills/add-game`](.agents/skills/add-game/SKILL.md) |
| Score tracker | [`.agents/skills/add-score-tracker`](.agents/skills/add-score-tracker/SKILL.md) — default skip |
| Trainer | [`.agents/skills/add-trainer`](.agents/skills/add-trainer/SKILL.md) |
| Game Engine play | [`.agents/skills/browser-board-game-engine`](.agents/skills/browser-board-game-engine/SKILL.md) |
| Verify repository changes | [`.agents/skills/testing`](.agents/skills/testing/SKILL.md) |

The stack is **Next.js static export + Tailwind**. Follow the [architecture decisions](docs/decisions/) for stack constraints and see [`CLAUDE.md`](CLAUDE.md) for daily commands. Edit source content in `content/games/` and let the build regenerate `public/data/`. When polishing bilingual rules, verify that the two versions agree on mechanics, numbers, and exceptions.

For repository changes, use the [verification checklist](.agents/skills/testing/SKILL.md) and [publication workflow](.cursor/rules/verify-then-push.mdc). A review, a dry run or a request to wait for confirmation authorizes no publication.
