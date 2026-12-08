# The Game Shelf

> [English version](README-en.md)

静态导出的中英双语桌游规则站：[st2eam.github.io/boardgames](https://st2eam.github.io/boardgames/)。无 CMS、无 API routes、无运行时 Node；内容以文件为源，构建时生成静态页，部署在 GitHub Pages（`basePath: /boardgames`）。

规模（`content/games/`，可用 `node scripts/print-project-stats.mjs` 核对）：**76** 款游戏（含扩展/变体）、单 Markdown 交互规则、**4** 记分器、**5** 训练器、**1** 番符计算器、**8** 款 BBGE 对局。

## Features

- **File-based content.** 每款游戏一个目录：`meta.json`、`en|zh/rules.md`，以及可选的 `score.json` / `trainer.json` / `calculator.json` / `play.json`。规则 Markdown 同时保存完整正文和 TAB、侧边栏、分支决策结构。
- **双平面数据。** SSG 经 `GameRepository` / `GameFactory` 读 `content/`；客户端（对话、封面）只 fetch 构建产物 `public/data/`。后者不可手改。
- **交互规则。** 每份 Markdown 用显式 `rule-section`、`rule-ui`、`rule-item`、`rule-choices` 注释声明 TAB、主题侧边栏和真正的分支决策；默认进入交互指南，也可切换完整规则。
- **记分器准入。** 仅多人跨回合累计（CABO、海盐折纸、6 nimmt!、Just Wild）。终局分类加总不做；默认不写 `score.json`。见 [`docs/score-system.md`](docs/score-system.md)。
- **训练 / 计算。** 麻将听牌、21 点基本策略、德州翻前、围棋死活；日麻番符计算器。领域逻辑在 `src/lib/<domain>/`，UI 经 registry 挂载。
- **BBGE 对局。** 房主浏览器主持对局，支持 PeerJS 公网邀请和局域网邀请；情书、德州、6 nimmt!、围棋、CABO、UNO、TRIO、拉密。邀请联机使用 revision 快照、动作确认与刷新恢复；设计稿在 [`docs/games/`](docs/games/)，联机规范在 [`docs/bbge-networking.md`](docs/bbge-networking.md)，运行时在 `bbge/`。
- **客户端 LLM。** 浏览器直连 DeepSeek Anthropic Messages API；工具上下文来自站内 Markdown（`games-meta.json` + `rules/<slug>.json`），并可用服务端 `web_search`。Key 与历史存 IndexedDB（`idb-keyval`）。
- **Catalog。** next-intl `[locale]` 路由（无 middleware）；系列用 `family` 堆叠；分类 / 标签 / 人数筛选。
- **静态托管约束。** PWA：HTML 与 `/data/` network-first。封面走 `cover-manifest.json`，缺图占位、不探测多后缀，避免 404。规则可导出 PDF / Markdown。

## Stack

| 层 | 选择 | 约束 |
|----|------|------|
| App | Next.js 16.2 App Router | `output: "export"`，`trailingSlash`，无 SSR / API |
| UI | Tailwind v4 | token 在 [`src/app/globals.css`](src/app/globals.css)；不上 Antd / Less |
| i18n | next-intl | 静态导出不能用 middleware；`[locale]` 目录路由 |
| 规则渲染 | react-markdown + remark-gfm | RSC，规则页无客户端 JS |
| 内容 | `content/games/` | 无 axios / Zustand；状态在 feature 内 |
| 对局 | `bbge/` + PeerJS / WebSocket | 与 `features/` 分离 |
| 部署 | GitHub Actions → Pages | [`deploy.yml`](.github/workflows/deploy.yml) |

分层与红线：[`docs/architecture.md`](docs/architecture.md)。ADR：[001](docs/decisions/ADR-001-next-static-export.md) 静态导出、[002](docs/decisions/ADR-002-keep-tailwind-not-antd.md) Tailwind、[003](docs/decisions/ADR-003-content-repository-no-axios.md) Repository。

## Build

```
content/games ──► GameRepository / GameFactory ──► app/[locale] ──► features
       │
       └──► prebuild (generate-game-data) ──► public/data ──► client fetch
```

| Hook | Script | 产物 |
|------|--------|------|
| `prebuild` | `generate-game-data.mjs` | `games-meta.json`、`rules/<slug>.json`、`cover-manifest.json` |
| `build` | `next build` | `out/` |
| `postbuild` | `generate-sw-precache.mjs`、`generate-seo.mjs` | SW precache、sitemap |

源码分层：页面 `src/app/[locale]/`（Server Components），UI `src/features/`，布局 `src/shared/layout/`。

## Local

Node.js >= 22。

```bash
npm install
npm run dev     # Turbopack
npm run build   # 静态导出到 out/
```

`main` 推送后由 Actions 发布到 `/boardgames/`。

## 局域网联机

在同一网络中的一台电脑先构建，再启动局域网服务。

```bash
npm run build
npm run preview:lan
```

1. 房主用浏览器打开终端输出的局域网地址，例如 `http://192.168.1.20:3000/boardgames/zh/`。如果列出多个地址，选择与其他玩家处于同一网络的地址。
2. 进入支持对局的游戏并点击「开始游戏」。邀请就绪后将链接发给同一 Wi-Fi 或有线网络里的玩家。房主和访客都可以用电脑或手机浏览器。
3. 等玩家出现在大厅后开局。访客刷新原页面可恢复座位。保持房主页面和局域网服务运行。

构建完成后，局域网真人对局可在断开外网时运行。如果其他设备连不上，确认系统防火墙允许访问该端口，且 Wi-Fi 未隔离设备。`PREVIEW_PORT=3100 npm run preview:lan` 可更换端口。

在已发布的网站上照常分享公网邀请链接。两条链路的浏览器回归测试可在构建后通过 `npm run test:network` 运行。

## Docs

| 文档 | 用途 |
|------|------|
| [`docs/architecture.md`](docs/architecture.md) | 分层、双平面、红线 |
| [`docs/development-guide.md`](docs/development-guide.md) | 改动方式 |
| [`docs/rules-guide-system.md`](docs/rules-guide-system.md) | 单 Markdown 交互规则协议 |
| [`docs/rule-writing-style.md`](docs/rule-writing-style.md) | 双语规则与交互标记写法 |
| [`AGENTS.md`](AGENTS.md) | Agent 入口 / skill 路由 |
| [`.agents/skills/add-game`](.agents/skills/add-game/SKILL.md) | 新增游戏 |
| [`docs/score-system.md`](docs/score-system.md) | 记分器准入（默认跳过） |
| [`docs/games/`](docs/games/) | BBGE 对局设计 |
| [`docs/decisions/`](docs/decisions/) | ADR |
