# 《工业革命：伯明翰》教程版面

适用版本为 2018 年基础游戏。中英文规则正文是核对行动条件、数字和步骤的依据。三张规则图可在站内放大，两份一图流 SVG 可直接编辑和导出。

| 交付 | 文件 |
| --- | --- |
| 玩家回合、网络与连通、资源 | [turn-flow.svg](../../public/images/rules/brass-birmingham/turn-flow.svg)、[network.svg](../../public/images/rules/brass-birmingham/network.svg)、[resources.svg](../../public/images/rules/brass-birmingham/resources.svg) |
| 简体中文 | [SVG 源稿](../../public/images/rules/brass-birmingham/quickstart-guide.svg) · [PNG 分享图](../../public/images/rules/brass-birmingham/quickstart-guide.png) |
| English | [Editable SVG](../../public/images/rules/brass-birmingham/quickstart-guide-en.svg) · [Shareable PNG](../../public/images/rules/brass-birmingham/quickstart-guide-en.png) |
| 规则出处 | [中文](../../content/games/brass-birmingham/zh/rules.md) · [English](../../content/games/brass-birmingham/en/rules.md) |

## 版面与样式

- Impeccable 的 Read 模式把阅读顺序放在首位。顶部交代目标和两时代，随后依次进入准备、回合、六种行动、网络与资源、翻面收入、时代结算和平手。
- 一图流为 768 单位宽的单列版面，左右留 44 单位，正文 28 单位，行距 40 单位。标题 59–62、章节头 40、主题名 31。英文版随文字增长向下延伸。
- 暖纸色 `#FAF7EE` 配深棕正文 `#3E2723`，深琥珀 `#79561A` 用于步骤和强调，深青 `#35605D` 标出铁路和对手路径。路径归属同时用实线、虚线和标签区分。
- 三张规则 SVG 使用 `720 × 320` 画布。回合例外接近标题，网络图把两种判定放在同一场景，资源条件按行对齐。两种语言交替标注，图中示例用简化对象表达规则。
- 实现采用 Impeccable 的布局与排版原则，包含可见焦点、窄屏重排、明确选中态和分批视觉验收。分享图从文字可编辑的源稿直接导出，站内另有连续的 Markdown 正文。

## 导出分享图

在 Chrome 中使用 768 CSS 像素宽度和 2 倍设备像素比，打开 SVG 原文件并截取整个根元素。建议使用 Hiragino Sans GB，或安装源稿中指定的 Noto Sans SC。英文分享图使用同名加 `-en` 的 PNG，两个语言的插图顺序一致。先检查替换字体后的行宽，再导出。两张 PNG 的实际宽度均为 1536 像素。

在仓库根目录运行以下命令可重导出两份源稿。

```bash
node --input-type=module <<'JS'
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    viewport: { width: 768, height: 6800 },
    deviceScaleFactor: 2,
  });
  for (const name of ['quickstart-guide', 'quickstart-guide-en']) {
    const file = resolve('public/images/rules/brass-birmingham', name);
    await page.goto(pathToFileURL(file + '.svg').href);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('svg').screenshot({ path: file + '.png' });
  }
} finally {
  await browser.close();
}
JS
```
