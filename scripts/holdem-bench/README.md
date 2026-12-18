# 德州扑克本地策略验收

运行前安装仓库已有依赖，并确保本地 Git 有提交 `0e07dda02cf67388fa49e54051ae7786ecddb025`。脚本使用 Node 22、Git 和 tar。它在临时目录解包旧策略、牌力评估、河牌求解、翻前表和随机数依赖。旧版和新版共用当前规则和可见视图。运行游戏无需 Git 或评测脚本。

## 复测

从仓库根目录运行。参数依次为对手池、人数、独立牌序组数、每场手数上限、牌序标签、策略模式、工作线程数。开发使用 `dev`，复核已交付结果使用下列标签。后续调参应另留独立标签。

```sh
node scripts/holdem-bench/run.mjs direct 6 160 32 audit-v1 off,actions,full 7
node scripts/holdem-bench/run.mjs direct 2 128 32 audit-v1 full 7
node scripts/holdem-bench/run.mjs direct 9 64 32 audit-v1 full 7
node scripts/holdem-bench/run.mjs cash 6 32 32 audit-v1 old,off,full 7
for style in tight loose pressure switch; do
  node scripts/holdem-bench/run.mjs "$style" 6 44 48 audit-v1 old,off,actions,full 7
done
node scripts/holdem-bench/run.mjs direct 2 480 32 replication full 4
node scripts/holdem-bench/run.mjs cash 6 128 32 replication old,full 5
```

- `old` 使用旧版策略。新版的 `off` 只读本手公开行动，`actions` 增加本场历史，`full` 另用已公开亮牌做小幅校准。
- `direct` 每手恢复 100 BB。每场只替换一个座位，其余全部使用旧版。每组按人数轮换测试座位，各场独立记忆。全部旧版在相同牌序和全轮座下的净收益合计为零。
- `cash` 调用正式续局规则，携带余额、轮庄和淘汰。测试座位出局或只剩一名有余额的玩家时提前结束，保留该场结果。出局后牌序不再按手配对。
- `tight`、`loose`、`pressure` 是用于压力测试的偏紧、偏松和高压脚本。`switch` 在后半场从偏紧变为偏松。脚本只看自身视图，按手、座位和个人行动次序复用随机流。它们的绝对收益不能外推到真人牌桌。
- 每次行动均校验合法性和总额守恒。计算异常或非法行动使测试失败。`conflicts` 记录抽牌冲突后使用条件抽样的次数。

## 读数

每行是一个 JSON 对象。`net` 给出平均值与按组计算的近似 95% 置信区间。每组包含同一牌序的全部轮座和跨手学习过程，使用组均值的标准误乘 1.96。模式差值先按组配对再计算区间。固定桌的单位是 BB/100，连续对局是 BB/场。多项探索性比较未做多重校正。

`early` 和 `late` 是前后半场。`out` 在连续对局表示出局率，`players` 为实际每手平均人数。`highCardBets` 分四段记录高牌主动下注数与可下注机会数，只作行为观察。`routine` 是未面对加注的翻前决策，其余归入 `complex`。耗时包含排队和让出线程的时间，排除牌桌等待动画。按中位、P95、最大值列出毫秒数。设置 `HOLDEM_TIMING=1` 可从标准错误流取得超过 50 或 300 毫秒目标的复测位置。

## 浏览器检查

运行 `npm run build`，启动 `node scripts/preview-static.mjs`，再从另一个终端执行 `node scripts/holdem-bench/browser.mjs`。脚本加载大厅后断网，在 Chromium 桌面和 Pixel 7 模拟环境各测一手六人桌和九人桌。它记录首轮连续 AI 行动的实际间隔、动画帧间隔、长任务和采样到的页面 JS 堆峰值。此测量不能代表物理手机性能。测量时宜单独运行，避免并行模拟占用 CPU。
