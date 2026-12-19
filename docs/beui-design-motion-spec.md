# beUI 设计与动效规范

[视觉语言](#1-视觉语言) · [核心交互](#2-核心交互) · [动效参数](#3-动效参数) · [布局规则](#4-布局规则) · [迁移应用方案](#迁移应用方案)

采样日期为 2026-12-10。公开 Web 清单包含 205 个文档条目、243 个安装变体，其中 49 个声音条目含 1 个声音工具包。每个条目和安装变体均与当日注册表逐一对应。原生端和 Pro 使用独立目录。 [文档说明 · 公开 Web 清单](https://beui.dev/r) · [源码提取 · 安装注册表](https://beui.dev/r/registry.json)

**来源标记。**「文档说明」链接到官方文档或对应演示说明。「演示实测」用 Chromium 的 `getComputedStyle()`、`getBoundingClientRect()` 或属性状态读取，尺寸以 CSS px 计。「源码提取」链接到主题 CSS 或安装项 JSON，后者在 `files` 中包含表列源文件。秒统一换算为 ms；长度从 rem 转换时以 `1 rem = 16 px` 为基准。「本站适配值」链接到本仓库实现。

## 1. 视觉语言

| 属性 | 浅色主题 | 深色主题 | 来源 |
| --- | --- | --- | --- |
| 页面底色 | `oklch(99% 0 0)` | `#151515` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| 前景 | `oklch(15% 0 0)` | `oklch(96% 0 0)` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| 卡面、次级面、弹出面 | `oklch(97% 0 0)` | `#1C1C1C` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| 次级文字 | `oklch(50% 0 0)` | `oklch(62% 0 0)` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| 基础／强调边框 | `oklch(15% 0 0 / 0.06)` ／ `oklch(15% 0 0 / 0.12)` | `rgb(255 255 255 / 0.05)` ／ `rgb(255 255 255 / 0.10)` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| 主色／主按钮文字 | `#171717` ／ `#FAFAFA` | `#F5F5F5` ／ `#151515` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| 强调色／强调色上的文字 | `oklch(72% 0.18 195)` ／ `oklch(15% 0 0)` | `oklch(80% 0.18 195)` ／ `#151515` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| 危险／成功／警示 | `oklch(62% 0.22 25)` ／ `oklch(70% 0.18 155)` ／ `oklch(78% 0.18 75)` | 同浅色 | [源码提取 · theme.css](https://beui.dev/theme.css) |
| `glass` 底色／边框 | `oklch(99% 0 0 / 0.55)` ／ `oklch(15% 0 0 / 0.08)` | `rgb(28 28 28 / 0.55)` ／ `rgb(255 255 255 / 0.08)` | [源码提取 · theme.css](https://beui.dev/theme.css) |
| `glass-strong`／`glass-thin` 底色 | `rgb(255 255 255 / 0.70)` ／ `rgb(255 255 255 / 0.45)` | `rgb(28 28 28 / 0.60)` ／ `rgb(21 21 21 / 0.45)` | [源码提取 · theme.css](https://beui.dev/theme.css) |

| 材质与轮廓 | 量化规则 | 来源 |
| --- | --- | --- |
| `glass` | 背景模糊 `20 px`，饱和度 `160%`，边框 `1 px`。内阴影 `0 1px 0 0 rgb(255 255 255 / 0.06)`，外阴影 `0 24px 60px -24px rgb(0 0 0 / 0.45)`。 | [源码提取 · theme.css](https://beui.dev/theme.css) |
| `glass-strong`／`glass-thin` | 分别模糊 `16 px`／`12 px`，后者声明 `1 px` 边框。 | [源码提取 · theme.css](https://beui.dev/theme.css) |
| Card | `rounded-2xl` 为 `16 px`，轮廓 `1 px`，选中时投影为 `0 0 0 1px var(--primary)`。 | [源码提取 · Card](https://beui.dev/r/card.json) |
| Morphing Modal 遮罩 | 背景令牌乘以 `0.05` alpha，背景模糊 `10 px`，饱和度 `140%`；对话框最大宽 `384 px`，圆角 `16 px`。 | [源码提取 · Morphing Modal](https://beui.dev/r/morphing-modal.json) |
| Metallic Button | 边缘反射用 `105deg` 渐变，停点为 `#111111 0%`、`#737373 14%`、`#FAFAFA 26%`、`#525252 38%`、`#0A0A0A 50%`、`#A3A3A3 64%`、`#FFFFFF 75%`、`#404040 87%`、`#111111 100%`。投影 `0 8px 22px rgb(0 0 0 / 0.16)`；反光条模糊 `3 px`。 | [源码提取 · Metallic Button](https://beui.dev/r/button-metallic.json) |
| Tabs 演示底盘 | 深色底盘 `#1C1C1C`，3 个按钮底为 `rgb(0 0 0 / 0)`，选中表面由独立指示器绘制。胶囊形状来自 `9999 px` 的声明值，浏览器绘制时按盒高裁切圆角。 | [演示实测 · Tabs](https://beui.dev/components/motion/tabs) · [源码提取 · Tabs](https://beui.dev/r/tabs.json) |

## 2. 核心交互

动作列记录输入和可观察的结果。具体键值、阈值、位移和尺寸依后两节及该条源码；工具包由调用方触发。示例操作实测中，Tabs 的 `aria-selected` 在点击 Activity 后从 `true / false / false` 更新为 `false / true / false`。 [演示实测 · Tabs](https://beui.dev/components/motion/tabs)

### 通用组件

| 组件 | 触发与反馈 | 来源 |
| --- | --- | --- |
| `bookshelf` | 点书脊抽出并转到封面；方向键浏览，Escape 收回。 | [文档说明](https://beui.dev/components/motion/bookshelf.md) |
| `dropdown-menu` | 展开层级菜单，移动高亮、进入子菜单、切换勾选或单选；支持键盘操作。 | [文档说明](https://beui.dev/components/motion/dropdown-menu.md) |
| `before-after-slider` | 拖分隔线、点对比区或按方向键调整分割位置；触屏保留纵向滚动。 | [文档说明](https://beui.dev/components/motion/before-after-slider.md) |
| `timeline` | 拖动日期序列，更换焦点事件卡。 | [文档说明](https://beui.dev/components/motion/timeline.md) |
| `alert` | 反馈状态变化时更新提示文本、图标和色彩。 | [文档说明](https://beui.dev/components/motion/alert.md) |
| `collapsible` | 点触发器展开或收起同一内容区。 | [文档说明](https://beui.dev/components/motion/collapsible.md) |
| `aspect-ratio` | 容器宽度或纵横比变化时重新排布媒体。 | [文档说明](https://beui.dev/components/motion/aspect-ratio.md) |
| `arc-picker` | 滚轮、拖拽或方向键切换弧形选项，选中括号跟随。 | [文档说明](https://beui.dev/components/motion/arc-picker.md) |
| `sortable-stack` | 用手柄或键盘改序并可撤销；读屏播报位置。 | [文档说明](https://beui.dev/components/motion/sortable-stack.md) |
| `image-viewer` | 点缩略图开灯箱，滑动或键盘切图，放大后平移并可关闭。 | [文档说明](https://beui.dev/components/motion/image-viewer.md) |
| `date-range-picker` | 选择起止日期或单日，清空或套用预设；内联和弹出两种呈现。 | [文档说明](https://beui.dev/components/motion/date-range-picker.md) |
| `card` | 按压可选卡片反馈缩放，激活后更新选中态。 | [文档说明](https://beui.dev/components/motion/card.md) |
| `color-picker` | 点色块打开面板，拖动色相、饱和度、亮度、透明度，也可输入色值或使用吸管。 | [文档说明](https://beui.dev/components/motion/color-picker.md) |
| `color-selector` | 选一个色块，选中环移动；原生单选键盘行为。 | [文档说明](https://beui.dev/components/motion/color-selector.md) |
| `pagination` | 选页码、前后页或省略号跳页，选中胶囊跟随页码。 | [文档说明](https://beui.dev/components/motion/pagination.md) |
| `avatar-group` | 悬停看人名，点溢出计数展开其余头像。 | [文档说明](https://beui.dev/components/motion/avatar-group.md) |
| `breadcrumb` | 选路径回退，通过溢出菜单访问隐藏层级。 | [文档说明](https://beui.dev/components/motion/breadcrumb.md) |
| `tilt-card` | 指针移动驱动倾斜及反光，移出复位。 | [文档说明](https://beui.dev/components/motion/tilt-card.md) |
| `button` | 按压反馈；状态变体切换标签，磁吸跟随指针，金属变体显示反射。 变体：`button-metallic` 金属边缘和可暂停反射、`button-base` 按压与可选波纹、`button-stateful` 等待、成功和失败反馈、`button-magnetic` 指针牵引。 | [文档说明](https://beui.dev/components/motion/button.md) |
| `expanding-arrow-button` | 悬停展开箭头；其余变体用持续按压或滑动到阈值确认。 变体：`expanding-arrow-button` 悬停展开箭头、`hold-action-button` 按住后确认、`slide-action-button` 拖到阈值后确认。 | [文档说明](https://beui.dev/components/motion/expanding-arrow-button.md) |
| `expandable-control` | 点击展开图标对应的标签或附加操作。 | [文档说明](https://beui.dev/components/motion/expandable-control.md) |
| `adaptive-stepper` | 点加减改变步进值，数字滚动，在上下界调整操作状态。 | [文档说明](https://beui.dev/components/motion/adaptive-stepper.md) |
| `marquee` | 横向或纵向循环内容，悬停暂停。 | [文档说明](https://beui.dev/components/motion/marquee.md) |
| `tabs` | 点击或按键选择标签，指示器移动；可用胶囊、分段或底线。 | [文档说明](https://beui.dev/components/motion/tabs.md) |
| `switch` | 触发后滑块切换开关两端，更新可访问状态。 | [文档说明](https://beui.dev/components/motion/switch.md) |
| `input` | 录入文字，校验失败提示错误，成功绘制勾选。 | [文档说明](https://beui.dev/components/motion/input.md) |
| `select` | 展开列表并用指针或键盘选值，形变版让触发器过渡为面板。 变体：`select` 触发器内展开、`select-morph` 触发器形变为面板。 | [文档说明](https://beui.dev/components/motion/select.md) |
| `combobox` | 输入过滤分组选项，方向键移动候选，确认选值。 | [文档说明](https://beui.dev/components/motion/combobox.md) |
| `multi-select` | 搜索并切换多个候选，通过标签移除已选值。 | [文档说明](https://beui.dev/components/motion/multi-select.md) |
| `checkbox` | 切换未选和选中；可配置不确定态，绘制勾线。 | [文档说明](https://beui.dev/components/motion/checkbox.md) |
| `radio` | 在一组选项间切换唯一选中值，高亮点跟随。 | [文档说明](https://beui.dev/components/motion/radio.md) |
| `bottom-sheet` | 打开底部面板，拖动到吸附点或拖出关闭。 | [文档说明](https://beui.dev/components/motion/bottom-sheet.md) |
| `pull-to-refresh` | 下拉过阈值后松手刷新，等待异步结果后复位。 | [文档说明](https://beui.dev/components/motion/pull-to-refresh.md) |
| `shared-layout-bg` | 共享背景跟随悬停项，移出退场。 | [文档说明](https://beui.dev/components/motion/shared-layout-bg.md) |
| `bounce-sidebar` | 选侧栏目的地时，选中点沿弧线移动。 | [文档说明](https://beui.dev/components/motion/bounce-sidebar.md) |
| `animated-sidebar` | 展开嵌套导航，桌面折叠为图标轨道，移动端打开面板。 | [文档说明](https://beui.dev/components/motion/animated-sidebar.md) |
| `file-tree` | 方向键导航和选择，展开及收起文件夹。 | [文档说明](https://beui.dev/components/motion/file-tree.md) |
| `preview-rail` | 悬停标记显示目的地预览，点击导航。 | [文档说明](https://beui.dev/components/motion/preview-rail.md) |
| `dock` | 操作停靠栏，当前项高亮跟随。 | [文档说明](https://beui.dev/components/motion/dock.md) |
| `tooltip` | 悬停、键盘聚焦或触屏显示提示，退出触发范围后关闭。 | [文档说明](https://beui.dev/components/motion/tooltip.md) |
| `context-menu` | 右键或长按打开，通过键盘导航、首字母定位、勾选和单选。 | [文档说明](https://beui.dev/components/motion/context-menu.md) |
| `popover` | 点击调出内容，离开面板或再次触发可关闭。 变体：`popover` 连接触发器和面板后淡入正文、`popover-morph` 共享布局形变。 | [文档说明](https://beui.dev/components/motion/popover.md) |
| `morphing-modal` | 打开弹层并在内部视图导航，面板高度跟随内容。 | [文档说明](https://beui.dev/components/motion/morphing-modal.md) |
| `center-morph-modal` | 从面板中心展开，从面板内关闭后沿同路径收回。 | [文档说明](https://beui.dev/components/motion/center-morph-modal.md) |
| `text-animation` | 文本出现、更新或加载时改变字符显示次序与位置。 变体：`text-scramble` 走字替换、`chromatic-text-reveal` 通道错位揭示、`text-reveal` 逐段揭示、`text-shimmer` 扫光、`text-cascade` 逐字符切换。 | [文档说明](https://beui.dev/components/motion/text-animation.md) |
| `number` | 数值变化时递增、滚动或逐位替换。 变体：`digit-swap` 固定数槽切换、`number-ticker` 滚动数字、`animated-number` 数值插值。 | [文档说明](https://beui.dev/components/motion/number.md) |
| `animated-badge` | 状态变化更新图标，部分状态循环反馈。 | [文档说明](https://beui.dev/components/motion/animated-badge.md) |
| `action-swap` | 状态变化时逐字、模糊或翻滚交换图标和文字。 变体：`action-swap-cascade` 逐字符换动作、`action-swap-blur` 模糊交换、`action-swap-roll` 滚动交换。 | [文档说明](https://beui.dev/components/motion/action-swap.md) |
| `animated-toast-stack` | 推送时出现通知，悬停看堆叠列表，滑动移除一条。 | [文档说明](https://beui.dev/components/motion/animated-toast-stack.md) |
| `theme-toggle` | 切换主题后以圆、矩形或百叶遮罩揭示新主题。 | [文档说明](https://beui.dev/components/motion/theme-toggle.md) |
| `wave-reveal` | 从按压位置推出波形遮罩并切换画面。 | [文档说明](https://beui.dev/components/motion/wave-reveal.md) |
| `qr-code` | 按选定入口绘制二维码点阵和定位眼。 | [文档说明](https://beui.dev/components/motion/qr-code.md) |
| `bouncy-accordion` | 展开一行时关闭原展开项并移动相邻行。 | [文档说明](https://beui.dev/components/motion/bouncy-accordion.md) |
| `drawer` | 呼出左侧或右侧面板，锁定背景滚动，Escape 关闭。 | [文档说明](https://beui.dev/components/motion/drawer.md) |
| `scroll-animation` | 滚动更新进度，也可触发视差、揭示或定位到锚点。 变体：`smooth-scroll` 用 Lenis 接管平滑滚动、`scroll-progress` 读取滚动进度、`parallax` 滚动改变视差、`scroll-to` 激活后定位到目标、`scroll-reveal` 到达可见阈值后出现。 | [文档说明](https://beui.dev/components/motion/scroll-animation.md) |
| `range-slider` | 拖滑块或用方向键步进，松手吸附刻度。 变体：`range-slider-inline` 内联刻度选择、`range-slider` 按固定步长拖动、`range-slider-fluid` 连续跟随滑块、`range-slider-wave` 拖动改变波形、`range-slider-bubble` 用浮泡显示数值、`range-slider-ruler` 在标尺上选值。 | [文档说明](https://beui.dev/components/motion/range-slider.md) |
| `wheel-picker` | 滚轮、拖动或方向键改变条目，停止后吸附。 | [文档说明](https://beui.dev/components/motion/wheel-picker.md) |
| `table` | 列排序、选行、调整列宽和顺序；扩展变体支持编辑或异步。 变体：`table` 查看、列操作和选行、`table-editable` 编辑后提交单元格、`table-async` 异步加载和状态反馈。 | [文档说明](https://beui.dev/components/motion/table.md) |
| `shader-background` | 切换着色器变体；减少动态效果时冻结动态变体。 | [文档说明](https://beui.dev/components/motion/shader-background.md) |
| `cylinder-carousel` | 拖入、滚动或方向键推动圆柱，结束后吸附到卡片。 | [文档说明](https://beui.dev/components/motion/cylinder-carousel.md) |
| `loader` | 加载期间呈现指定变体，百分比变体读取传入进度。 | [文档说明](https://beui.dev/components/motion/loader.md) |

### 图表

| 组件 | 触发与反馈 | 来源 |
| --- | --- | --- |
| `line-chart` | 曲线跟随数据更新，指针吸附最近点并显示数值。 | [文档说明](https://beui.dev/charts/line-chart.md) |
| `bar-chart` | 数据变化时调整柱高和排序；支持并列、堆叠或横向。 | [文档说明](https://beui.dev/charts/bar-chart.md) |
| `sparkline` | 数据变化联动迷你趋势线和涨跌读数。 | [文档说明](https://beui.dev/charts/sparkline.md) |
| `sankey-chart` | 流量变化时调整阶段连接的宽度和路径。 | [文档说明](https://beui.dev/charts/sankey-chart.md) |
| `treemap` | 数据变化改变矩形面积；悬停读取数值与份额。 | [文档说明](https://beui.dev/charts/treemap.md) |
| `candlestick-chart` | 行情变化重绘蜡烛线、成交量和末价；十字线读取 OHLC。 | [文档说明](https://beui.dev/charts/candlestick-chart.md) |
| `donut-chart` | 高亮分段联动中心读数和图例。 | [文档说明](https://beui.dev/charts/donut-chart.md) |
| `volume-profile` | 更新各价位成交量分布，突出控制点和价值范围。 | [文档说明](https://beui.dev/charts/volume-profile.md) |
| `status-bar` | 移动指针到某历史区间查看状态。 | [文档说明](https://beui.dev/charts/status-bar.md) |
| `composition-chart` | 查看周期内堆叠占比，通过图例定位序列。 | [文档说明](https://beui.dev/charts/composition-chart.md) |
| `funnel-chart` | 查看各漏斗阶段数值；支持横向与纵向。 | [文档说明](https://beui.dev/charts/funnel-chart.md) |
| `liquidity-heatmap` | 在价格、时间坐标上移动指针查看流动性深度。 | [文档说明](https://beui.dev/charts/liquidity-heatmap.md) |
| `bump-chart` | 移动指针到排名点查看名次，更新数据时移动曲线。 | [文档说明](https://beui.dev/charts/bump-chart.md) |
| `order-book` | 盘口变化更新买卖深度和价差。 | [文档说明](https://beui.dev/charts/order-book.md) |
| `heat-calendar` | 选日期范围并累计活动量，各周数据决定色阶。 | [文档说明](https://beui.dev/charts/heat-calendar.md) |
| `returns-calendar` | 选择月份或年份并读取各期百分比与复合收益。 | [文档说明](https://beui.dev/charts/returns-calendar.md) |
| `price-target-fan` | 用指针或键盘定位历史日期和目标区间。 | [文档说明](https://beui.dev/charts/price-target-fan.md) |

### 游戏演示

| 组件 | 触发与反馈 | 来源 |
| --- | --- | --- |
| `crash` | 启动后倍率随时间上升，可主动兑现或按预设触发，在本轮终点结束。 变体：`crash` 纸飞机倍率曲线、`crash-balloon` 气球倍率展示、`crash-tower` 塔形倍率展示。 | [文档说明](https://beui.dev/casino/crash.md) |
| `mines` | 选格子找宝石并更新倍率，可主动兑现；点到地雷结束。 | [文档说明](https://beui.dev/casino/mines.md) |
| `plinko` | 触发落球，碰钉后分流，落槽时高亮；可并行落球。 | [文档说明](https://beui.dev/casino/plinko.md) |
| `slide-game` | 设置投入和目标后转动滚轮，减速停在本轮倍率。 | [文档说明](https://beui.dev/casino/slide-game.md) |

### 微交互

| 组件 | 触发与反馈 | 来源 |
| --- | --- | --- |
| `like-button` | 切换喜欢状态，更新计数。 | [文档说明](https://beui.dev/micro-interactions/like-button.md) |
| `bookmark-button` | 切换收藏，书签填充和标签同步更新。 | [文档说明](https://beui.dev/micro-interactions/bookmark-button.md) |
| `upvote-button` | 投票或撤销，更新箭头填色与计数。 | [文档说明](https://beui.dev/micro-interactions/upvote-button.md) |
| `copy-button` | 写入剪贴板后切换为勾和已复制文字。 | [文档说明](https://beui.dev/micro-interactions/copy-button.md) |
| `text-morph` | 文本变化时移动共同字符，添加新字符并移除旧字符。 | [文档说明](https://beui.dev/micro-interactions/text-morph.md) |
| `follow-button` | 点击后依次显示等待、确认与已关注。 | [文档说明](https://beui.dev/micro-interactions/follow-button.md) |
| `star-rating` | 选择后依次更新星星，降分时撤销超出部分。 | [文档说明](https://beui.dev/micro-interactions/star-rating.md) |
| `add-to-cart` | 首次加入后展开加减控制，改变数量。 | [文档说明](https://beui.dev/micro-interactions/add-to-cart.md) |
| `delete-button` | 先选取消或确认，确认后显示执行和结果。 | [文档说明](https://beui.dev/micro-interactions/delete-button.md) |
| `download-button` | 开始下载后在按钮内显示进度，完成后显示勾。 | [文档说明](https://beui.dev/micro-interactions/download-button.md) |
| `send-button` | 发送后显示起飞、等待、完成并回到可发送。 | [文档说明](https://beui.dev/micro-interactions/send-button.md) |
| `refresh-button` | 刷新时转动箭头，成功后显示完成。 | [文档说明](https://beui.dev/micro-interactions/refresh-button.md) |
| `message-status` | 发送中、送达、已读依次更新进度环、勾和填色。 | [文档说明](https://beui.dev/micro-interactions/message-status.md) |
| `notification-bell` | 收到通知时更新计数，标记已读后收起。 | [文档说明](https://beui.dev/micro-interactions/notification-bell.md) |
| `reaction-picker` | 打开表情盘，点选后移入触发按钮并更新计数。 | [文档说明](https://beui.dev/micro-interactions/reaction-picker.md) |
| `share-button` | 打开弧形操作项，悬停查看名称，选择后显示反馈。 | [文档说明](https://beui.dev/micro-interactions/share-button.md) |
| `mute-toggle` | 静音时收起声波并划线，取消静音恢复声波。 | [文档说明](https://beui.dev/micro-interactions/mute-toggle.md) |
| `lock-toggle` | 激活时移动锁梁并切换锁定状态，可反向解锁。 | [文档说明](https://beui.dev/micro-interactions/lock-toggle.md) |
| `poll-vote` | 点选后展示各项票数、百分比和总票数。 | [文档说明](https://beui.dev/micro-interactions/poll-vote.md) |
| `status-icon` | 在同步、成功、告警、失败之间切换轮廓和标记。 | [文档说明](https://beui.dev/micro-interactions/status-icon.md) |
| `confetti` | 完成事件从元素或传入坐标发射粒子。 | [文档说明](https://beui.dev/micro-interactions/confetti.md) |
| `click-burst` | 每次点击从坐标发射粒子。 | [文档说明](https://beui.dev/micro-interactions/click-burst.md) |
| `clap-button` | 点按或长按累计拍手，连击浮层显示增量，达到上限停止。 | [文档说明](https://beui.dev/micro-interactions/clap-button.md) |
| `password-reveal` | 切换显隐状态，替换掩码与字符，眼睛图标同步。 | [文档说明](https://beui.dev/micro-interactions/password-reveal.md) |
| `task-check` | 完成时标记复选框并添加删除线，撤销时恢复。 | [文档说明](https://beui.dev/micro-interactions/task-check.md) |
| `resend-button` | 倒计时结束可重发，更新等待和发送成功状态。 | [文档说明](https://beui.dev/micro-interactions/resend-button.md) |
| `pin-button` | 固定时旋转并落下图钉，解固定时还原。 | [文档说明](https://beui.dev/micro-interactions/pin-button.md) |
| `back-to-top` | 超过滚动阈值显示，环线反馈进度，激活后返回顶部。 | [文档说明](https://beui.dev/micro-interactions/back-to-top.md) |

### Agent 界面

| 组件 | 触发与反馈 | 来源 |
| --- | --- | --- |
| `voice-orb` | 音量输入改变光斑与轮廓，离开视口时暂停。 | [文档说明](https://beui.dev/components/agents/voice-orb.md) |
| `voice-note` | 点麦克风打开录音条，显示计时与波形，可丢弃或发送。 | [文档说明](https://beui.dev/components/agents/voice-note.md) |
| `context-meter` | 按上下文用量填环，达到阈值切换状态，点开查看组成。 | [文档说明](https://beui.dev/components/agents/context-meter.md) |
| `message-bubble` | 展开较长内容，操作气泡内的链接或按钮。 | [文档说明](https://beui.dev/components/agents/message-bubble.md) |
| `message` | 组合相邻消息，挂载时从对话尾部进入。 | [文档说明](https://beui.dev/components/agents/message.md) |
| `message-scroller` | 停在底部时跟随流式消息，离开底部后保留阅读位置。 | [文档说明](https://beui.dev/components/agents/message-scroller.md) |
| `prompt-input` | 随文本增高，选择模型或命令并提交，切换发送和停止。 | [文档说明](https://beui.dev/components/agents/prompt-input.md) |
| `todo-list` | 展开计划列表，任务更新时改变图标与完成数。 | [文档说明](https://beui.dev/components/agents/todo-list.md) |
| `code-block` | 流式展示代码和行号，复制后反馈。 | [文档说明](https://beui.dev/components/agents/code-block.md) |
| `approval-card` | 选择单项、多项或输入自定义答案，然后提交相应步骤。 | [文档说明](https://beui.dev/components/agents/approval-card.md) |
| `file-diff` | 展开差异并跟随新增行，完成后可收起。 | [文档说明](https://beui.dev/components/agents/file-diff.md) |
| `tool-result` | 展开终端或接口执行输出，完成后折叠成摘要。 | [文档说明](https://beui.dev/components/agents/tool-result.md) |
| `streaming-response` | 流式内容完成时显示操作，来源摘要可展开。 | [文档说明](https://beui.dev/components/agents/streaming-response.md) |
| `image-generation` | 排队、预览、完成依次更新同一画布。 | [文档说明](https://beui.dev/components/agents/image-generation.md) |
| `tool-approval` | 查看操作细节，选择单次允许、记住或拒绝。 | [文档说明](https://beui.dev/components/agents/tool-approval.md) |
| `citations` | 点文内引文或展开参考来源集合。 | [文档说明](https://beui.dev/components/agents/citations.md) |
| `agent-activity` | 显示推理、搜索、工具调用或执行轨迹。 | [文档说明](https://beui.dev/components/agents/agent-activity.md) |
| `loading-states` | 等待中展示闪动标签、任务进度或循环文字。 变体：`reasoning-text` 轮换推理文案、`thinking-shimmer` 状态文字扫光、`agent-progress` 显示任务进度。 | [文档说明](https://beui.dev/components/agents/loading-states.md) |
| `ai-sidebar` | 展开目录、移动条目、内联改名，支持键盘导航。 | [文档说明](https://beui.dev/components/agents/ai-sidebar.md) |
| `chat-app` | 切换会话，浏览流式消息、计划与审批，发起新输入。 | [文档说明](https://beui.dev/components/agents/chat-app.md) |

### 区块

| 组件 | 触发与反馈 | 来源 |
| --- | --- | --- |
| `infinite-masonry` | 接近列表末尾加载下一批，按照测量高度排卡片。 | [文档说明](https://beui.dev/components/blocks/infinite-masonry.md) |
| `notification-stack` | 悬停、聚焦或点按展开多条通知，再返回摘要。 | [文档说明](https://beui.dev/components/blocks/notification-stack.md) |
| `project-folder` | 悬停或聚焦摊开文件，激活进入弹层，关闭后恢复位置。 | [文档说明](https://beui.dev/components/blocks/project-folder.md) |
| `card-folder` | 点选卡片从袋中抬起，详情和溢出操作可独立触发。 | [文档说明](https://beui.dev/components/blocks/card-folder.md) |
| `knockout-bracket` | 翻看轮次或转动对阵轮，两种形态共用赛程。 变体：`knockout-wheel` 在对阵轮查看赛程、`knockout-bracket` 逐轮查看对阵。 | [文档说明](https://beui.dev/components/blocks/knockout-bracket.md) |
| `availability-scheduler` | 切换可预约日期、增删时间段并复制时段。 | [文档说明](https://beui.dev/components/blocks/availability-scheduler.md) |
| `flight-seat-map` | 按行查看座位、选择可预订项、查看被占用状态。 | [文档说明](https://beui.dev/components/blocks/flight-seat-map.md) |
| `swap` | 选链及代币、交换兑换方向并读取报价。 | [文档说明](https://beui.dev/components/blocks/swap.md) |
| `dynamic-island` | 活动变化时调整外壳尺寸并切换内部内容。 | [文档说明](https://beui.dev/components/blocks/dynamic-island.md) |
| `command-palette` | 快捷键打开，输入模糊过滤，键盘选择执行。 | [文档说明](https://beui.dev/components/blocks/command-palette.md) |
| `morphing-search` | 点击或快捷键打开搜索层，输入更新结果。 变体：`morphing-search-chips` 展开可选筛选标签的搜索、`morphing-search` 展开搜索结果。 | [文档说明](https://beui.dev/components/blocks/morphing-search.md) |
| `expandable-action-bar` | 悬停或聚焦显示对应图标的标签。 | [文档说明](https://beui.dev/components/blocks/expandable-action-bar.md) |
| `overflow-actions` | 点击溢出项展开更多操作，再收回轨道。 | [文档说明](https://beui.dev/components/blocks/overflow-actions.md) |
| `expandable-tabs` | 切换时显示当前图标的文字，上方面板沿选择方向变化。 | [文档说明](https://beui.dev/components/blocks/expandable-tabs.md) |
| `morphing-tabs` | 拖动改变标签顺序，选择后标签扩展为内容面板。 | [文档说明](https://beui.dev/components/blocks/morphing-tabs.md) |
| `swipe-deck` | 拖卡片超过距离或速度阈值执行该方向操作，未达则回弹。 | [文档说明](https://beui.dev/components/blocks/swipe-deck.md) |
| `swipeable-list` | 在行上左划或右划露出操作，再点击执行。 | [文档说明](https://beui.dev/components/blocks/swipeable-list.md) |
| `file-upload` | 添加文件或链接，查看附件和上传进度，可重试或移除。 变体：`attachment-upload` 管理多种附件、`file-upload` 管理上传队列。 | [文档说明](https://beui.dev/components/blocks/file-upload.md) |
| `prediction-market` | 浏览市场和概率，选择结果进入买卖面板并调整金额。 变体：`prediction-market-card` 在卡上看概率和结果、`prediction-market` 切换买卖方向与金额。 | [文档说明](https://beui.dev/components/blocks/prediction-market.md) |
| `wallet-card` | 切换账户、搜索、切换余额可见性、复制地址或发起资产操作。 | [文档说明](https://beui.dev/components/blocks/wallet-card.md) |
| `otp-input` | 输入验证码后移动到下一格，显示成功或错误。 | [文档说明](https://beui.dev/components/blocks/otp-input.md) |
| `signup-form` | 字段失焦触发校验，修改后清理错误；可切换密码可见性并提交。 | [文档说明](https://beui.dev/components/blocks/signup-form.md) |
| `card-dealer` | 发牌、排序或弃牌时，在牌堆、手牌和弃牌堆之间移动。 | [文档说明](https://beui.dev/components/blocks/card-dealer.md) |
| `bloom-menu` | 点触发器，网格操作从中心向外展开。 | [文档说明](https://beui.dev/components/blocks/bloom-menu.md) |
| `feedback-widget` | 打开、输入、发送，随后显示成功或重试。 | [文档说明](https://beui.dev/components/blocks/feedback-widget.md) |
| `not-found` | 在 5 种演示形式中显示 404，可返回其他页面。 变体：`not-found-glitch` 字符扰动、`not-found-magnetic` 数字随指针偏移、`not-found-spotlight` 指针控制光斑、`not-found-stacked` 扇开卡片、`not-found-terminal` 逐步输入终端文字。 | [文档说明](https://beui.dev/components/blocks/not-found.md) |

### 声音

| 组件 | 触发与反馈 | 来源 |
| --- | --- | --- |
| `sound-kit` | 通过 SoundProvider 统一设置音量和静音。 | [文档说明](https://beui.dev/sounds/sound-kit.md) |
| `tap-sound` | 普通点按触发。 | [文档说明](https://beui.dev/sounds/tap-sound.md) |
| `press-sound` | 按下按钮触发。 | [文档说明](https://beui.dev/sounds/press-sound.md) |
| `type-sound` | 键入触发。 | [文档说明](https://beui.dev/sounds/type-sound.md) |
| `select-sound` | 选标签或菜单项触发。 | [文档说明](https://beui.dev/sounds/select-sound.md) |
| `toggle-sound` | 开启和关闭分别触发对应音型。 | [文档说明](https://beui.dev/sounds/toggle-sound.md) |
| `open-sound` | 打开菜单、弹层或对话框触发。 | [文档说明](https://beui.dev/sounds/open-sound.md) |
| `close-sound` | 关闭内容触发。 | [文档说明](https://beui.dev/sounds/close-sound.md) |
| `navigate-sound` | 切换页面、步骤或幻灯片触发。 | [文档说明](https://beui.dev/sounds/navigate-sound.md) |
| `success-sound` | 保存或完成触发，含 2 个上行音。 | [文档说明](https://beui.dev/sounds/success-sound.md) |
| `error-sound` | 失败后触发，含 2 个下行声部。 | [文档说明](https://beui.dev/sounds/error-sound.md) |
| `warning-sound` | 提醒触发，含 2 次敲击。 | [文档说明](https://beui.dev/sounds/warning-sound.md) |
| `notify-sound` | 收到消息或通知触发。 | [文档说明](https://beui.dev/sounds/notify-sound.md) |
| `copy-sound` | 复制后触发，含 2 个上行音。 | [文档说明](https://beui.dev/sounds/copy-sound.md) |
| `delete-sound` | 移除条目触发。 | [文档说明](https://beui.dev/sounds/delete-sound.md) |
| `drop-sound` | 拖放落位时触发。 | [文档说明](https://beui.dev/sounds/drop-sound.md) |
| `tick-sound` | 计数器或选择器单步变化时触发。 | [文档说明](https://beui.dev/sounds/tick-sound.md) |
| `bell-sound` | 计时结束、警报或提醒触发。 | [文档说明](https://beui.dev/sounds/bell-sound.md) |
| `bubble-sound` | 消息、反应或评论出现时触发。 | [文档说明](https://beui.dev/sounds/bubble-sound.md) |
| `burst-sound` | 奖励或升级触发，含 3 次弹响。 | [文档说明](https://beui.dev/sounds/burst-sound.md) |
| `buzz-sound` | 输入被拒绝或碰到边界时触发。 | [文档说明](https://beui.dev/sounds/buzz-sound.md) |
| `camera-sound` | 拍照时触发，含 2 段快门声。 | [文档说明](https://beui.dev/sounds/camera-sound.md) |
| `check-sound` | 勾选任务时触发。 | [文档说明](https://beui.dev/sounds/check-sound.md) |
| `chime-sound` | 达到里程碑时触发，含 3 个上行音。 | [文档说明](https://beui.dev/sounds/chime-sound.md) |
| `coin-sound` | 获得代币时触发。 | [文档说明](https://beui.dev/sounds/coin-sound.md) |
| `collapse-sound` | 收起面板或关闭抽屉时触发。 | [文档说明](https://beui.dev/sounds/collapse-sound.md) |
| `connect-sound` | 连接集成或设备时触发，含 2 个步骤。 | [文档说明](https://beui.dev/sounds/connect-sound.md) |
| `disconnect-sound` | 账户或设备断开时触发。 | [文档说明](https://beui.dev/sounds/disconnect-sound.md) |
| `dismiss-sound` | 移除通知时触发。 | [文档说明](https://beui.dev/sounds/dismiss-sound.md) |
| `dock-sound` | 停靠控件或最小化时触发。 | [文档说明](https://beui.dev/sounds/dock-sound.md) |
| `expand-sound` | 打开折叠项、卡片或底部面板时触发。 | [文档说明](https://beui.dev/sounds/expand-sound.md) |
| `heart-sound` | 点赞或收藏时触发，含 2 拍。 | [文档说明](https://beui.dev/sounds/heart-sound.md) |
| `lift-sound` | 提起或开始拖动物体时触发。 | [文档说明](https://beui.dev/sounds/lift-sound.md) |
| `lock-sound` | 锁止控件时触发。 | [文档说明](https://beui.dev/sounds/lock-sound.md) |
| `ping-sound` | 提及或实时活动到达时触发。 | [文档说明](https://beui.dev/sounds/ping-sound.md) |
| `pop-sound` | 标签、徽标或通知出现时触发。 | [文档说明](https://beui.dev/sounds/pop-sound.md) |
| `receive-sound` | 收到回复时触发，含 2 个下行音。 | [文档说明](https://beui.dev/sounds/receive-sound.md) |
| `refresh-sound` | 下拉刷新或更新列表时触发。 | [文档说明](https://beui.dev/sounds/refresh-sound.md) |
| `reveal-sound` | 显示隐藏内容或密码时触发。 | [文档说明](https://beui.dev/sounds/reveal-sound.md) |
| `send-sound` | 发送消息时触发。 | [文档说明](https://beui.dev/sounds/send-sound.md) |
| `shutter-sound` | 快门动作触发。 | [文档说明](https://beui.dev/sounds/shutter-sound.md) |
| `snap-sound` | 吸附网格或停靠位置时触发。 | [文档说明](https://beui.dev/sounds/snap-sound.md) |
| `star-sound` | 加星或收藏时触发。 | [文档说明](https://beui.dev/sounds/star-sound.md) |
| `swipe-sound` | 滑动轮播或翻页时触发。 | [文档说明](https://beui.dev/sounds/swipe-sound.md) |
| `switch-sound` | 切换控件时触发，含 2 次点击。 | [文档说明](https://beui.dev/sounds/switch-sound.md) |
| `timer-sound` | 倒计时、节拍或回合步进触发。 | [文档说明](https://beui.dev/sounds/timer-sound.md) |
| `trash-sound` | 条目移入废纸篓时触发。 | [文档说明](https://beui.dev/sounds/trash-sound.md) |
| `unlock-sound` | 解锁触发，含 2 个上行音。 | [文档说明](https://beui.dev/sounds/unlock-sound.md) |
| `whisper-sound` | 悬停提示或显示小徽标时触发。 | [文档说明](https://beui.dev/sounds/whisper-sound.md) |

## 3. 动效参数

### 共享预设

表中的刚度、阻尼、质量按 Motion 配置依次排列。组件只有实际引用该预设时才继承它。

| 预设 | 值 | 来源 |
| --- | --- | --- |
| EASE_OUT／EASE_IN／EASE_IN_OUT／EASE_DRAWER | (0.16, 1, 0.3, 1) ／ (0.55, 0, 1, 0.45) ／ (0.77, 0, 0.175, 1) ／ (0.32, 0.72, 0, 1) | [源码提取 · lib/ease.ts](https://beui.dev/r/button-base.json) |
| SPRING_PRESS／SWAP／PANEL | 500 / 30 / 0.6 ／ 460 / 30 / 0.55 ／ 420 / 40 / 0.5 | [源码提取 · lib/ease.ts](https://beui.dev/r/button-base.json) |
| SPRING_LAYOUT／MOUSE／GLIDE | 360 / 32 / 0.6 ／ 200 / 15 / 0.3 ／ 700 / 50 / 0.5 | [源码提取 · lib/ease.ts](https://beui.dev/r/button-base.json) |
| SPRING_MORPH | 时长 500 ms，弹跳系数 0.22 | [源码提取 · lib/ease.ts](https://beui.dev/r/button-base.json) |
| CSS press | 120 ms，缩放 0.97，曲线 (0.16, 1, 0.3, 1) | [源码提取 · theme.css](https://beui.dev/theme.css) |
| Tabs 默认选中移动 | 刚度 245、阻尼 36、质量 1.2；减少动态效果时为 0 ms。内容淡入 180 ms，使用 EASE_OUT。 | [源码提取 · Tabs](https://beui.dev/r/tabs.json) |
| Drawer | 入场 450 ms，退出 300 ms，均用 EASE_DRAWER；遮罩入场 250 ms，退场 200 ms，均用 EASE_OUT。 | [源码提取 · Drawer](https://beui.dev/r/drawer.json) |
| Bookshelf 与 Switch | Bookshelf 抽出 420 ms，翻转 500 ms，联动延迟 80 ms，减少动态效果后的淡入 200 ms，过渡使用 EASE_OUT。Switch 滑块按 800 / 80 / 4 运行。 | [源码提取 · Bookshelf](https://beui.dev/r/bookshelf.json) · [源码提取 · Switch](https://beui.dev/r/switch.json) |

下面按安装项列同一作用域内的数值。斜线分隔不同代码分支、状态或档位；CSS 数值包括过渡和 keyframe。需要区分入场、退场、悬停、减少动态效果和示例资源时，沿表中源码查看对应定义。阈值常量保留变量名以区分位移、进度和速度。

### 通用组件

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `bookshelf` | 抽出 420 ms；翻转 500 ms；联动延迟 80 ms；减少动态效果时淡入 200 ms，其他位移 0 ms；引用 EASE_OUT 和 SPRING_MOUSE | [源码提取](https://beui.dev/r/bookshelf.json) `components/motion/bookshelf.tsx` |
| `dropdown-menu` | 时长 0 / 100 / 120 / 150 / 200 ms；缩放 0.6 / 1 / 0.97；引用 `SPRING_PANEL`, `EASE_OUT` | [源码提取](https://beui.dev/r/dropdown-menu.json) `dropdown-menu.tsx`、`context.ts`、`item-base.tsx`、`menu-panel.tsx`、`placement.ts` |
| `before-after-slider` | 延迟 250 ms；引用 `EASE_IN_OUT`, `SPRING_GLIDE`, `SPRING_MOUSE`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/before-after-slider.json) `before-after-slider.tsx` |
| `timeline` | GLIDE_SPRING 刚度120 / 阻尼24 / 质量1；`DRAG_THRESHOLD=4` | [源码提取](https://beui.dev/r/timeline.json) `timeline.tsx` |
| `alert` | 时长 100 / 120 / 180 / 200 ms；CSS 200 ms；缩放 0.94；引用 `EASE_OUT`, `EASE_OUT_CSS`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/alert.json) `alert.tsx` |
| `collapsible` | 时长 0 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/collapsible.json) `collapsible.tsx` |
| `aspect-ratio` | 引用 `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/aspect-ratio.json) `aspect-ratio.tsx` |
| `arc-picker` | `WHEEL_SETTLE_MS=120 ms`；引用 `SPRING_GLIDE`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/arc-picker.json) `arc-picker.tsx` |
| `sortable-stack` | 时长 0 ms；缩放 1.025；引用 `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/sortable-stack.json) `sortable-list.tsx` |
| `morphing-lightbox` | 时长 0 / 100 / 280 ms；缩放 0.98；引用 `EASE_DRAWER`, `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/morphing-lightbox.json) `morphing-lightbox.tsx` |
| `date-range-picker` | 时长 120 ms；缩放 0.9 / 0.96；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/date-range-picker.json) `date-range-picker.tsx`、`calendar.tsx`、`clear.tsx`、`content.tsx`、`context.ts`、`dropdown.tsx`、`footer.tsx`、`grid.tsx`、`header.tsx`、`messages.ts`、`preset.tsx`、`presets.tsx`、`root.tsx`、`selection.tsx`、`summary.tsx`、`trigger.tsx`、`types.ts`、`date-utils.ts`、`use-date-range-picker.ts`、`calendar-choices.tsx`、`calendar-presence.tsx`、`formats.ts` |
| `card` | CSS 200 ms；引用 `SPRING_PRESS` | [源码提取](https://beui.dev/r/card.json) `card.tsx` |
| `color-picker` | 刚度520 / 阻尼24 / 质量0.6；500 ms / bounce 0.2；时长 0 / 100 / 120 / 160 / 200 / 300 / 400 / 500 ms；延迟 60 / 220 ms；CSS 150 ms；缩放 0.3 / 1 / 0.92 / 0.88；引用 `EASE_OUT`, `SPRING_GLIDE`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/color-picker.json) `color-picker.tsx` |
| `color-selector` | 缩放 0.94；引用 `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/color-selector.json) `color-selector.tsx` |
| `pagination` | CSS 150 ms；缩放 1；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/pagination.json) `pagination.tsx` |
| `avatar-group` | 时长 140 / 160 / 180 ms；缩放 1 / 0.92；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/avatar-group.json) `avatar-group.tsx` |
| `breadcrumb` | 时长 200 ms；CSS 150 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/breadcrumb.json) `breadcrumb.tsx` |
| `tilt-card` | 引用 `SPRING_MOUSE` | [源码提取](https://beui.dev/r/tilt-card.json) `tilt-card.tsx` |
| `button-metallic` | 时长 900 / 8000 ms；引用 `EASE_IN_OUT`, `EASE_OUT` | [源码提取](https://beui.dev/r/button-metallic.json) `metallic.tsx` |
| `button-base` | 时长 800 ms；缩放 0.97 / 0.05 / 1；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/button-base.json) `base.tsx` |
| `button-stateful` | 时长 0 / 150 / 160 ms；缩放 0.7 / 1；引用 `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/button-stateful.json) `stateful.tsx` |
| `button-magnetic` | 按钮默认指针牵引系数 0.25；独立 Magnetic 默认 0.35，使用 SPRING_MOUSE，即刚度 200、阻尼 15、质量 0.3 | [源码提取](https://beui.dev/r/button-magnetic.json) `components/motion/button/magnetic.tsx`、`components/motion/magnetic.tsx` |
| `expanding-arrow-button` | 缩放 0.97；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/expanding-arrow-button.json) `expanding-arrow-button.tsx` |
| `hold-action-button` | 默认保持 1600 ms，进度用 linear；未完成回退 240 ms，减少动态效果时回退 150 ms，均用 EASE_OUT | [源码提取](https://beui.dev/r/hold-action-button.json) `components/motion/hold-action-button.tsx` |
| `slide-action-button` | 松手确认阈值为可拖距离的 0.82；Enter 或 Space 可确认；150 ms 与 EASE_OUT，减少动态效果时 0 ms；按压 0.94 | [源码提取](https://beui.dev/r/slide-action-button.json) `components/motion/slide-action-button.tsx` |
| `expandable-control` | 刚度220 / 阻尼17 / 质量0.85；时长 0 ms；缩放 0.97 | [源码提取](https://beui.dev/r/expandable-control.json) `expandable-control.tsx` |
| `adaptive-stepper` | 液体形变 600 ms，曲线 (0.22, 1.3, 0.71, 1)；Motion 状态 0 / 120 / 150 / 180 ms；按压 0.94；引用 EASE_OUT 与 SPRING_PRESS | [源码提取](https://beui.dev/r/adaptive-stepper.json) `components/motion/adaptive-stepper.tsx` |
| `marquee` | 默认循环 30000 ms；悬停时暂停 | [源码提取](https://beui.dev/r/marquee.json) `components/motion/marquee.tsx` |
| `tabs` | 刚度245 / 阻尼36 / 质量1.2；时长 0 / 180 ms；引用 `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/tabs.json) `tabs.tsx` |
| `switch` | THUMB_SPRING 刚度800 / 阻尼80 / 质量4；时长 0 ms；CSS 200 ms | [源码提取](https://beui.dev/r/switch.json) `switch.tsx` |
| `input` | 时长 200 / 350 ms；CSS 200 ms；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/input.json) `input.tsx` |
| `select` | 展开 visualDuration 200 ms，bounce 0.12；折回 150 ms，标签换出 120 ms／进入 180 ms，均用 EASE_OUT；键盘打开、关闭 0 ms | [源码提取](https://beui.dev/r/select.json) `components/motion/select.tsx` |
| `select-morph` | MORPH_CLOSE 350 ms / bounce 0；时长 0 / 350 ms；引用 `SPRING_MORPH` | [源码提取](https://beui.dev/r/select-morph.json) `select-morph.tsx` |
| `combobox` | 时长 0 / 140 ms；CSS 150 ms；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_MORPH` | [源码提取](https://beui.dev/r/combobox.json) `combobox.tsx`、`content.tsx`、`context.tsx`、`list.tsx`、`messages.ts`、`trigger.tsx`、`listbox-panel.tsx`、`use-filtered-options.ts`、`use-active-option.ts` |
| `multi-select` | — | [源码提取](https://beui.dev/r/multi-select.json) `index.tsx` |
| `checkbox` | 时长 0 / 160 ms；延迟 40 ms；CSS 200 ms；缩放 0.92 / 0.5 / 1；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/checkbox.json) `checkbox.tsx` |
| `radio` | 时长 0 ms；CSS 200 ms；缩放 0.92；引用 `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/radio.json) `radio.tsx` |
| `bottom-sheet` | 时长 180 / 500 ms；引用 `EASE_DRAWER` | [源码提取](https://beui.dev/r/bottom-sheet.json) `bottom-sheet.tsx` |
| `pull-to-refresh` | 时长 160 / 900 / 1200 ms；CSS 150 ms；引用 `EASE_IN_OUT`, `EASE_OUT`, `SPRING_PANEL`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/pull-to-refresh.json) `pull-to-refresh.tsx` |
| `shared-layout-bg` | 时长 0 ms；引用 `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/shared-layout-bg.json) `shared-layout-bg.tsx` |
| `bounce-sidebar` | BOUNCE_SPRING 刚度280 / 阻尼18 / 质量0.3 | [源码提取](https://beui.dev/r/bounce-sidebar.json) `bounce-sidebar.tsx` |
| `animated-sidebar` | SIDEBAR_MORPH_TRANSITION 刚度380 / 阻尼35 / 质量0.75；时长 0 / 120 / 140 / 160 / 180 / 200 / 360 ms；延迟 80 ms；缩放 0.98；引用 `SPRING_LAYOUT`, `SPRING_PRESS`, `EASE_DRAWER`, `EASE_OUT` | [源码提取](https://beui.dev/r/animated-sidebar.json) `animated-sidebar.tsx`、`context.ts`、`menu-button.tsx`、`menu-sub-button.tsx`、`mobile-sidebar.tsx`、`motion.ts`、`use-is-mobile.ts` |
| `file-tree` | 时长 0 / 220 / 300 ms；缩放 0.75 / 1；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/file-tree.json) `file-tree.tsx` |
| `preview-rail` | 时长 0 / 120 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/preview-rail.json) `preview-rail.tsx` |
| `dock` | 时长 0 ms；引用 `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/dock.json) `dock.tsx` |
| `tooltip` | 默认打开延迟 120 ms，关闭延迟 0 ms，连续提示跳过延迟窗 300 ms | [源码提取](https://beui.dev/r/tooltip.json) `components/motion/tooltip.tsx` |
| `context-menu` | 时长 80 / 100 ms；缩放 0.75 / 1；引用 `EASE_OUT`, `SPRING_PANEL` | [源码提取](https://beui.dev/r/context-menu.json) `context-menu.tsx` |
| `popover` | 时长 0 ms | [源码提取](https://beui.dev/r/popover.json) `popover.tsx` |
| `popover-morph` | MORPH_ENTER 260 ms / bounce 0；时长 120 / 200 / 260 ms；引用 `EASE_OUT`, `SPRING_PANEL` | [源码提取](https://beui.dev/r/popover-morph.json) `popover-morph.tsx` |
| `morphing-modal` | 时长 140 / 150 / 160 / 180 / 200 / 240 ms；缩放 1；引用 `EASE_OUT`, `SPRING_PANEL` | [源码提取](https://beui.dev/r/morphing-modal.json) `morphing-modal.tsx` |
| `center-morph-modal` | 时长 100 / 140 / 300 / 430 ms；缩放 0.8 / 1 / 0.95；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/center-morph-modal.json) `center-morph-modal.tsx` |
| `text-scramble` | — | [源码提取](https://beui.dev/r/text-scramble.json) `text-scramble.tsx` |
| `chromatic-text-reveal` | 时长 280 / 360 ms；引用 `EASE_IN_OUT`, `EASE_OUT` | [源码提取](https://beui.dev/r/chromatic-text-reveal.json) `chromatic-text-reveal.tsx` |
| `text-reveal` | 刚度140 / 阻尼26 / 质量1.2；DEFAULT_SPRING 刚度140 / 阻尼26 / 质量1.2；时长 250 / 700 / 900 ms；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/text-reveal.json) `text-reveal.tsx` |
| `text-shimmer` | — | [源码提取](https://beui.dev/r/text-shimmer.json) `text-shimmer.tsx` |
| `text-cascade` | — | [源码提取](https://beui.dev/r/text-cascade.json) `text-cascade.tsx` |
| `digit-swap` | 引用 `EASE_OUT` | [源码提取](https://beui.dev/r/digit-swap.json) `digit-swap.tsx` |
| `number-ticker` | 引用 `EASE_OUT` | [源码提取](https://beui.dev/r/number-ticker.json) `number-ticker.tsx` |
| `animated-number` | 引用 `EASE_OUT` | [源码提取](https://beui.dev/r/animated-number.json) `animated-number.tsx` |
| `animated-badge` | 时长 0 / 140 / 1000 / 1600 ms；CSS 300 ms；引用 `EASE_IN_OUT`, `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/animated-badge.json) `animated-badge.tsx` |
| `action-swap-cascade` | — | [源码提取](https://beui.dev/r/action-swap-cascade.json) `action-swap-cascade.tsx` |
| `action-swap-blur` | — | [源码提取](https://beui.dev/r/action-swap-blur.json) `action-swap-blur.tsx` |
| `action-swap-roll` | — | [源码提取](https://beui.dev/r/action-swap-roll.json) `action-swap-roll.tsx` |
| `animated-toast-stack` | ISLAND_SPRING 450 ms / bounce 0.08；时长 0 / 100 / 120 / 150 / 180 / 220 / 240 / 250 / 450 ms；延迟 50 ms；缩放 0.97 / 1；`SWIPE_DISTANCE=72`；引用 `EASE_OUT`, `SPRING_MORPH`；默认自动关闭 4200 ms；滑动超过 72 px 或 520 px/s 时移除 | [源码提取](https://beui.dev/r/animated-toast-stack.json) `animated-toast-stack.tsx`、`toast-body.tsx`、`types.ts`、`use-animated-toast-stack.ts`、`use-content-size.ts` |
| `theme-toggle` | CSS 400 / 700 ms；`cubic-bezier(0.4, 0, 0.2, 1)`；引用 `EASE_OUT_CSS` | [源码提取](https://beui.dev/r/theme-toggle.json) `theme-toggle.tsx` |
| `wave-reveal` | `OVERSHOOT=140`；引用 `EASE_OUT`, `SPRING_PRESS`, `EASE_IN_OUT` | [源码提取](https://beui.dev/r/wave-reveal.json) `wave-reveal.tsx` |
| `qr-code` | CSS 3 ms；`TURN_MS=90 ms`；`REDUCED_MS=200 ms` | [源码提取](https://beui.dev/r/qr-code.json) `qr-code.tsx` |
| `bouncy-accordion` | 550 ms / bounce 0.38；580 ms / bounce 0.32；420 ms / bounce 0.28；时长 0 / 180 / 420 / 550 / 580 ms；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/bouncy-accordion.json) `bouncy-accordion.tsx` |
| `drawer` | 时长 150 / 200 / 250 / 300 / 450 ms；引用 `EASE_DRAWER`, `EASE_OUT` | [源码提取](https://beui.dev/r/drawer.json) `drawer.tsx` |
| `smooth-scroll` | — | [源码提取](https://beui.dev/r/smooth-scroll.json) `smooth-scroll.tsx` |
| `scroll-progress` | PROGRESS_SPRING 刚度120 / 阻尼30 / 质量0.6 | [源码提取](https://beui.dev/r/scroll-progress.json) `scroll-progress.tsx` |
| `parallax` | PARALLAX_SPRING 刚度120 / 阻尼30 / 质量0.6 | [源码提取](https://beui.dev/r/parallax.json) `parallax.tsx` |
| `scroll-to` | — | [源码提取](https://beui.dev/r/scroll-to.json) `scroll-to.tsx` |
| `scroll-reveal` | 引用 `EASE_OUT` | [源码提取](https://beui.dev/r/scroll-reveal.json) `scroll-reveal.tsx` |
| `range-slider-inline` | SPRING_BOUNCY 刚度500 / 阻尼14 / 质量0.7；引用 `SPRING_GLIDE` | [源码提取](https://beui.dev/r/range-slider-inline.json) `range-slider-inline.tsx` |
| `range-slider` | SPRING_BOUNCY 刚度500 / 阻尼14 / 质量0.7；引用 `SPRING_GLIDE` | [源码提取](https://beui.dev/r/range-slider.json) `range-slider.tsx` |
| `range-slider-fluid` | 引用 `SPRING_GLIDE`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/range-slider-fluid.json) `range-slider-fluid.tsx` |
| `range-slider-wave` | SPRING_BAR 刚度420 / 阻尼20 / 质量0.5 | [源码提取](https://beui.dev/r/range-slider-wave.json) `range-slider-wave.tsx` |
| `range-slider-bubble` | SPRING_TILT 刚度260 / 阻尼22 / 质量0.4；时长 120 ms；缩放 0.4 / 1 / 0.5；引用 `SPRING_GLIDE`, `SPRING_PANEL`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/range-slider-bubble.json) `range-slider-bubble.tsx` |
| `range-slider-ruler` | SPRING_SNAP 刚度500 / 阻尼40 / 质量0.6 | [源码提取](https://beui.dev/r/range-slider-ruler.json) `range-slider-ruler.tsx` |
| `wheel-picker` | `MAX_VELOCITY=0.18`；`VELOCITY_WINDOW=90` | [源码提取](https://beui.dev/r/wheel-picker.json) `wheel-picker.tsx` |
| `table` | — | [源码提取](https://beui.dev/r/table.json) `index.tsx` |
| `table-editable` | — | [源码提取](https://beui.dev/r/table-editable.json) `index.tsx` |
| `table-async` | — | [源码提取](https://beui.dev/r/table-async.json) `index.tsx` |
| `shader-background` | — | [源码提取](https://beui.dev/r/shader-background.json) `shader-background.tsx` |
| `cylinder-carousel` | GLIDE_SPRING 刚度40 / 阻尼20 / 质量3 | [源码提取](https://beui.dev/r/cylinder-carousel.json) `cylinder-carousel.tsx` |
| `loader` | 时长 1400 ms；引用 `EASE_IN_OUT` | [源码提取](https://beui.dev/r/loader.json) `loader.tsx` |

### 图表

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `line-chart` | FOLLOW 刚度260 / 阻尼28 / 质量0.7；时长 0 / 100 / 120 / 150 / 180 / 200 / 700 / 1600 / 1800 ms；延迟 120 ms；CSS 150 ms；缩放 0.5 / 1；引用 `EASE_IN_OUT`, `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/line-chart.json) `line-chart.tsx`、`context.tsx`、`legend.tsx`、`plot.tsx`、`tooltip.tsx` |
| `bar-chart` | 时长 0 / 100 / 150 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/bar-chart.json) `bar-chart.tsx`、`context.tsx`、`legend.tsx`、`plot.tsx`、`tooltip.tsx` |
| `sparkline` | 时长 0 / 120 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/sparkline.json) `sparkline.tsx` |
| `sankey-chart` | 时长 160 / 200 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/sankey-chart.json) `sankey-chart.tsx`、`context.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`tooltip.tsx` |
| `treemap` | 时长 0 / 100 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/treemap.json) `treemap.tsx`、`context.ts`、`legend.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`tooltip.tsx`、`tile.tsx` |
| `candlestick-chart` | 时长 0 / 300 ms；CSS 12 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/candlestick-chart.json) `candlestick-chart.tsx`、`context.tsx`、`legend.tsx`、`plot.tsx` |
| `donut-chart` | 时长 0 / 400 / 900 ms；延迟 200 ms；CSS 60 / 150 ms；缩放 0.88 / 1；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/donut-chart.json) `donut-chart.tsx`、`center.tsx`、`context.tsx`、`legend.tsx`、`model.ts`、`plot.tsx` |
| `volume-profile` | 时长 100 / 180 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/volume-profile.json) `volume-profile.tsx`、`context.ts`、`messages.ts`、`model.ts`、`plot.tsx`、`summary.tsx`、`tooltip.tsx` |
| `status-bar` | 时长 100 / 120 / 160 ms；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/status-bar.json) `status-bar.tsx`、`context.ts`、`legend.tsx`、`messages.ts`、`plot.tsx`、`tooltip.tsx` |
| `composition-chart` | 时长 0 / 180 ms；CSS 150 ms；引用 `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/composition-chart.json) `composition-chart.tsx`、`context.tsx`、`legend.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`tooltip-content.tsx` |
| `funnel-chart` | 引用 `EASE_OUT` | [源码提取](https://beui.dev/r/funnel-chart.json) `funnel-chart.tsx`、`model.ts` |
| `liquidity-heatmap` | 时长 280 ms；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/liquidity-heatmap.json) `liquidity-heatmap.tsx`、`model.ts` |
| `bump-chart` | 时长 150 / 180 / 280 ms；CSS 150 ms；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/bump-chart.json) `bump-chart.tsx`、`context.tsx`、`legend.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`point.tsx`、`series.tsx`、`use-geometry.ts` |
| `order-book` | 时长 0 / 80 / 180 / 200 ms；CSS 150 ms；引用 `SPRING_PANEL`, `EASE_OUT` | [源码提取](https://beui.dev/r/order-book.json) `order-book.tsx`、`depth-row.tsx`、`model.ts` |
| `heat-calendar` | 时长 0 / 120 ms；CSS 150 / 200 ms；缩放 0.9 / 0.4 / 1；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/heat-calendar.json) `heat-calendar.tsx`、`context.ts`、`grid.tsx`、`legend.tsx`、`messages.ts`、`tooltip.tsx`、`types.ts`、`utils.ts` |
| `returns-calendar` | 时长 0 / 120 / 360 / 400 ms；延迟 20 ms；CSS 150 / 200 ms；缩放 0.92 / 0.6 / 1 / 0.96；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/returns-calendar.json) `returns-calendar.tsx`、`context.ts`、`grid.tsx`、`messages.ts`、`tooltip.tsx`、`types.ts`、`utils.ts` |
| `price-target-fan` | 时长 0 / 250 / 350 / 800 / 900 / 2200 ms；延迟 850 / 1600 ms；缩放 1；引用 `EASE_OUT`, `SPRING_GLIDE`, `SPRING_PANEL` | [源码提取](https://beui.dev/r/price-target-fan.json) `price-target-fan.tsx`、`context.ts`、`header.tsx`、`messages.ts`、`plot.tsx`、`series.tsx`、`tooltip.tsx`、`types.ts`、`utils.ts` |

### 游戏演示

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `crash` | CARD_IN 400 ms / bounce 0.15；时长 150 / 200 / 250 / 400 / 450 / 600 / 2200 ms；延迟 300 ms；CSS 150 / 200 ms；缩放 0.6 / 1 / 0.25 / 5 / 0.75 / 0.96 / 0.98 / 1.08；引用 `EASE_IN`, `EASE_OUT`, `EASE_IN_OUT` | [源码提取](https://beui.dev/r/crash.json) `crash.tsx`、`crash-parts.tsx`、`use-crash-game.ts`、`messages.ts` |
| `crash-balloon` | 时长 0 / 200 / 250 / 600 ms；CSS 150 / 200 ms；缩放 0.25 / 1 / 1.5 / 0.5 / 12 / 1.15；引用 `EASE_IN`, `EASE_IN_OUT`, `EASE_OUT` | [源码提取](https://beui.dev/r/crash-balloon.json) `crash-balloon.tsx` |
| `crash-tower` | 350 ms / bounce 0.25；300 ms / bounce 0.3；时长 150 / 300 / 350 / 600 ms；CSS 150 ms；缩放 0.25 / 1；引用 `EASE_IN`, `EASE_OUT` | [源码提取](https://beui.dev/r/crash-tower.json) `crash-tower.tsx` |
| `mines` | ICON_SPRING 300 ms / bounce 0；GEM_POP 350 ms / bounce 0.4；CARD_IN 400 ms / bounce 0.15；CELL_SPRING 300 ms / bounce 0.3；时长 0 / 120 / 150 / 200 / 250 / 300 / 350 / 400 / 450 ms；延迟 100 ms；CSS 25 / 40 / 150 / 300 / 350 ms；缩放 1 / 1.7 / 0.25 / 0.9 / 0.96 / 0.98 / 0.4；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/mines.json) `mines.tsx` |
| `plinko` | 时长 120 / 150 / 300 ms；缩放 0.9 / 1；引用 `EASE_IN`, `EASE_OUT` | [源码提取](https://beui.dev/r/plinko.json) `plinko.tsx` |
| `slide-game` | DETENT 350 ms / bounce 0.2；时长 350 / 400 ms；CSS 40 / 150 / 200 / 300 ms；缩放 1；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/slide-game.json) `slide-game.tsx` |

### 微交互

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `like-button` | 时长 0 / 180 / 320 / 400 / 420 ms；CSS 200 ms；缩放 0.3 / 1.9；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/like-button.json) `like-button.tsx` |
| `bookmark-button` | DROP 刚度520 / 阻尼26 / 质量0.7；时长 0 / 100 / 150 / 200 / 220 ms；延迟 160 ms；CSS 200 ms；缩放 0.94；引用 `EASE_IN`, `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/bookmark-button.json) `bookmark-button.tsx` |
| `upvote-button` | 时长 0 / 160 / 240 / 340 / 600 ms；CSS 200 ms；缩放 0.94；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/upvote-button.json) `upvote-button.tsx` |
| `copy-button` | 时长 0 / 120 / 280 ms；延迟 60 ms；CSS 200 ms；缩放 1 / 0.95；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/copy-button.json) `copy-button.tsx` |
| `text-morph` | SPRING_LETTER 刚度520 / 阻尼22 / 质量0.6；时长 0 / 120 / 160 ms；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/text-morph.json) `text-morph.tsx` |
| `follow-button` | 时长 120 / 260 / 800 ms；延迟 40 ms；CSS 200 ms；缩放 0.6 / 1 / 0.95；`LOADING_MS=700 ms`；`CONFIRM_MS=480 ms`；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/follow-button.json) `follow-button.tsx` |
| `star-rating` | 时长 120 / 180 / 280 / 420 / 450 ms；CSS 150 ms；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/star-rating.json) `star-rating.tsx` |
| `add-to-cart` | 时长 0 / 120 / 140 ms；缩放 1；引用 `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/add-to-cart.json) `add-to-cart.tsx` |
| `delete-button` | 时长 0 / 120 / 300 / 800 ms；延迟 80 ms；缩放 1 / 0.9；`DELETING_MS=900 ms`；`DELETED_MS=1500 ms`；引用 `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/delete-button.json) `delete-button.tsx` |
| `download-button` | 时长 0 / 140 / 160 / 300 / 320 / 700 / 900 ms；延迟 120 / 220 ms；CSS 200 ms；缩放 0.96 / 1；`DONE_MS=1300 ms`；引用 `EASE_IN`, `EASE_IN_OUT`, `EASE_OUT`, `SPRING_GLIDE`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/download-button.json) `download-button.tsx` |
| `send-button` | 时长 0 / 140 / 160 / 280 / 550 / 600 / 800 ms；延迟 80 / 140 / 320 ms；CSS 200 ms；缩放 0.95 / 0.5 / 1 / 0.6；`SENDING_MS=1000 ms`；`SENT_MS=1800 ms`；引用 `EASE_IN`, `EASE_IN_OUT`, `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/send-button.json) `send-button.tsx` |
| `refresh-button` | 时长 0 / 140 / 160 / 280 / 300 / 500 / 650 / 1100 ms；延迟 60 / 300 ms；CSS 200 ms；缩放 0.95 / 0.5 / 1 / 0.6 / 0.4；`REFRESHING_MS=1100 ms`；`UPDATED_MS=1600 ms`；引用 `EASE_IN`, `EASE_IN_OUT`, `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/refresh-button.json) `refresh-button.tsx` |
| `message-status` | 时长 0 / 120 / 160 / 180 / 240 / 340 / 2400 ms；延迟 140 / 240 ms；CSS 300 ms；缩放 1；引用 `EASE_IN`, `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/message-status.json) `message-status.tsx` |
| `notification-bell` | 时长 120 / 180 / 300 / 320 / 400 / 600 / 800 ms；缩放 0.92 / 0 / 1；引用 `EASE_IN`, `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/notification-bell.json) `notification-bell.tsx` |
| `reaction-picker` | SPRING_RISE 刚度520 / 阻尼22 / 质量0.6；SPRING_HOVER 刚度600 / 阻尼26 / 质量0.5；SPRING_REVEAL 刚度340 / 阻尼32 / 质量0.8；SPRING_BLOB 刚度520 / 阻尼34 / 质量0.6；SPRING_JELLY 刚度620 / 阻尼14 / 质量0.6；时长 120 / 140 / 500 ms；CSS 200 ms；缩放 0.94 / 0.85 / 1；引用 `EASE_IN`, `EASE_IN_OUT`, `EASE_OUT`, `SPRING_PANEL`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/reaction-picker.json) `reaction-picker.tsx` |
| `share-button` | SPRING_FAN 刚度480 / 阻尼24 / 质量0.6；SPRING_HOVER 刚度600 / 阻尼26 / 质量0.5；时长 120 / 180 ms；CSS 200 ms；缩放 1 / 0.92；`DONE_MS=1000 ms`；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/share-button.json) `share-button.tsx` |
| `mute-toggle` | 时长 0 / 160 / 220 / 300 / 340 / 600 ms；延迟 200 ms；CSS 200 ms；缩放 0.92 / 1 / 1.18；引用 `EASE_IN`, `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/mute-toggle.json) `mute-toggle.tsx` |
| `lock-toggle` | 时长 0 / 200 / 340 / 460 / 500 ms；CSS 200 ms；缩放 0.95；引用 `EASE_IN_OUT`, `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/lock-toggle.json) `lock-toggle.tsx` |
| `poll-vote` | 时长 0 / 100 / 140 / 200 / 220 / 260 / 700 ms；延迟 80 ms；CSS 200 ms；缩放 0.98；引用 `EASE_IN`, `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/poll-vote.json) `poll-vote.tsx` |
| `status-icon` | CLOSE 500 ms / bounce 0；时长 120 / 140 / 150 / 240 / 300 / 400 / 500 / 1400 ms；延迟 180 ms；CSS 200 ms；引用 `EASE_IN_OUT`, `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/status-icon.json) `status-icon.tsx` |
| `confetti` | `STAGGER_MS=70 ms`；`FADE_MS=600 ms` | [源码提取](https://beui.dev/r/confetti.json) `confetti.tsx` |
| `click-burst` | 时长 600 ms；缩放 0.4；`LIFETIME_MS=760 ms`；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/click-burst.json) `click-burst.tsx` |
| `clap-button` | BUBBLE_SPRING 刚度520 / 阻尼15 / 质量0.6；时长 160 / 220 / 240 / 260 / 320 / 360 ms；CSS 200 ms；缩放 1 / 0.95 / 0.6；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/clap-button.json) `clap-button.tsx` |
| `password-reveal` | LETTER_SPRING 刚度520 / 阻尼13 / 质量0.6；DOT_SPRING 刚度640 / 阻尼15 / 质量0.5；LID_SPRING 刚度480 / 阻尼17 / 质量0.6；PUPIL_SPRING 刚度600 / 阻尼14 / 质量0.5；时长 0 / 120 / 150 / 200 ms；CSS 200 ms；缩放 0.88 / 1 / 0 / 0.4 / 2.2；引用 `EASE_OUT`, `SPRING_MOUSE`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/password-reveal.json) `password-reveal.tsx` |
| `task-check` | FILL_SPRING 刚度520 / 阻尼14 / 质量0.6；MARK_SPRING 刚度600 / 阻尼13 / 质量0.5；STRAIGHTEN 刚度260 / 阻尼11 / 质量0.6；时长 0 / 120 / 140 / 160 / 200 / 220 / 300 / 360 / 450 ms；延迟 40 / 60 / 80 / 160 / 200 / 420 ms；CSS 0 / 200 ms；缩放 1 / 0.9 / 2；`DIM_DELAY_MS=160 ms`；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/task-check.json) `task-check.tsx` |
| `resend-button` | WAKE_SPRING 刚度300 / 阻尼12 / 质量0.8；POP_SPRING 刚度520 / 阻尼14 / 质量0.6；时长 0 / 120 / 160 / 240 / 800 ms；CSS 200 ms；缩放 1 / 0.95 / 0.3；`TICK_MS=200 ms`；`SENDING_MS=500 ms`；`SENT_MS=1200 ms`；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/resend-button.json) `resend-button.tsx` |
| `pin-button` | LAND 刚度640 / 阻尼12 / 质量0.6；时长 0 / 120 / 140 / 200 / 240 / 300 / 400 ms；延迟 60 / 120 ms；CSS 200 ms；缩放 0.5 / 1 / 0.95；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/pin-button.json) `pin-button.tsx` |
| `back-to-top` | POP_SPRING 刚度420 / 阻尼15 / 质量0.7；REFILL 刚度520 / 阻尼14 / 质量0.6；时长 0 / 150 / 160 / 180 / 360 ms；CSS 200 ms；缩放 0.92；引用 `EASE_IN`, `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/back-to-top.json) `back-to-top.tsx` |

### Agent 界面

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `voice-orb` | 引用 `SPRING_GLIDE` | [源码提取](https://beui.dev/r/voice-orb.json) `voice-orb.tsx`、`renderer.ts` |
| `voice-note` | OPEN_BOUNCE 550 ms / bounce 0.34；CLOSE_BOUNCE 500 ms / bounce 0.25；时长 0 / 100 / 140 / 160 / 200 / 500 / 550 / 1200 ms；延迟 60 / 80 ms；缩放 0.95；`SAMPLE_MS=90 ms`；`SENT_MS=1200 ms`；`OVERSHOOT=16`；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/voice-note.json) `voice-note.tsx` |
| `context-meter` | MORPH_OPEN 500 ms / bounce 0.2；MORPH_CLOSE 400 ms / bounce 0.12；FILL 550 ms / bounce 0.18；时长 0 / 120 / 220 / 400 / 500 / 550 ms；CSS 200 ms；引用 `EASE_OUT`, `SPRING_MORPH` | [源码提取](https://beui.dev/r/context-meter.json) `context-meter.tsx` |
| `message-bubble` | BUBBLE_POP 刚度520 / 阻尼27 / 质量0.52；时长 0 / 120 / 320 ms；延迟 40 ms；CSS 150 ms；缩放 0.99 / 0.92 / 1；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/message-bubble.json) `message-bubble.tsx` |
| `message` | MESSAGE_POP_UP 刚度480 / 阻尼32 / 质量0.62；时长 120 / 1050 ms；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/message.json) `message.tsx` |
| `message-scroller` | 时长 140 / 200 ms；缩放 0.95 / 1；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/message-scroller.json) `message-scroller.tsx` |
| `prompt-input` | 时长 0 / 100 / 120 / 150 / 160 / 180 / 200 / 1000 ms；缩放 0.98 / 1 / 0.8；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/prompt-input.json) `prompt-input.tsx` |
| `todo-list` | 时长 0 / 140 / 180 / 200 / 240 / 280 / 1100 ms；延迟 60 ms；缩放 0.72 / 1 / 0.8；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/todo-list.json) `todo-list.tsx` |
| `code-block` | 缩放 0.95；引用 `SPRING_PRESS` | [源码提取](https://beui.dev/r/code-block.json) `code-block.tsx` |
| `approval-card` | 时长 0 / 120 / 140 / 200 ms；延迟 60 ms；引用 `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/approval-card.json) `index.tsx` |
| `file-diff` | 时长 0 / 180 ms；CSS 150 / 200 ms；缩放 0.95；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/file-diff.json) `file-diff.tsx` |
| `tool-result` | 时长 0 ms；缩放 0.95；引用 `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/tool-result.json) `tool-result.tsx` |
| `streaming-response` | 时长 0 ms；缩放 0.95；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/streaming-response.json) `streaming-response.tsx` |
| `image-generation` | 时长 0 / 400 / 2400 ms；缩放 1.02 / 1.015 / 1.005 / 1 / 0.96；引用 `EASE_IN_OUT`, `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/image-generation.json) `image-generation.tsx` |
| `tool-approval` | 时长 0 ms；缩放 0.97；引用 `EASE_OUT`, `SPRING_PRESS`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/tool-approval.json) `tool-approval.tsx` |
| `citations` | 时长 0 / 180 ms；CSS 200 ms；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/citations.json) `citations.tsx` |
| `agent-activity` | 时长 0 / 180 ms；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/agent-activity.json) `index.tsx` |
| `reasoning-text` | 时长 100 / 140 / 300 ms；引用 `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/reasoning-text.json) `reasoning-text.tsx` |
| `thinking-shimmer` | — | [源码提取](https://beui.dev/r/thinking-shimmer.json) `thinking-shimmer.tsx` |
| `agent-progress` | 时长 1550 ms；引用 `EASE_IN_OUT` | [源码提取](https://beui.dev/r/agent-progress.json) `agent-progress.tsx` |
| `ai-sidebar` | 时长 0 / 160 ms；引用 `SPRING_LAYOUT`, `EASE_OUT` | [源码提取](https://beui.dev/r/ai-sidebar.json) `ai-sidebar.tsx`、`messages.ts`、`resource-row.tsx`、`tree.ts`、`types.ts`、`marquee-label.tsx`、`resource-menu-action.tsx` |
| `chat-app` | — | [源码提取](https://beui.dev/r/chat-app.json) `chat-app.tsx` |

### 区块

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `infinite-masonry` | 时长 200 ms；引用 `EASE_OUT`, `SPRING_PANEL` | [源码提取](https://beui.dev/r/infinite-masonry.json) `infinite-masonry.tsx` |
| `notification-stack` | 时长 0 / 260 / 320 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/notification-stack.json) `notification-stack.tsx` |
| `project-folder` | 时长 0 / 180 ms；缩放 0.98；引用 `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/project-folder.json) `project-folder.tsx` |
| `card-folder` | 300 ms / bounce 0；时长 0 / 120 / 160 / 280 / 300 ms；缩放 0.96 / 0.25 / 1；引用 `EASE_IN_OUT`, `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/card-folder.json) `card-folder.tsx` |
| `knockout-wheel` | 时长 300 ms；缩放 0.6 / 1 / 0.94；引用 `SPRING_PANEL` | [源码提取](https://beui.dev/r/knockout-wheel.json) `knockout-wheel.tsx` |
| `knockout-bracket` | REFLOW 刚度260 / 阻尼32 / 质量0.9；时长 280 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/knockout-bracket.json) `knockout-bracket.tsx` |
| `availability-scheduler` | — | [源码提取](https://beui.dev/r/availability-scheduler.json) `index.tsx` |
| `flight-seat-map` | CABIN_SETTLE 刚度90 / 阻尼19 / 质量1；时长 0 / 120 / 150 / 160 / 200 / 700 ms；CSS 200 ms；缩放 0.7 / 1.9；引用 `EASE_OUT`, `SPRING_PANEL`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/flight-seat-map.json) `flight-seat-map.tsx` |
| `swap` | 时长 140 / 180 / 200 / 220 ms；缩放 0.9 / 0.97 / 0.7 / 1；引用 `EASE_OUT`, `EASE_DRAWER`, `SPRING_LAYOUT`, `SPRING_PRESS`, `SPRING_PANEL` | [源码提取](https://beui.dev/r/swap.json) `swap.tsx`、`constants.ts`、`controls.tsx`、`data.ts`、`field.tsx`、`messages.ts`、`quote-row.tsx`、`token-picker.tsx`、`types.ts`、`utils.ts`、`token-badges.tsx` |
| `dynamic-island` | 外壳 800 ms / bounce 0.20；内容 800 ms / bounce 0.35；退场 80 ms，使用 EASE_OUT；减少动态效果时外壳 0 ms、内容 150 ms | [源码提取](https://beui.dev/r/dynamic-island.json) `components/motion/dynamic-island.tsx` |
| `command-palette` | 时长 0 / 140 / 150 / 180 ms；CSS 150 ms；`DROP_PX=8 px`；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/command-palette.json) `command-palette.tsx` |
| `morphing-search-chips` | SPRING_MORPH 刚度380 / 阻尼28 / 质量0.8；时长 0 / 80 / 100 / 120 / 150 / 160 / 180 ms；延迟 120 ms；CSS 150 ms；缩放 0.6 / 1；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_SWAP`, `SPRING_MORPH` | [源码提取](https://beui.dev/r/morphing-search-chips.json) `morphing-search-chips.tsx` |
| `morphing-search` | 580 ms / bounce 0.22；时长 0 / 100 / 160 / 320 / 580 ms；延迟 180 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/morphing-search.json) `morphing-search.tsx` |
| `expandable-action-bar` | 时长 0 ms；CSS 150 ms；缩放 0.96；引用 `SPRING_LAYOUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/expandable-action-bar.json) `expandable-action-bar.tsx` |
| `overflow-actions` | 刚度220 / 阻尼17 / 质量0.85；时长 0 / 180 ms；缩放 0.96 / 1.03 / 0.97 / 1.008；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/overflow-actions.json) `overflow-actions.tsx` |
| `expandable-tabs` | SHELL_SPRING 580 ms / bounce 0.06；TAB_CHANGE_SPRING 460 ms / bounce 0.04；LABEL_OPEN 380 ms / bounce 0.03；CONTENT_SPRING 460 ms / bounce 0.08；时长 0 / 80 / 150 / 160 / 380 / 460 / 580 ms；缩放 0.98 / 1；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/expandable-tabs.json) `expandable-tabs.tsx` |
| `morphing-tabs` | 时长 80 / 120 ms；CSS 200 ms；`DRAG_THRESHOLD=5`；引用 `EASE_OUT`, `SPRING_GLIDE`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/morphing-tabs.json) `morphing-tabs.tsx` |
| `swipe-deck` | FLING 刚度180 / 阻尼30 / 质量0.6；WOBBLE 刚度260 / 阻尼12 / 质量0.6；SPRING_BACK 刚度320 / 阻尼16 / 质量0.8；时长 150 / 200 ms；CSS 150 ms；缩放 0.92；`ROTATE_PER_PX=0.07 px`；`FLICK_VELOCITY=600`；`FLICK_DISTANCE=30`；引用 `EASE_OUT`, `SPRING_LAYOUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/swipe-deck.json) `swipe-deck.tsx` |
| `swipeable-list` | ROW_SETTLE 刚度560 / 阻尼48 / 质量0.82；CSS 150 ms；`OPEN_DISTANCE_RATIO=0.46`；`CLOSE_DISTANCE_RATIO=0.72`；`OPEN_VELOCITY=720`；`CLOSE_VELOCITY=320`；`FLING_DISTANCE=14`；`RELEASE_VELOCITY_LIMIT=1500` | [源码提取](https://beui.dev/r/swipeable-list.json) `swipeable-list.tsx` |
| `attachment-upload` | 时长 160 / 200 / 550 / 700 ms；CSS 200 ms；缩放 0.995 / 0.985 / 1 / 0.94 / 0.8 / 0.92 / 0.75；`UPLOAD_PROGRESS_MS=900 ms`；`UPLOAD_COMPLETE_HOLD_MS=1000 ms`；`REMOVE_PENDING_MS=420 ms`；引用 `SPRING_PRESS`, `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/attachment-upload.json) `attachment-upload.tsx`、`attachment-row.tsx`、`image-preview-dialog.tsx`、`messages.ts`、`types.ts`、`use-controllable-list.ts`、`utils.ts`、`image-thumbnail.tsx`、`row-action.tsx` |
| `file-upload` | 时长 160 / 220 / 280 ms；CSS 150 / 200 ms；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/file-upload.json) `file-upload.tsx` |
| `prediction-market-card` | 时长 220 / 250 ms；缩放 0.85 / 0.96；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/prediction-market-card.json) `prediction-market-card.tsx` |
| `prediction-market` | 时长 180 / 380 ms；CSS 150 / 200 ms；引用 `EASE_OUT` | [源码提取](https://beui.dev/r/prediction-market.json) `prediction-market.tsx` |
| `wallet-card` | — | [源码提取](https://beui.dev/r/wallet-card.json) `index.tsx` |
| `otp-input` | 时长 220 / 350 / 450 / 1000 ms；延迟 100 ms；CSS 200 ms；缩放 0.6 / 1；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/otp-input.json) `otp-input.tsx` |
| `signup-form` | 时长 0 / 180 / 200 ms；引用 `EASE_OUT`, `SPRING_LAYOUT` | [源码提取](https://beui.dev/r/signup-form.json) `signup-form.tsx` |
| `card-dealer` | 时长 0 ms | [源码提取](https://beui.dev/r/card-dealer.json) `card-dealer.tsx` |
| `bloom-menu` | SPRING_FOLDER 刚度300 / 阻尼32 / 质量0.9；时长 200 / 450 ms；缩放 0.85 / 1 / 0.97；引用 `EASE_OUT`, `SPRING_SWAP` | [源码提取](https://beui.dev/r/bloom-menu.json) `bloom-menu.tsx` |
| `feedback-widget` | 时长 140 / 160 / 180 / 240 / 350 / 600 ms；延迟 40 / 150 / 180 ms；缩放 1 / 0.4 / 0 / 0.92；`SUCCESS_DURATION_MS=1600 ms`；引用 `EASE_OUT`, `SPRING_PRESS` | [源码提取](https://beui.dev/r/feedback-widget.json) `feedback-widget.tsx` |
| `not-found-glitch` | CSS 150 ms；`SCRAMBLE_MS=700 ms`；`TICK_MS=45 ms` | [源码提取](https://beui.dev/r/not-found-glitch.json) `glitch.tsx` |
| `not-found-magnetic` | — | [源码提取](https://beui.dev/r/not-found-magnetic.json) `magnetic.tsx` |
| `not-found-spotlight` | — | [源码提取](https://beui.dev/r/not-found-spotlight.json) `spotlight.tsx` |
| `not-found-stacked` | 引用 `SPRING_PANEL` | [源码提取](https://beui.dev/r/not-found-stacked.json) `stacked.tsx` |
| `not-found-terminal` | TYPE_SPRING 刚度320 / 阻尼30 / 质量0.6 | [源码提取](https://beui.dev/r/not-found-terminal.json) `terminal.tsx` |

### 声音

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `sound-kit` | 应用级聚合入口，合成参数见其余声音条目 | [源码提取](https://beui.dev/r/sound-kit.json) `index.ts` |
| `tap-sound` | 合成时长 80 ms；字面频点 210 / 2150 / 3600 Hz | [源码提取](https://beui.dev/r/tap-sound.json) `tap.ts` |
| `press-sound` | 合成时长 100 ms；字面频点 150 / 1250 / 2800 / 4200 Hz | [源码提取](https://beui.dev/r/press-sound.json) `press.ts` |
| `type-sound` | 合成时长 50 ms；字面频点 330 / 3200 / 6200 Hz | [源码提取](https://beui.dev/r/type-sound.json) `type.ts` |
| `select-sound` | 合成时长 50 ms；字面频点 520 / 1700 / 4500 Hz | [源码提取](https://beui.dev/r/select-sound.json) `select.ts` |
| `toggle-sound` | 合成时长 100 ms；字面频点 160 / 190 / 640 / 980 / 2000 / 3800 Hz | [源码提取](https://beui.dev/r/toggle-sound.json) `toggle.ts` |
| `open-sound` | 合成时长 200 ms；字面频点 600 / 1320 / 4500 Hz | [源码提取](https://beui.dev/r/open-sound.json) `open.ts` |
| `close-sound` | 合成时长 160 ms；字面频点 260 / 1400 / 2600 Hz | [源码提取](https://beui.dev/r/close-sound.json) `close.ts` |
| `navigate-sound` | 合成时长 100 ms；字面频点 1000 / 2400 / 5500 Hz | [源码提取](https://beui.dev/r/navigate-sound.json) `navigate.ts` |
| `success-sound` | 合成时长 500 ms；字面频点 1047 / 1568 / 2500 Hz | [源码提取](https://beui.dev/r/success-sound.json) `success.ts` |
| `error-sound` | 合成时长 350 ms；字面频点 1200 Hz | [源码提取](https://beui.dev/r/error-sound.json) `error.ts` |
| `warning-sound` | 合成时长 300 ms；字面频点 740 / 2200 Hz | [源码提取](https://beui.dev/r/warning-sound.json) `warning.ts` |
| `notify-sound` | 合成时长 550 ms；字面频点 1568 / 1573 / 5000 Hz | [源码提取](https://beui.dev/r/notify-sound.json) `notify.ts` |
| `copy-sound` | 合成时长 100 ms；字面频点 1900 / 2500 / 4200 / 5000 Hz | [源码提取](https://beui.dev/r/copy-sound.json) `copy.ts` |
| `delete-sound` | 合成时长 200 ms；字面频点 240 / 2200 / 3000 Hz | [源码提取](https://beui.dev/r/delete-sound.json) `delete.ts` |
| `drop-sound` | 合成时长 140 ms；字面频点 140 / 150 / 700 / 1500 Hz | [源码提取](https://beui.dev/r/drop-sound.json) `drop.ts` |
| `tick-sound` | 合成时长 20 ms；字面频点 3400 / 5000 Hz | [源码提取](https://beui.dev/r/tick-sound.json) `tick.ts` |
| `bell-sound` | 合成时长 500 ms；字面频点 659.25 / 1318.5 / 1977.75 / 3800 Hz | [源码提取](https://beui.dev/r/bell-sound.json) `bell.ts` |
| `bubble-sound` | 合成时长 70 ms；字面频点 420 / 1600 Hz | [源码提取](https://beui.dev/r/bubble-sound.json) `bubble.ts` |
| `burst-sound` | 合成时长 280 ms；字面频点 3500 Hz | [源码提取](https://beui.dev/r/burst-sound.json) `burst.ts` |
| `buzz-sound` | 合成时长 90 ms；字面频点 95 / 125 Hz | [源码提取](https://beui.dev/r/buzz-sound.json) `buzz.ts` |
| `camera-sound` | 合成时长 120 ms；字面频点 320 / 850 / 1600 / 2800 Hz | [源码提取](https://beui.dev/r/camera-sound.json) `camera.ts` |
| `check-sound` | 合成时长 120 ms；字面频点 520 / 980 / 3200 / 4800 Hz | [源码提取](https://beui.dev/r/check-sound.json) `check.ts` |
| `chime-sound` | 合成时长 400 ms；字面频点 4500 Hz | [源码提取](https://beui.dev/r/chime-sound.json) `chime.ts` |
| `coin-sound` | 合成时长 450 ms；字面频点 2800 / 3400 / 4800 Hz | [源码提取](https://beui.dev/r/coin-sound.json) `coin.ts` |
| `collapse-sound` | 合成时长 130 ms；字面频点 220 / 520 / 1200 / 1400 Hz | [源码提取](https://beui.dev/r/collapse-sound.json) `collapse.ts` |
| `connect-sound` | 合成时长 250 ms；字面频点 440 / 880 / 2200 / 3600 Hz | [源码提取](https://beui.dev/r/connect-sound.json) `connect.ts` |
| `disconnect-sound` | 合成时长 180 ms；字面频点 330 / 660 / 1800 / 3200 Hz | [源码提取](https://beui.dev/r/disconnect-sound.json) `disconnect.ts` |
| `dismiss-sound` | 合成时长 140 ms；字面频点 620 / 2200 Hz | [源码提取](https://beui.dev/r/dismiss-sound.json) `dismiss.ts` |
| `dock-sound` | 合成时长 110 ms；字面频点 210 / 950 / 2200 Hz | [源码提取](https://beui.dev/r/dock-sound.json) `dock.ts` |
| `expand-sound` | 合成时长 150 ms；字面频点 220 / 400 Hz | [源码提取](https://beui.dev/r/expand-sound.json) `expand.ts` |
| `heart-sound` | 合成时长 300 ms；字面频点 72 / 88 / 600 / 700 Hz | [源码提取](https://beui.dev/r/heart-sound.json) `heart.ts` |
| `lift-sound` | 合成时长 100 ms；字面频点 160 / 180 / 2400 Hz | [源码提取](https://beui.dev/r/lift-sound.json) `lift.ts` |
| `lock-sound` | 合成时长 120 ms；字面频点 160 / 1950 / 3400 Hz | [源码提取](https://beui.dev/r/lock-sound.json) `lock.ts` |
| `ping-sound` | 合成时长 350 ms；字面频点 2349 / 4698 / 6000 Hz | [源码提取](https://beui.dev/r/ping-sound.json) `ping.ts` |
| `pop-sound` | 合成时长 60 ms；字面频点 220 / 1800 Hz | [源码提取](https://beui.dev/r/pop-sound.json) `pop.ts` |
| `receive-sound` | 合成时长 320 ms；字面频点 880 / 1318.5 / 3500 / 4000 Hz | [源码提取](https://beui.dev/r/receive-sound.json) `receive.ts` |
| `refresh-sound` | 合成时长 280 ms；字面频点 440 / 1318.5 / 3600 Hz | [源码提取](https://beui.dev/r/refresh-sound.json) `refresh.ts` |
| `reveal-sound` | 合成时长 220 ms；字面频点 587.3 / 1760 / 4200 Hz | [源码提取](https://beui.dev/r/reveal-sound.json) `reveal.ts` |
| `send-sound` | 合成时长 180 ms；字面频点 440 / 800 / 3800 Hz | [源码提取](https://beui.dev/r/send-sound.json) `send.ts` |
| `shutter-sound` | 合成时长 90 ms；字面频点 950 / 1850 / 2800 / 4400 Hz | [源码提取](https://beui.dev/r/shutter-sound.json) `shutter.ts` |
| `snap-sound` | 合成时长 50 ms；字面频点 320 / 1200 / 4200 Hz | [源码提取](https://beui.dev/r/snap-sound.json) `snap.ts` |
| `star-sound` | 合成时长 400 ms；字面频点 1760 / 2637 / 3520 / 5200 Hz | [源码提取](https://beui.dev/r/star-sound.json) `star.ts` |
| `swipe-sound` | 合成时长 120 ms；字面频点 380 / 1600 Hz | [源码提取](https://beui.dev/r/swipe-sound.json) `swipe.ts` |
| `switch-sound` | 合成时长 70 ms；字面频点 720 / 1400 / 2600 / 3800 Hz | [源码提取](https://beui.dev/r/switch-sound.json) `switch.ts` |
| `timer-sound` | 合成时长 60 ms；字面频点 780 / 3600 Hz | [源码提取](https://beui.dev/r/timer-sound.json) `timer.ts` |
| `trash-sound` | 合成时长 180 ms；字面频点 140 / 320 / 1200 / 1800 Hz | [源码提取](https://beui.dev/r/trash-sound.json) `trash.ts` |
| `unlock-sound` | 合成时长 140 ms；字面频点 1800 / 2200 / 2400 / 3600 Hz | [源码提取](https://beui.dev/r/unlock-sound.json) `unlock.ts` |
| `whisper-sound` | 合成时长 80 ms；字面频点 480 / 1100 Hz | [源码提取](https://beui.dev/r/whisper-sound.json) `whisper.ts` |


## 4. 布局规则

| 表面或档位 | 尺寸与间距 | 来源 |
| --- | --- | --- |
| 官网演示网格 | 深色，视口 1100 × 1100 px，DPR 2。可用网格宽 1053 px，3 列各 343 px，行列间距 12 px。顶部 header 外框高 57 px。 | [演示实测 · 官网](https://beui.dev/) |
| 官网手机尺寸 | 深色，触摸视口 390 × 844 px，DPR 2。网格单列宽 358 px，距左缘 16 px，行距 12 px；顶部 header 高 57 px。首页主标题计算字号 36 px、行高 38.88 px、字距 −0.9 px，首选字体为 Plus Jakarta Sans Variable。 | [演示实测 · 官网](https://beui.dev/) |
| 官网文案网格 | 同视口下测得容器宽 1085 px，内边距上 56 px、左右 16 px、下 32 px，行距 40 px、列距 32 px。 | [演示实测 · 官网](https://beui.dev/) |
| Tabs 主演示 | 深色，视口 1100 × 1100 px，DPR 2。轨道 269.29 × 40 px，内衬与项间距均为 4 px；按钮高 32 px，内衬为纵向 6 px、横向 14 px。切换到 Activity 后量得 3 个按钮宽 91.53 / 78.86 / 82.90 px。 | [演示实测 · Tabs](https://beui.dev/components/motion/tabs) |
| Base Button | 小／中／大高 32 / 40 / 48 px，左右内衬 12 / 20 / 24 px，图标与文字间距 6 / 8 / 8 px；图标档 32 × 32 px。 | [源码提取 · Button](https://beui.dev/r/button-base.json) |
| Switch 与 Select | Switch 轨道 48 × 28 px，左右内衬 4 px。Select 触发器高 40 px，左右内衬 16 px、内容间距 8 px。 | [源码提取 · Switch](https://beui.dev/r/switch.json) · [源码提取 · Select](https://beui.dev/r/select.json) |

下表将安装项源码中的 Tailwind 间距以 4 px 为 1 单位换算，任意 px 值保留原值。分别列出同一组件不同状态和变体里的尺寸，作用域、条件和响应式前缀保留在链接源码中。纯声音组件的布局见「无法量化或无固定值的项目」。 [文档说明 · Tailwind 间距](https://tailwindcss.com/docs/padding)

### 通用组件

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `bookshelf` | 默认书列高参数 300 px；外壳高度为 (300 + 64) px × fit，fit 随可用宽度变化 | [源码提取](https://beui.dev/r/bookshelf.json) `components/motion/bookshelf.tsx` |
| `dropdown-menu` | 高 1 px；最小宽 192 px；宽高 14 / 16 px；内衬 8 px；横向内衬 12 px；纵向内衬 6 px；间距 8 px；圆角 16 px | [源码提取](https://beui.dev/r/dropdown-menu.json) `dropdown-menu.tsx`、`context.ts`、`item-base.tsx`、`menu-panel.tsx`、`placement.ts` |
| `before-after-slider` | 宽高 14 / 40 px；横向内衬 10 px；纵向内衬 4 px；圆角 16 px；背板模糊 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/before-after-slider.json) `before-after-slider.tsx` |
| `timeline` | 高 8 px；宽 1 px；横向内衬 8 / 14 px；纵向内衬 10 px；间距 6 px；圆角 16 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/timeline.json) `timeline.tsx` |
| `alert` | 最小宽 0 px；宽高 16 / 32 px；内衬 16 px；间距 8 / 12 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/alert.json) `alert.tsx` |
| `collapsible` | 最小高 40 px；最小宽 0 px；宽高 16 px；横向内衬 12 px；纵向内衬 8 px；间距 12 px；圆角 16 px | [源码提取](https://beui.dev/r/collapsible.json) `collapsible.tsx` |
| `aspect-ratio` | 最小宽 0 px | [源码提取](https://beui.dev/r/aspect-ratio.json) `aspect-ratio.tsx` |
| `arc-picker` | 高 0 px；宽 0 px；最小宽 0 px；横向内衬 12 px；纵向内衬 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/arc-picker.json) `arc-picker.tsx` |
| `sortable-stack` | 最小宽 0 px；最大宽 448 px；宽高 36 px；内衬 12 px；横向内衬 8 px；纵向内衬 4 px；间距 6 / 12 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/sortable-stack.json) `sortable-list.tsx` |
| `morphing-lightbox` | 最小高 0 px；最小宽 0 px；宽高 40 px；内衬 16 px；间距 12 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/morphing-lightbox.json) `morphing-lightbox.tsx` |
| `date-range-picker` | 高 24 / 32 / 36 / 40 / 52 px；宽 320 px；最小宽 0 / 56 px；最大宽 32 px；宽高 3 / 32 px；内衬 0 / 14 px；横向内衬 10 / 12 / 14 / 16 px；纵向内衬 4 / 6 / 8 px；间距 2 / 4 / 6 / 8 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/date-range-picker.json) `date-range-picker.tsx`、`calendar.tsx`、`clear.tsx`、`content.tsx`、`context.ts`、`dropdown.tsx`、`footer.tsx`、`grid.tsx`、`header.tsx`、`messages.ts`、`preset.tsx`、`presets.tsx`、`root.tsx`、`selection.tsx`、`summary.tsx`、`trigger.tsx`、`types.ts`、`date-utils.ts`、`use-date-range-picker.ts`、`calendar-choices.tsx`、`calendar-presence.tsx`、`formats.ts` |
| `card` | 横向内衬 16 / 24 px；纵向内衬 16 / 24 px；间距 6 / 8 / 16 / 24 px；圆角 16 px | [源码提取](https://beui.dev/r/card.json) `card.tsx` |
| `color-picker` | 高 14 / 36 / 40 / 160 px；宽 288 px；最小宽 0 px；最大宽 288 px；宽高 16 / 18 / 24 / 36 / 40 px；内衬 0 / 12 px；横向内衬 4 px；间距 4 / 6 / 8 / 10 / 12 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/color-picker.json) `color-picker.tsx` |
| `color-selector` | 最小宽 0 px；宽高 20 / 44 px；内衬 0 / 4 px；间距 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/color-selector.json) `color-selector.tsx` |
| `pagination` | 高 32 / 36 px；最小宽 32 / 36 px；宽高 16 px；横向内衬 8 px；间距 2 / 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/pagination.json) `pagination.tsx` |
| `avatar-group` | 宽高 28 / 36 / 44 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/avatar-group.json) `avatar-group.tsx` |
| `breadcrumb` | 最小高 32 px；最大高 256 px；最小宽 0 px；宽高 14 / 16 / 32 px；内衬 8 px；横向内衬 12 px；纵向内衬 4 px；间距 2 / 4 / 6 px；横向间距 4 px；纵向间距 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/breadcrumb.json) `breadcrumb.tsx` |
| `tilt-card` | 圆角 16 px | [源码提取](https://beui.dev/r/tilt-card.json) `tilt-card.tsx` |
| `button-metallic` | 间距 8 px；模糊 3 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/button-metallic.json) `metallic.tsx` |
| `button-base` | 尺寸档为小 32 / 中 40 / 大 48 px，横向内衬 12 / 20 / 24 px；图标按钮 32 × 32 px；高 32 / 40 / 48 px；宽 32 px；横向内衬 12 / 20 / 24 px；间距 6 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/button-base.json) `base.tsx` |
| `button-stateful` | 高 16 px；宽 16 px | [源码提取](https://beui.dev/r/button-stateful.json) `stateful.tsx` |
| `button-magnetic` | — | [源码提取](https://beui.dev/r/button-magnetic.json) `magnetic.tsx` |
| `expanding-arrow-button` | 高 28 / 64 px；宽 20 px；最小宽 288 px；内衬 6 px；横向内衬 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/expanding-arrow-button.json) `expanding-arrow-button.tsx` |
| `hold-action-button` | 高 24 / 64 px；宽 24 px；最小宽 288 px；横向内衬 32 px | [源码提取](https://beui.dev/r/hold-action-button.json) `hold-action-button.tsx` |
| `slide-action-button` | 高 64 px；宽 288 px；宽高 20 / 56 px；内衬 4 px；圆角 18 / 22 px | [源码提取](https://beui.dev/r/slide-action-button.json) `slide-action-button.tsx` |
| `expandable-control` | 高 40 / 44 px；宽 0 / 32 px；最小宽 44 px；宽高 36 px；内衬 4 px；纵向内衬 0 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/expandable-control.json) `expandable-control.tsx` |
| `adaptive-stepper` | 轨道高 48 px；随上下界状态切换宽 88 / 152 / 216 px，x 偏移 0 / 64 px | [源码提取](https://beui.dev/r/adaptive-stepper.json) `components/motion/adaptive-stepper.tsx` |
| `marquee` | 默认条目与重复轨道间距 16 px；横向或纵向遮罩在 12% / 88% 处进入不透明区 | [源码提取](https://beui.dev/r/marquee.json) `components/motion/marquee.tsx` |
| `tabs` | 高 1 px；最小高 44 px；宽 36 / 40 px；最小宽 0 px；内衬 2 / 4 px；横向内衬 12 / 14 px；纵向内衬 6 px；间距 0 / 4 px；圆角 6 / 8 px；背板模糊 2 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/tabs.json) `tabs.tsx` |
| `switch` | 高 20 / 28 px；宽 20 / 48 px；宽高 20 px；横向内衬 4 px；间距 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/switch.json) `switch.tsx` |
| `input` | 高 16 / 20 / 44 px；最小高 16 px；宽 16 / 20 px；宽高 44 px；横向内衬 4 px；间距 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/input.json) `input.tsx` |
| `select` | 高 14 / 16 / 40 px；宽 14 / 16 px；最小宽 0 px；内衬 8 px；横向内衬 16 px；间距 8 px；圆角 16 px | [源码提取](https://beui.dev/r/select.json) `select.tsx` |
| `select-morph` | 高 1 / 14 / 16 / 40 px；宽 14 / 16 px；最小宽 0 px；内衬 8 px；横向内衬 16 px；间距 8 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/select-morph.json) `select-morph.tsx` |
| `combobox` | 高 1 / 40 px；最大高 256 px；最小宽 0 / 208 px；宽高 16 / 20 px；内衬 0 / 8 px；横向内衬 12 / 16 px；纵向内衬 2 / 6 / 32 px；间距 8 / 12 px；圆角 8 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/combobox.json) `combobox.tsx`、`content.tsx`、`context.tsx`、`list.tsx`、`messages.ts`、`trigger.tsx`、`listbox-panel.tsx`、`use-filtered-options.ts`、`use-active-option.ts` |
| `multi-select` | — | [源码提取](https://beui.dev/r/multi-select.json) `index.tsx` |
| `checkbox` | 高 20 px；宽 20 px；最小宽 0 px；间距 2 / 12 px；圆角 6 px | [源码提取](https://beui.dev/r/checkbox.json) `checkbox.tsx` |
| `radio` | 高 20 px；宽 20 px；最小宽 0 px；间距 2 / 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/radio.json) `radio.tsx` |
| `bottom-sheet` | 高 6 px；宽 40 px；最大宽 672 px；横向内衬 16 px；纵向内衬 4 px；背板模糊 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/bottom-sheet.json) `bottom-sheet.tsx` |
| `pull-to-refresh` | 高 16 / 36 px；宽 36 px；最小宽 96 px；间距 2 px | [源码提取](https://beui.dev/r/pull-to-refresh.json) `pull-to-refresh.tsx` |
| `shared-layout-bg` | 圆角 16 px | [源码提取](https://beui.dev/r/shared-layout-bg.json) `shared-layout-bg.tsx` |
| `bounce-sidebar` | 高 6 px；最小高 36 px；宽 6 px；横向内衬 8 px；间距 6 / 8 px；圆角 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/bounce-sidebar.json) `bounce-sidebar.tsx` |
| `animated-sidebar` | 高 28 / 36 px；最小高 0 / 32 / 36 px；宽 1 / 16 px；最小宽 0 px；宽高 0 / 4 / 14 / 16 / 20 / 40 px；内衬 12 px；横向内衬 4 / 8 / 12 px；纵向内衬 6 / 8 px；间距 2 / 8 / 10 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/animated-sidebar.json) `animated-sidebar.tsx`、`context.ts`、`menu-button.tsx`、`menu-sub-button.tsx`、`mobile-sidebar.tsx`、`motion.ts`、`use-is-mobile.ts` |
| `file-tree` | 高 36 px；宽 1 px；最小宽 0 px；宽高 14 / 16 px；间距 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/file-tree.json) `file-tree.tsx` |
| `preview-rail` | 高 2 / 20 / 24 / 48 px；最小高 0 / 256 / 320 px；宽 2 / 24 / 48 / 288 px；最小宽 0 px；最大宽 384 px；内衬 16 px；圆角 16 px | [源码提取](https://beui.dev/r/preview-rail.json) `preview-rail.tsx` |
| `dock` | 高 24 px；宽 1 px；内衬 0 px；横向内衬 8 px；纵向内衬 4 px；间距 6 px；背板模糊 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/dock.json) `dock.tsx` |
| `tooltip` | 胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/tooltip.json) `tooltip.tsx`、`grace.ts`、`positioner.tsx`、`use-position.ts` |
| `context-menu` | 高 1 / 14 / 16 px；宽 14 / 16 px；最小宽 224 px；内衬 8 px；横向内衬 12 px；间距 10 px；圆角 16 px | [源码提取](https://beui.dev/r/context-menu.json) `context-menu.tsx` |
| `popover` | 宽高 0 px；内衬 16 px | [源码提取](https://beui.dev/r/popover.json) `popover.tsx` |
| `popover-morph` | 圆角 16 px | [源码提取](https://beui.dev/r/popover-morph.json) `popover-morph.tsx` |
| `morphing-modal` | 最大宽 384 px；内衬 20 px；圆角 16 px | [源码提取](https://beui.dev/r/morphing-modal.json) `morphing-modal.tsx` |
| `center-morph-modal` | 高 16 / 32 px；宽 16 / 32 px；内衬 16 px；纵向内衬 32 px；圆角 16 px；背板模糊 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/center-morph-modal.json) `center-morph-modal.tsx` |
| `text-scramble` | — | [源码提取](https://beui.dev/r/text-scramble.json) `text-scramble.tsx` |
| `chromatic-text-reveal` | — | [源码提取](https://beui.dev/r/chromatic-text-reveal.json) `chromatic-text-reveal.tsx` |
| `text-reveal` | — | [源码提取](https://beui.dev/r/text-reveal.json) `text-reveal.tsx` |
| `text-shimmer` | — | [源码提取](https://beui.dev/r/text-shimmer.json) `text-shimmer.tsx` |
| `text-cascade` | — | [源码提取](https://beui.dev/r/text-cascade.json) `text-cascade.tsx` |
| `digit-swap` | — | [源码提取](https://beui.dev/r/digit-swap.json) `digit-swap.tsx` |
| `number-ticker` | — | [源码提取](https://beui.dev/r/number-ticker.json) `number-ticker.tsx` |
| `animated-number` | — | [源码提取](https://beui.dev/r/animated-number.json) `animated-number.tsx` |
| `animated-badge` | 高 12 / 14 / 24 / 32 px；宽 12 / 14 px；横向内衬 8 / 12 px；间距 6 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/animated-badge.json) `animated-badge.tsx` |
| `action-swap-cascade` | — | [源码提取](https://beui.dev/r/action-swap-cascade.json) `action-swap-cascade.tsx` |
| `action-swap-blur` | — | [源码提取](https://beui.dev/r/action-swap-blur.json) `action-swap-blur.tsx` |
| `action-swap-roll` | — | [源码提取](https://beui.dev/r/action-swap-roll.json) `action-swap-roll.tsx` |
| `animated-toast-stack` | 高 14 / 20 / 28 px；最小高 40 px；宽 14 / 28 px；最小宽 0 px；内衬 12 px；横向内衬 6 / 12 px；纵向内衬 6 px；间距 6 / 8 / 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/animated-toast-stack.json) `animated-toast-stack.tsx`、`toast-body.tsx`、`types.ts`、`use-animated-toast-stack.ts`、`use-content-size.ts` |
| `theme-toggle` | — | [源码提取](https://beui.dev/r/theme-toggle.json) `theme-toggle.tsx` |
| `wave-reveal` | 宽高 0 / 112 px；内衬 1.5 px；模糊 10 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/wave-reveal.json) `wave-reveal.tsx` |
| `qr-code` | 圆角 16 px | [源码提取](https://beui.dev/r/qr-code.json) `qr-code.tsx` |
| `bouncy-accordion` | 高 16 / 24 / 28 px；最小高 54 px；宽 16 / 24 / 28 px；最小宽 0 px；横向内衬 20 px；间距 16 px；圆角 14 px | [源码提取](https://beui.dev/r/bouncy-accordion.json) `bouncy-accordion.tsx` |
| `drawer` | 宽 320 px；背板模糊 8 px | [源码提取](https://beui.dev/r/drawer.json) `drawer.tsx` |
| `smooth-scroll` | — | [源码提取](https://beui.dev/r/smooth-scroll.json) `smooth-scroll.tsx` |
| `scroll-progress` | — | [源码提取](https://beui.dev/r/scroll-progress.json) `scroll-progress.tsx` |
| `parallax` | — | [源码提取](https://beui.dev/r/parallax.json) `parallax.tsx` |
| `scroll-to` | — | [源码提取](https://beui.dev/r/scroll-to.json) `scroll-to.tsx` |
| `scroll-reveal` | — | [源码提取](https://beui.dev/r/scroll-reveal.json) `scroll-reveal.tsx` |
| `range-slider-inline` | 高 24 / 40 px；宽 4 px；宽高 4 px；圆角 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/range-slider-inline.json) `range-slider-inline.tsx` |
| `range-slider` | 高 24 / 40 px；宽 4 px；宽高 4 px；圆角 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/range-slider.json) `range-slider.tsx` |
| `range-slider-fluid` | 高 48 px；横向内衬 20 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/range-slider-fluid.json) `range-slider-fluid.tsx` |
| `range-slider-wave` | 高 56 / 80 px；间距 4 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/range-slider-wave.json) `range-slider-wave.tsx` |
| `range-slider-bubble` | 高 8 / 80 px；宽高 10 / 20 px；横向内衬 12 / 20 px；纵向内衬 4 px；圆角 3 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/range-slider-bubble.json) `range-slider-bubble.tsx` |
| `range-slider-ruler` | 高 14 / 28 / 36 / 48 px；宽 1 / 3 px；间距 4 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/range-slider-ruler.json) `range-slider-ruler.tsx` |
| `wheel-picker` | 高 0 px；内衬 0 px；圆角 6 / 16 px | [源码提取](https://beui.dev/r/wheel-picker.json) `wheel-picker.tsx` |
| `table` | 内衬 40 px；横向内衬 16 px | [源码提取](https://beui.dev/r/table.json) `index.tsx` |
| `table-editable` | 内衬 40 px；横向内衬 16 px | [源码提取](https://beui.dev/r/table-editable.json) `index.tsx` |
| `table-async` | 内衬 40 px；横向内衬 16 px | [源码提取](https://beui.dev/r/table-async.json) `index.tsx` |
| `shader-background` | — | [源码提取](https://beui.dev/r/shader-background.json) `shader-background.tsx` |
| `cylinder-carousel` | — | [源码提取](https://beui.dev/r/cylinder-carousel.json) `cylinder-carousel.tsx` |
| `loader` | 胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/loader.json) `loader.tsx` |

### 图表

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `line-chart` | 高 20 px；最小宽 0 px；横向内衬 8 px；纵向内衬 2 / 8 px；圆角 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/line-chart.json) `line-chart.tsx`、`context.tsx`、`legend.tsx`、`plot.tsx`、`tooltip.tsx` |
| `bar-chart` | 高 16 px；最小宽 0 px；最大宽 256 px；横向内衬 2 px；圆角 4 px | [源码提取](https://beui.dev/r/bar-chart.json) `bar-chart.tsx`、`context.tsx`、`legend.tsx`、`plot.tsx`、`tooltip.tsx` |
| `sparkline` | 最小宽 0 px；横向内衬 8 px；纵向内衬 2 px；间距 8 px；圆角 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/sparkline.json) `sparkline.tsx` |
| `sankey-chart` | 高 320 px；最小宽 0 px；最大宽 256 px；宽高 8 px；内衬 8 px；间距 2 / 6 / 8 / 12 px；圆角 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/sankey-chart.json) `sankey-chart.tsx`、`context.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`tooltip.tsx` |
| `treemap` | 高 320 px；最小宽 0 px；最大宽 256 px；宽高 6 px；间距 6 / 8 px；横向间距 20 px；纵向间距 8 px；圆角 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/treemap.json) `treemap.tsx`、`context.ts`、`legend.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`tooltip.tsx`、`tile.tsx` |
| `candlestick-chart` | 横向内衬 6 / 8 px；纵向内衬 2 px；间距 4 / 12 px；横向间距 12 px；纵向间距 4 px；圆角 6 / 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/candlestick-chart.json) `candlestick-chart.tsx`、`context.tsx`、`legend.tsx`、`plot.tsx` |
| `donut-chart` | 高 4 / 16 px；最小宽 0 px；最大宽 256 px；宽高 8 / 10 px；横向内衬 12 px；纵向内衬 8 px；间距 6 / 12 / 24 px；圆角 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/donut-chart.json) `donut-chart.tsx`、`center.tsx`、`context.tsx`、`legend.tsx`、`model.ts`、`plot.tsx` |
| `volume-profile` | 高 320 px；最小宽 0 px；最大宽 256 px；宽高 6 px；横向内衬 6 px；纵向内衬 1 / 48 px；间距 4 / 6 / 12 px；横向间距 16 px；纵向间距 16 px；圆角 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/volume-profile.json) `volume-profile.tsx`、`context.ts`、`messages.ts`、`model.ts`、`plot.tsx`、`summary.tsx`、`tooltip.tsx` |
| `status-bar` | 高 12 / 32 / 44 px；宽 6 px；最小宽 0 px；最大宽 256 px；宽高 6 px；纵向内衬 16 px；间距 2 / 4 / 6 / 8 / 16 px；横向间距 16 px；纵向间距 8 px；圆角 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/status-bar.json) `status-bar.tsx`、`context.ts`、`legend.tsx`、`messages.ts`、`plot.tsx`、`tooltip.tsx` |
| `composition-chart` | 高 24 / 256 / 320 px；最小高 48 / 256 px；宽 4 / 48 / 288 px；最小宽 0 px；最大宽 112 px；宽高 6 px；横向内衬 8 px；纵向内衬 6 px；间距 2 / 8 / 10 / 16 px；横向间距 16 px；纵向间距 4 px；圆角 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/composition-chart.json) `composition-chart.tsx`、`context.tsx`、`legend.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`tooltip-content.tsx` |
| `funnel-chart` | 最小高 0 px；最小宽 0 px；宽高 8 px；横向内衬 8 px；纵向内衬 4 / 64 px；间距 6 / 8 / 12 px；横向间距 24 px；纵向间距 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/funnel-chart.json) `funnel-chart.tsx`、`model.ts` |
| `liquidity-heatmap` | 高 8 / 24 px；宽 20 / 64 px；内衬 0 px；纵向内衬 64 px；间距 2 / 4 / 8 / 12 px；圆角 1 / 2 px | [源码提取](https://beui.dev/r/liquidity-heatmap.json) `liquidity-heatmap.tsx`、`model.ts` |
| `bump-chart` | 最小宽 0 / 20 / 156 px；宽高 8 / 20 / 28 px；横向内衬 12 px；纵向内衬 10 / 64 px；间距 8 / 16 px；横向间距 20 px；纵向间距 4 px；圆角 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/bump-chart.json) `bump-chart.tsx`、`context.tsx`、`legend.tsx`、`messages.ts`、`model.ts`、`plot.tsx`、`point.tsx`、`series.tsx`、`use-geometry.ts` |
| `order-book` | 高 4 / 32 px；最小高 40 px；最大宽 560 px；横向内衬 16 px；纵向内衬 0 / 8 / 12 / 24 px；横向间距 16 px；纵向间距 4 px；圆角 4 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/order-book.json) `order-book.tsx`、`depth-row.tsx`、`model.ts` |
| `heat-calendar` | 宽高 12 px；间距 4 / 6 / 12 px；圆角 3 / 4 / 5 px | [源码提取](https://beui.dev/r/heat-calendar.json) `heat-calendar.tsx`、`context.ts`、`grid.tsx`、`legend.tsx`、`messages.ts`、`tooltip.tsx`、`types.ts`、`utils.ts` |
| `returns-calendar` | 宽 480 px；间距 4 / 6 px；圆角 4 / 5 px | [源码提取](https://beui.dev/r/returns-calendar.json) `returns-calendar.tsx`、`context.ts`、`grid.tsx`、`messages.ts`、`tooltip.tsx`、`types.ts`、`utils.ts` |
| `price-target-fan` | 宽 148 / 520 px；横向内衬 4 px；间距 4 / 8 / 12 px | [源码提取](https://beui.dev/r/price-target-fan.json) `price-target-fan.tsx`、`context.ts`、`header.tsx`、`messages.ts`、`plot.tsx`、`series.tsx`、`tooltip.tsx`、`types.ts`、`utils.ts` |

### 游戏演示

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `crash` | 高 3 / 24 / 32 / 40 px；宽 128 px；最小宽 0 px；最大宽 448 px；宽高 14 px；内衬 12 / 16 px；横向内衬 20 px；间距 4 / 6 / 8 / 12 / 16 px；圆角 12 / 16 / 24 px；背板模糊 2 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/crash.json) `crash.tsx`、`crash-parts.tsx`、`use-crash-game.ts`、`messages.ts` |
| `crash-balloon` | — | [源码提取](https://beui.dev/r/crash-balloon.json) `crash-balloon.tsx` |
| `crash-tower` | 高 8 / 10 px；宽 14 / 112 px；圆角 3 / 4 px | [源码提取](https://beui.dev/r/crash-tower.json) `crash-tower.tsx` |
| `mines` | 最小高 20 px；宽 40 px；最小宽 0 / 20 px；最大宽 448 px；宽高 14 / 16 px；内衬 0 / 12 / 16 px；横向内衬 0 / 20 px；间距 4 / 6 / 8 / 12 / 16 px；圆角 2 / 12 / 16 / 24 px；背板模糊 2 px | [源码提取](https://beui.dev/r/mines.json) `mines.tsx` |
| `plinko` | 宽 40 px；宽高 16 px；横向内衬 0 px；间距 8 / 16 px | [源码提取](https://beui.dev/r/plinko.json) `plinko.tsx` |
| `slide-game` | 高 4 / 32 / 40 / 48 px；宽 20 / 36 / 224 px；最小宽 0 px；最大宽 768 px；宽高 14 px；内衬 12 px；横向内衬 10 / 12 px；纵向内衬 10 px；间距 2 / 6 / 8 / 12 px；圆角 12 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/slide-game.json) `slide-game.tsx` |

### 微交互

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `like-button` | 高 32 px；宽高 3 / 4 / 16 px；横向内衬 10 px；间距 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/like-button.json) `like-button.tsx` |
| `bookmark-button` | 高 32 px；宽高 16 px；横向内衬 6 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/bookmark-button.json) `bookmark-button.tsx` |
| `upvote-button` | 高 36 px；最小宽 48 px；宽高 18 px；横向内衬 10 px；纵向内衬 8 px；间距 2 / 6 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/upvote-button.json) `upvote-button.tsx` |
| `copy-button` | 高 32 px；宽高 16 px；横向内衬 6 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/copy-button.json) `copy-button.tsx` |
| `text-morph` | — | [源码提取](https://beui.dev/r/text-morph.json) `text-morph.tsx` |
| `follow-button` | 高 32 px；宽高 16 px；横向内衬 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/follow-button.json) `follow-button.tsx` |
| `star-rating` | 宽高 3 / 4 px；内衬 2 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/star-rating.json) `star-rating.tsx` |
| `add-to-cart` | 高 40 px；最小宽 32 px；宽高 16 / 32 px；横向内衬 4 / 20 px；间距 4 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/add-to-cart.json) `add-to-cart.tsx` |
| `delete-button` | 高 36 px；宽高 16 / 28 / 36 px；横向内衬 4 px；间距 4 / 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/delete-button.json) `delete-button.tsx` |
| `download-button` | 高 40 px；宽 40 px；宽高 16 / 20 px；间距 4 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/download-button.json) `download-button.tsx` |
| `send-button` | 高 36 px；宽高 3 / 16 / 40 px；横向内衬 6 px；间距 2 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/send-button.json) `send-button.tsx` |
| `refresh-button` | 高 36 px；宽高 16 px；横向内衬 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/refresh-button.json) `refresh-button.tsx` |
| `message-status` | 高 20 px；宽高 20 px；间距 6 px | [源码提取](https://beui.dev/r/message-status.json) `message-status.tsx` |
| `notification-bell` | 高 18 px；最小宽 18 px；宽高 20 / 40 px；横向内衬 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/notification-bell.json) `notification-bell.tsx` |
| `reaction-picker` | 高 36 px；宽高 3 / 4 / 20 / 36 px；内衬 4 px；横向内衬 8 px；纵向内衬 2 px；间距 2 / 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/reaction-picker.json) `reaction-picker.tsx` |
| `share-button` | 宽高 16 / 40 px；横向内衬 8 px；纵向内衬 2 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/share-button.json) `share-button.tsx` |
| `mute-toggle` | 宽高 20 / 40 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/mute-toggle.json) `mute-toggle.tsx` |
| `lock-toggle` | 高 36 px；宽 36 px；宽高 16 px；横向内衬 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/lock-toggle.json) `lock-toggle.tsx` |
| `poll-vote` | 高 40 px；最小宽 0 px；最大宽 320 px；宽高 10 / 16 px；横向内衬 4 / 12 px；间距 8 / 10 / 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/poll-vote.json) `poll-vote.tsx` |
| `status-icon` | — | [源码提取](https://beui.dev/r/status-icon.json) `status-icon.tsx` |
| `confetti` | — | [源码提取](https://beui.dev/r/confetti.json) `confetti.tsx` |
| `click-burst` | 胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/click-burst.json) `click-burst.tsx` |
| `clap-button` | 高 5 / 28 / 36 px；宽 1.5 px；宽高 0 / 8 / 14 / 16 px；横向内衬 10 px；间距 6 px；圆角 2 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/clap-button.json) `clap-button.tsx` |
| `password-reveal` | 高 36 px；宽高 18 / 28 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/password-reveal.json) `password-reveal.tsx` |
| `task-check` | 高 6 px；最小宽 0 px；宽高 14 / 20 px；间距 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/task-check.json) `task-check.tsx` |
| `resend-button` | 高 40 px；宽高 16 px；横向内衬 16 px；间距 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/resend-button.json) `resend-button.tsx` |
| `pin-button` | 高 4 / 32 px；宽 10 / 32 px；宽高 6 / 16 px；横向内衬 6 px；模糊 1 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/pin-button.json) `pin-button.tsx` |
| `back-to-top` | 宽高 16 / 40 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/back-to-top.json) `back-to-top.tsx` |

### Agent 界面

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `voice-orb` | 宽 256 px；内衬 32 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/voice-orb.json) `voice-orb.tsx`、`renderer.ts` |
| `voice-note` | 高 24 / 40 px；宽 3 px；最小宽 0 px；宽高 6 / 16 / 32 / 40 px；内衬 1 px；横向内衬 19 px；间距 2 / 6 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/voice-note.json) `voice-note.tsx` |
| `context-meter` | 高 8 / 32 px；宽 2 / 288 px；最小宽 0 px；宽高 8 / 14 / 16 / 28 px；横向内衬 12 px；间距 6 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/context-meter.json) `context-meter.tsx` |
| `message-bubble` | 高 28 px；最小宽 36 px；宽高 14 px；内衬 12 px；横向内衬 0 / 4 / 8 / 14 px；纵向内衬 0 / 2 / 10 px；间距 4 / 6 / 12 px；圆角 12 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/message-bubble.json) `message-bubble.tsx` |
| `message` | 高 20 px；最小高 20 px；最小宽 0 px；宽高 4 / 14 / 28 px；横向内衬 10 px；纵向内衬 4 px；间距 4 / 6 / 8 / 16 px；圆角 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/message.json) `message.tsx` |
| `message-scroller` | 高 1 / 80 px；最小高 0 px；宽 16 / 28 / 256 px；宽高 16 / 32 px；内衬 12 px；纵向内衬 4 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/message-scroller.json) `message-scroller.tsx` |
| `prompt-input` | 高 32 px；最小高 32 px；最大高 240 px；宽 224 / 288 px；最小宽 0 px；最大宽 208 px；宽高 12 / 14 / 16 / 32 / 40 px；内衬 8 px；横向内衬 8 / 12 px；间距 4 / 6 / 10 px；圆角 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/prompt-input.json) `prompt-input.tsx` |
| `todo-list` | 高 1 / 44 px；最小高 36 px；最小宽 0 px；宽高 14 / 16 / 20 / 22 / 24 px；横向内衬 6 / 8 / 14 px；纵向内衬 4 / 8 px；间距 10 px；圆角 12 / 16 px | [源码提取](https://beui.dev/r/todo-list.json) `todo-list.tsx` |
| `code-block` | 高 40 px；最小高 20 px；最小宽 0 px；宽高 12 / 14 / 28 px；横向内衬 12 px；纵向内衬 8 px；间距 4 / 10 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/code-block.json) `code-block.tsx` |
| `approval-card` | 高 40 px；最小高 36 px；最小宽 0 px；宽高 6 / 14 / 16 / 20 px；内衬 2 / 16 px；横向内衬 6 / 8 / 16 px；纵向内衬 2 / 4 px；间距 2 / 6 / 8 / 12 px；圆角 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/approval-card.json) `index.tsx` |
| `file-diff` | 最小高 36 px；最小宽 0 px；宽高 6 / 14 / 16 / 28 px；横向内衬 6 px；纵向内衬 4 px；间距 2 / 8 px；圆角 2 / 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/file-diff.json) `file-diff.tsx` |
| `tool-result` | 最小高 36 px；最小宽 0 px；宽高 12 / 14 / 16 / 28 px；内衬 12 px；横向内衬 8 px；纵向内衬 4 px；间距 2 / 4 / 8 px；圆角 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/tool-result.json) `tool-result.tsx` |
| `streaming-response` | 最小高 28 px；宽高 12 / 14 / 28 px；内衬 0 / 8 / 12 px；横向内衬 4 / 6 px；纵向内衬 2 px；间距 2 / 8 px；圆角 12 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/streaming-response.json) `streaming-response.tsx` |
| `image-generation` | 最小高 20 / 40 px；最大宽 208 px；宽高 4 / 14 / 16 px；横向内衬 8 / 12 px；纵向内衬 2 px；间距 2 / 8 px；圆角 1 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/image-generation.json) `image-generation.tsx` |
| `tool-approval` | 最小宽 0 px；宽高 14 / 16 / 32 px；内衬 12 / 16 px；横向内衬 8 / 10 / 12 / 16 px；纵向内衬 2 / 6 / 8 / 12 px；间距 4 / 8 / 12 px；圆角 8 / 12 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/tool-approval.json) `tool-approval.tsx` |
| `citations` | 最小高 32 px；最小宽 0 / 16 px；宽高 14 / 16 / 20 / 24 px；横向内衬 4 / 6 px；纵向内衬 2 / 4 px；间距 2 / 6 / 8 px；横向间距 8 px；纵向间距 2 px；圆角 4 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/citations.json) `citations.tsx` |
| `agent-activity` | 高 28 px；最小宽 0 px；宽高 14 px；纵向内衬 8 px；间距 6 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/agent-activity.json) `index.tsx` |
| `reasoning-text` | 宽高 12 px；间距 8 px | [源码提取](https://beui.dev/r/reasoning-text.json) `reasoning-text.tsx` |
| `thinking-shimmer` | — | [源码提取](https://beui.dev/r/thinking-shimmer.json) `thinking-shimmer.tsx` |
| `agent-progress` | 宽高 20 px；间距 2 / 12 px；圆角 1 px | [源码提取](https://beui.dev/r/agent-progress.json) `agent-progress.tsx` |
| `ai-sidebar` | 高 1 / 2 / 28 / 32 px；最小高 36 px；宽 160 px；最小宽 0 px；宽高 14 / 16 / 20 / 28 px；内衬 8 px；横向内衬 12 px；间距 2 / 8 / 10 / 24 px；圆角 8 / 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/ai-sidebar.json) `ai-sidebar.tsx`、`messages.ts`、`resource-row.tsx`、`tree.ts`、`types.ts`、`marquee-label.tsx`、`resource-menu-action.tsx` |
| `chat-app` | 最小高 0 px；圆角 16 px | [源码提取](https://beui.dev/r/chat-app.json) `chat-app.tsx` |

### 区块

| 安装变体 | 源码数值 | 来源 |
| --- | --- | --- |
| `infinite-masonry` | 高 8 / 12 px；最小高 40 / 144 / 256 px；最大宽 320 px；宽高 16 / 32 px；内衬 12 / 16 px；横向内衬 16 / 24 px；纵向内衬 16 px；间距 8 px；圆角 16 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/infinite-masonry.json) `infinite-masonry.tsx` |
| `notification-stack` | 高 16 / 36 px；最小高 36 px；宽 16 px；最小宽 0 px；宽高 16 / 28 px；内衬 12 px；横向内衬 4 / 16 / 20 px；纵向内衬 16 / 32 px；间距 4 / 6 / 8 / 12 px；圆角 16 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/notification-stack.json) `notification-stack.tsx` |
| `project-folder` | 高 0 / 48 / 64 / 160 / 224 px；宽 0 / 96 / 288 px；最大宽 160 / 1024 px；宽高 16 / 40 px；横向内衬 16 px；间距 12 / 16 px；圆角 8 / 12 / 16 px；背板模糊 16 / 24 / 40 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/project-folder.json) `project-folder.tsx` |
| `card-folder` | 宽 384 px；最小宽 0 px；宽高 16 / 36 / 40 px；纵向内衬 12 px；间距 2 / 14 / 16 px；圆角 12 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/card-folder.json) `card-folder.tsx` |
| `knockout-wheel` | 横向内衬 12 px；纵向内衬 4 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/knockout-wheel.json) `knockout-wheel.tsx` |
| `knockout-bracket` | 高 1 / 8 / 20 px；宽 6 / 20 / 28 px；最小宽 0 px；宽高 20 / 36 / 44 px；内衬 0 / 16 px；横向内衬 10 px；间距 8 / 12 px；圆角 4 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/knockout-bracket.json) `knockout-bracket.tsx` |
| `availability-scheduler` | 最大宽 576 px | [源码提取](https://beui.dev/r/availability-scheduler.json) `index.tsx` |
| `flight-seat-map` | 高 1 / 9 / 56 px；宽 6 px；最小宽 0 px；宽高 7 / 12 / 14 / 28 px；横向内衬 12 px；纵向内衬 8 / 10 px；间距 2 / 4 / 6 / 10 / 12 / 16 px；横向间距 12 / 24 px；纵向间距 6 px；圆角 4 / 10 / 12 / 16 px；模糊 3 / 10 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/flight-seat-map.json) `flight-seat-map.tsx` |
| `swap` | 高 4 / 12 / 14 / 16 / 28 / 32 / 36 / 40 / 48 px；宽 12 / 14 / 16 / 28 / 32 / 36 px；最小宽 0 px；最大宽 420 px；内衬 14 / 16 px；横向内衬 4 / 8 / 12 / 14 / 16 px；纵向内衬 2 / 4 / 8 / 10 / 20 / 32 px；间距 2 / 4 / 6 / 8 / 10 / 12 px；横向间距 16 px；纵向间距 6 px；圆角 16 / 24 px；背板模糊 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/swap.json) `swap.tsx`、`constants.ts`、`controls.tsx`、`data.ts`、`field.tsx`、`messages.ts`、`quote-row.tsx`、`token-picker.tsx`、`types.ts`、`utils.ts`、`token-badges.tsx` |
| `dynamic-island` | 静态胶囊 126 × 37 px，圆角声明值 32 px；打开时使用测得的内容宽高 | [源码提取](https://beui.dev/r/dynamic-island.json) `components/motion/dynamic-island.tsx` |
| `command-palette` | 高 20 / 36 / 40 / 48 px；最小宽 20 px；最大宽 576 px；宽高 16 / 40 px；内衬 8 px；横向内衬 4 / 8 / 12 / 16 px；纵向内衬 4 px；间距 6 / 12 / 16 px；圆角 6 / 8 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/command-palette.json) `command-palette.tsx` |
| `morphing-search-chips` | 高 36 / 40 / 56 px；最小宽 0 / 96 px；最大宽 160 / 576 px；宽高 14 / 16 / 20 / 28 px；内衬 8 px；横向内衬 8 / 12 px；纵向内衬 2 px；间距 4 / 6 / 8 / 12 px；背板模糊 20 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/morphing-search-chips.json) `morphing-search-chips.tsx` |
| `morphing-search` | 高 28 / 40 / 48 px；宽 288 px；最小宽 0 / 28 px；宽高 0 / 16 / 48 px；内衬 8 px；横向内衬 8 / 12 / 14 / 16 px；纵向内衬 10 / 32 px；间距 10 px；圆角 6 / 16 px；背板模糊 12 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/morphing-search.json) `morphing-search.tsx` |
| `expandable-action-bar` | 高 14 / 16 / 28 / 32 px；最小高 36 / 44 px；宽 14 / 16 px；最小宽 16 / 28 / 32 px；内衬 4 / 6 px；横向内衬 4 / 6 / 8 px；间距 4 / 6 px；背板模糊 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/expandable-action-bar.json) `expandable-action-bar.tsx` |
| `overflow-actions` | 高 14 / 16 / 32 / 36 px；宽 14 / 16 / 32 / 36 px；最小宽 32 / 36 px；内衬 4 / 6 px；横向内衬 12 / 14 px；间距 4 / 6 / 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/overflow-actions.json) `overflow-actions.tsx` |
| `expandable-tabs` | 高 36 px；最小宽 0 / 32 px；内衬 8 px；横向内衬 8 px；间距 4 px；圆角 18 / 26 px | [源码提取](https://beui.dev/r/expandable-tabs.json) `expandable-tabs.tsx` |
| `morphing-tabs` | 高 80 / 108 px；最小高 256 px；最小宽 0 px；宽高 14 / 24 / 32 px；横向内衬 12 px；间距 8 / 12 / 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/morphing-tabs.json) `morphing-tabs.tsx` |
| `swipe-deck` | 最大宽 240 px；宽高 16 / 20 / 36 / 48 px；内衬 24 px；横向内衬 10 px；纵向内衬 2 px；间距 12 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/swipe-deck.json) `swipe-deck.tsx` |
| `swipeable-list` | 高 16 / 32 / 36 px；最小高 72 px；宽 16 / 32 / 36 px；最小宽 0 px；横向内衬 16 px；纵向内衬 12 px；间距 8 / 12 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/swipeable-list.json) `swipeable-list.tsx` |
| `attachment-upload` | 高 44 / 80 px；最小高 56 / 208 px；宽 3 / 36 / 128 px；最小宽 0 px；宽高 0 / 16 / 18 / 28 / 32 / 36 / 44 px；内衬 4 / 8 px；横向内衬 4 / 8 px；纵向内衬 4 px；间距 3 / 4 / 12 px；圆角 8 / 10 / 12 / 16 / 24 px；背板模糊 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/attachment-upload.json) `attachment-upload.tsx`、`attachment-row.tsx`、`image-preview-dialog.tsx`、`messages.ts`、`types.ts`、`use-controllable-list.ts`、`utils.ts`、`image-thumbnail.tsx`、`row-action.tsx` |
| `file-upload` | 高 6 / 14 / 16 / 20 / 24 / 28 / 44 / 56 / 64 px；最小高 224 px；宽 14 / 16 / 20 / 24 / 28 / 44 / 56 / 64 px；最小宽 0 px；最大宽 320 px；内衬 12 / 20 / 28 px；横向内衬 14 / 16 px；纵向内衬 8 px；间距 4 / 12 / 16 px；圆角 16 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/file-upload.json) `file-upload.tsx` |
| `prediction-market-card` | 高 2 / 20 px；最小高 40 px；宽 48 / 96 / 176 px；最小宽 0 / 64 px；宽高 6 / 16 / 32 / 36 / 48 px；横向内衬 8 / 12 / 16 px；纵向内衬 8 / 12 px；间距 6 / 8 / 12 px；圆角 16 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/prediction-market-card.json) `prediction-market-card.tsx` |
| `prediction-market` | 高 2 / 20 / 36 / 48 / 56 px；最小高 96 px；宽 20 px；最小宽 0 px；最大宽 260 / 400 px；内衬 0 / 6 / 12 / 16 px；横向内衬 0 / 14 / 16 px；纵向内衬 0 / 16 px；间距 8 / 12 / 16 / 20 px；圆角 16 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/prediction-market.json) `prediction-market.tsx` |
| `wallet-card` | 高 8 / 14 / 16 / 28 px；宽 8 / 14 / 16 px；最大宽 320 px；内衬 24 px；间距 4 / 6 / 8 px；圆角 32 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/wallet-card.json) `index.tsx` |
| `otp-input` | 高 24 / 56 px；宽 1 / 48 px；内衬 0 px；间距 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/otp-input.json) `otp-input.tsx` |
| `signup-form` | 高 4 px；最大宽 384 px；内衬 24 px；横向内衬 4 / 12 px；纵向内衬 8 px；间距 4 / 6 / 8 / 20 px；圆角 16 / 24 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/signup-form.json) `signup-form.tsx` |
| `card-dealer` | 高 320 px；圆角 12 px | [源码提取](https://beui.dev/r/card-dealer.json) `card-dealer.tsx` |
| `bloom-menu` | 高 16 / 20 / 44 / 300 px；宽 16 / 20 / 144 px；横向内衬 12 / 16 px；纵向内衬 12 / 24 px；间距 8 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/bloom-menu.json) `bloom-menu.tsx` |
| `feedback-widget` | 高 6 / 12 / 20 / 48 px；最小高 150 px；宽 6 / 12 / 20 / 48 px；内衬 0 / 8 px；横向内衬 4 / 16 px；纵向内衬 14 / 20 / 24 px；间距 6 / 8 / 12 px；圆角 20 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/feedback-widget.json) `feedback-widget.tsx` |
| `not-found-glitch` | 最大宽 384 px；间距 8 px | [源码提取](https://beui.dev/r/not-found-glitch.json) `glitch.tsx` |
| `not-found-magnetic` | 最大宽 384 px；横向内衬 4 px；间距 8 px | [源码提取](https://beui.dev/r/not-found-magnetic.json) `magnetic.tsx` |
| `not-found-spotlight` | 最大宽 384 / 576 px；间距 8 px；圆角 24 px | [源码提取](https://beui.dev/r/not-found-spotlight.json) `spotlight.tsx` |
| `not-found-stacked` | 高 176 px；宽 256 px；最大宽 384 px；间距 4 / 8 px；圆角 24 px | [源码提取](https://beui.dev/r/not-found-stacked.json) `stacked.tsx` |
| `not-found-terminal` | 高 12 px；宽 12 px；最大宽 384 / 448 px；内衬 16 px；横向内衬 16 px；纵向内衬 12 px；间距 6 / 8 px；圆角 12 px；胶囊，半径随盒高裁切 | [源码提取](https://beui.dev/r/not-found-terminal.json) `terminal.tsx` |

## 无法量化或无固定值的项目

| 项目 | 原因和记录方式 |
| --- | --- |
| 动作名、键名、状态名 | 这是离散语义，记录触发条件和状态结果。有数值条件时单列，例如拖拽阈值、位数或选项数。 |
| 刚度、阻尼与物理弹簧的耗时 | 物理弹簧随位移、速度与停止判据变化，记录源码中的刚度、阻尼、质量。时长型弹簧只有时长与弹跳系数时不反推刚度。 |
| CSS 变量、内容宽度与视口相关尺寸 | 相对单位的 px 值随字号、内容或视口变化。按明确的基准换算，保留比率、比例或约束，并在演示有可重复条件时记录测量值。 |
| Web Audio 条目的颜色、布局和视觉缓动 | 声音源是 Web Audio 合成，视觉播放控件属于声音文档页。记录合成时长和频率，不把播放器尺寸归给音效。 [源码提取 · Tap Sound](https://beui.dev/r/tap-sound.json) |
| 运行时继承、外部资源和程序生成参数 | 源码定位表仅列能从组件入口和同目录实现中直接核对的数值。预设列指向共享定义；继承的 Tailwind 默认值、运行时生成的路径、应用传入的时间和数据尺寸需要结合页面上下文。空项表示该入口没有相应字面值可确认。 |
| 多层玻璃的合成色 | 与底图和背景明度相关。记录前景色、alpha、模糊和饱和度，给实测结果附主题与视口。 |

## 迁移应用方案

The Game Shelf 保留暖木琥珀品牌。下表参数是本站适配值，代码中的 Tailwind 与 Motion 参数可直接校验。

| 优先级 | 模块与对应规范 | 落地值与实现 |
| --- | --- | --- |
| P0 | 页头、页脚、入口、返回顶部、404 · 视觉语言／布局规则 | 页面底色 `#FAFAF5`、白面 `#FFFFFF`、次面 `#F3EFEB`、主色 `#5D4037`、深色 `#3E2723`、琥珀 `#C4952A`、边框 `#D7CCC8`。页头高 `64 px`，支持模糊时使用 `rgb(255 255 255 / 0.84)` 和 `12 px` 模糊。容器左右间距按 `16 / 24 / 32 px` 变化，断点为 `640 / 1024 px`。卡片圆角 `16 px`、弹层 `20 px`、输入 `12 px`，通用控件最小高度 `44 px`。 [本站适配值](../src/app/globals.css) |
| P1 | 目录与规则 · Card、Input、Select、Tabs、Button | 游戏卡按压缩放 `0.985`，状态过渡 `150 ms`。目录可玩筛选按压缩放 `0.97`，选择指示器使用 `360 / 32 / 0.6`。规则模式在 `4 px` 内衬和 `4 px` 项间距的轨道里切换，保留原锚点、打印和无脚本阅读。 [本站适配值 · 样式](../src/app/globals.css) · [本站适配值 · 动效](../src/shared/ui/shelf-motion.ts) |
| P1 | 聊天 · Button、Popover、Prompt Input | 聊天窗从 `12 px` 下方进入，位置用 `420 / 40 / 0.5` 弹簧，透明度用 `150 ms` 和 `cubic-bezier(0.16, 1, 0.3, 1)`。发送按压用 `0.97` 缩放和 `500 / 30 / 0.6`，关闭仍由原生对话框行为和焦点回归控制。 [本站适配值 · ChatDialog](../src/features/chat/ChatDialog.tsx) · [本站适配值 · ChatInput](../src/features/chat/ChatInput.tsx) · [本站适配值 · 动效](../src/shared/ui/shelf-motion.ts) |
| P2 | 教程、排行榜、费用、计分、训练、计算器 · Tabs、Table、Card、Input | 教程分段沿用 `44 px` 命中区与共享指示器。排行榜搜索、可横向滚动的费用和计分表格、训练主按钮、计分与计算结果区沿用 `1 px` 边框及统一面板。图表语义色、牌面和题目反馈由各功能负责。 [本站适配值 · 样式](../src/app/globals.css) · [本站适配值 · 教程标签](../src/features/tutorial/TutorialTabs.tsx) |
| P3 | 在线试玩 · 页面容器、反馈状态 | 试玩返回控件高至少 `24 px`，对局主操作仍遵循 `44 px`。试玩高度为 `100dvh − 64 px`，扣减值来自共享页头变量。返回区和加载状态沿用共享视觉；`44 px` 桌面操作命中区、内区滚动和对局行为沿用 Game Engine 约定。 [本站适配值 · 试玩页面](../src/app/%5Blocale%5D/games/%5Bslug%5D/play/page.tsx) · [本站约定 · Game Engine 移动端](game-engine-mobile-ui.md) |

**验证基准。** 中英文功能页以 `390 × 844 px` 和 `1440 × 900 px` 核对布局、键盘焦点、关闭操作和减少动态效果。在线试玩另以 `360 × 640 px`、`390 × 844 px`、`844 × 390 px` 核对锁定视口与区域滚动。 [本站约定 · Game Engine 移动端](game-engine-mobile-ui.md)

### 当前 Game Engine 适配值

以下数值对应本次共享棋桌与 Dune Imperium 的落地实现，来源均标为「本站适配值」：

| 模块 | 适配值 | 来源 |
| --- | --- | --- |
| 共享棋桌面板 | 圆角 `16 px`，边框 `1 px`，玻璃模糊 `20 px`，饱和度 `160%`，外阴影 `0 24px 60px -24px rgb(0 0 0 / 0.45)` | [本站适配值 · globals.css](../src/app/globals.css) |
| 通用 Modal | 最大高度 `calc(100dvh - 32px)`，弹层圆角 `20 px`，入场位移 `20 px`，入场缩放 `0.97`，弹簧 `420 / 40 / 0.5` | [本站适配值 · PlayModal](../src/game-engine/ui/PlayModal.tsx) |
| 战报 SideSheet | 移动端高度 `70dvh`，桌面端最大宽 `512 px`，入场位移 `32 px`，弹簧 `420 / 40 / 0.5` | [本站适配值 · PlaySideSheet](../src/game-engine/ui/PlaySideSheet.tsx) |
| 底部行动区 | 最小点击高度 `44 px`，底部安全区使用 `env(safe-area-inset-bottom)` | [本站适配值 · PlayMobileLayout](../src/game-engine/ui/PlayMobileLayout.tsx) · [Game Engine 移动端规范](game-engine-mobile-ui.md) |
| Dune 公共面板 | 桌面端位于棋盘右侧 `0.4%`，宽度 `18%`，高度 `22.3%`，契约与血脉入口各占 `1fr`；没有公共契约时宽度降为 `9%` | [本站适配值 · arrakis.css](../src/game-engine/plugins/dune-imperium/ui/arrakis.css) · [本站适配值 · board-polish.css](../src/game-engine/plugins/dune-imperium/ui/board-polish.css) |
| Dune 血脉永续入口 | 最小高度 `44 px`，圆角 `8 px`，桌面端与公共契约并列，移动端为 `44 × 44 px` 图标入口并位于契约左侧 `48 px` | [本站适配值 · arrakis.css](../src/game-engine/plugins/dune-imperium/ui/arrakis.css) |
| Dune 展开桌面操作栏 | 高度 `260 px`，地图和座位栏同步预留 `260 px`，保证角色卡与手牌不被遮挡 | [本站适配值 · flight.css](../src/game-engine/plugins/dune-imperium/ui/flight.css) · [本站适配值 · board-polish.css](../src/game-engine/plugins/dune-imperium/ui/board-polish.css) |
| Dune 血脉永续弹层 | 最大宽 `720 px`，最大高 `calc(100dvh - 32px)`，圆角 `16 px`，内边距 `16 px` | [本站适配值 · arrakis.css](../src/game-engine/plugins/dune-imperium/ui/arrakis.css) |
| Dune 牌面标题 | 标题区域高度 `clamp(20px, 15%, 48px)`，字体范围 `8–16 px`，最多 `2` 行，允许任意位置换行 | [本站适配值 · market-polish.css](../src/game-engine/plugins/dune-imperium/ui/market-polish.css) |

实现继续保留每个游戏的主题色、棋盘背景和牌面素材。BeUI 的中性主题令牌只作为材质、层级和动效的参数来源，不覆盖游戏主题色。官方参数来源包括 [beUI 主题令牌](https://beui.dev/docs/theme)、[动效指南](https://beui.dev/docs/motion-patterns)、[Button](https://beui.dev/components/motion/button)、[Morphing Modal](https://beui.dev/components/motion/morphing-modal) 和 [Drawer](https://beui.dev/components/motion/drawer)。
