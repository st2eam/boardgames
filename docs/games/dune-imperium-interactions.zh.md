# 《沙丘：帝国：起义》交互核验与地点图清单

本次核验针对 0.3.0 版的 3–4 席对局。视频时间为抽查位置，允许数秒偏差。本站保留本地算法、DeepSeek、血脉永续和技术模组。以下分别记录视频里看到的行为和本站测试结果。

## 实机对照

| 阶段 | 参照与核验情况 | 本站操作与差异 |
| --- | --- | --- |
| 建房、扩展 | [官方契约模组说明](https://news.direwolfdigital.com/plans-within-plans-uprising-digital/)确认契约可选。未逐屏核验建房菜单 | 房主设置 3–4 席、逐席电脑模式与模组。关闭契约后对应收益改为 2 索拉里 |
| 选领袖 | 本站已测，未逐屏对比 | 大图和能力预览后确认。亚孔的导航候选只向本人显示 |
| 首轮和派遣 | [演示约 12 分 30 秒](https://www.youtube.com/watch?v=SlLxl6LAmQ4&t=750s)可见左侧玩家与影响力、中央地图、右侧牌列 | 选牌、拖放或先选地点均可预览。本站保留地点名，公共契约放在冲突左边，手机可放大地图 |
| 间谍 | [演示约 49 分 50 秒](https://www.youtube.com/watch?v=SlLxl6LAmQ4&t=2990s)显示召回并摸牌的确认提示 | 选择渗透或情报后显示独立确认，可返回重选。本站对话框居中 |
| 契约、招募、部署 | 本站实测，未逐一比对视频弹窗 | 契约显示条件与奖励，部署预览兵力、指挥官和预计战力。可暂时查看地图再继续 |
| 盾墙与沙虫 | [官方盾墙说明](https://news.direwolfdigital.com/arrakis-reborn-uprising-digital/)与三处受保护冲突的回归测试 | 盾墙沿三个地点下方显示，冲突与地点详情注明禁召原因。凯恩斯的替代效果单独处理 |
| 揭示与购牌 | [演示约 1 小时 14 分 45 秒](https://www.youtube.com/watch?v=SlLxl6LAmQ4&t=4485s)可见行动或揭示提示及合法地点高亮 | 本站先显示剩余手牌及牌面效果，再确认揭示。条件收益按引擎结算。购买前显示本次花费和剩余说服力 |
| 冲突、后期行动 | [约 1 小时 39 分 40 秒](https://www.youtube.com/watch?v=SlLxl6LAmQ4&t=5980s)及[约 1 小时 52 分 5 秒](https://www.youtube.com/watch?v=SlLxl6LAmQ4&t=6725s)可见右下冲突区、玩家战力与奖励 | 本站按战力排序，冲突详情保留上轮奖励及主要资源净变化。没有逐帧匹配人物动画与战场摆件 |
| 撤销 | [官方更新记录](https://news.direwolfdigital.com/dune-imperium-digital-june-2026-patch-notes/)提及多种撤销情形 | 本站仅保留最近一步。已公开手牌、摸牌、查看新信息、随机结果、移交行动权、切换阶段后均不回退，不保证与 Steam 的全部撤销边界相同 |
| 终局与再开 | 本站四席实测，未核验视频终局流程 | 展示历轮累计、终局总分与同分比较项。再开保留席位与选项 |

## 地点图片

2026-12-17 逐项比对[引擎地点表](../../src/game-engine/plugins/dune-imperium/board.ts)、[官方地点指南第 1–2 页](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_UPRISING_Rules_Supplements_23-10-12.pdf)、[发行商的电子版截图](https://news.direwolfdigital.com/wp-content/uploads/2026/05/20260528130009_1.jpg)和 [Dune Cards Hub 的《起义》图库](https://dunecardshub.com/uprising/locations)。22 个基础地点都有对应的版图局部图。其中 10 格有场景插画，另外 12 格在电子版中采用深色底和功能图标。

点击英文名查看图库条目，点击尺寸查看大图。尺寸取自实际 WebP 文件，包含边框、图标及周围版图。图库是非官方资料站，图中能看到印刷纹理，未找到去除图标的独立高清原画。游戏使用用户提供的 [22 张本地版图图片](../../public/images/game-engine/dune-imperium/locations/)，无需访问图库。地图按地点取景，费用和奖励由引擎显示。派遣时点「查看版图」可查看整张地点图，关闭后回到派遣选择。无法派遣时点击地点可直接查看。

### 10 个有插画的战斗格

前四处已替换契约小图，其余六处已补齐。下表的大图都没有契约上的白色特工轮廓，但有派遣标记和交叉剑，部分还标有费用。

| 地点 | 图库条目 | 大图尺寸（像素） | 画面特征 | 接入前的素材 |
| --- | --- | --- | --- | --- |
| 公会运输舰 | [Heighliner](https://dunecardshub.com/cards/574/uprising-heighliner) | [1332×1086](https://dunecardshub.com/images/uprising-location-heighliner.webp) | 地平线上方的环形运输舰 | 契约 504 |
| 研究站 | [Research Station](https://dunecardshub.com/cards/578/uprising-research-station) | [1746×1310](https://dunecardshub.com/images/uprising-location-research-station.webp) | 岩层下的低矮建筑 | 契约 509 |
| 厄拉奇恩 | [Arrakeen](https://dunecardshub.com/cards/564/uprising-arrakeen) | [1524×1230](https://dunecardshub.com/images/uprising-location-arakeen.webp) | 棱角分明的建筑与前方广场 | 契约 511 |
| 香料精炼厂 | [Spice Refinery](https://dunecardshub.com/cards/583/uprising-spice-refinery) | [2134×1494](https://dunecardshub.com/images/uprising-location-spice-refinery.webp) | 排列成行的圆筒与厂房 | 契约 514 |
| 沙漠战术 | [Desert Tactics](https://dunecardshub.com/cards/568/uprising-desert-tactics) | [1332×1088](https://dunecardshub.com/images/uprising-location-desert-tactics.webp) | 伏在沙丘间的士兵 | 缺图 |
| 弗雷曼装备 | [Fremkit](https://dunecardshub.com/cards/571/uprising-fremkit) | [1332×1008](https://dunecardshub.com/images/uprising-location-fremkit.webp) | 摊在沙地上的装备包 | 缺图 |
| 泰布穴地 | [Sietch Tabr](https://dunecardshub.com/cards/582/uprising-sietch-tabr) | [1604×1080](https://dunecardshub.com/images/uprising-location-sietch-tabr.webp) | 岩壁间的圆顶入口 | 缺图 |
| 帝国盆地 | [Imperial Basin](https://dunecardshub.com/cards/576/uprising-imperial-basin) | [1566×1222](https://dunecardshub.com/images/uprising-location-imperial-basin.webp) | 两侧峭壁间的谷地 | 缺图 |
| 哈加盆地 | [Hagga Basin](https://dunecardshub.com/cards/573/uprising-hagga-basin) | [1642×920](https://dunecardshub.com/images/uprising-location-hagga-basin.webp) | 沙尘中的沙虫 | 缺图 |
| 深沙漠 | [Deep Desert](https://dunecardshub.com/cards/566/uprising-deep-desert) | [1642×932](https://dunecardshub.com/images/uprising-location-deet-desert.webp) | 开阔的沙地与远方地平线 | 缺图 |

[官方泰布穴地特写](https://d19y2ttatozxjp.cloudfront.net/wp-content/uploads/2023/08/24151134/SietchTabr_1200x675.jpg)和[帝国盆地特写](https://d19y2ttatozxjp.cloudfront.net/wp-content/uploads/2023/08/24191553/ImperialBasin_1200x675-1.jpg)可用来核对场景。[盾墙区域截图](https://news.direwolfdigital.com/wp-content/uploads/2026/05/shield-wall-spaces.png)从左到右依次是香料精炼厂、厄拉奇恩和帝国盆地。[GeekDad 的实体版照片](https://geekdad.com/wp-content/uploads/2024/01/uprising-tabr.jpg)同时拍到了深沙漠与哈加盆地，两个地点的画面不同。

### 12 个使用图标的非战斗格

这些地点在实体版上各有深色图案。地图显示各自的底纹，叠加地点名、阵营色与当前可用的功能图标。

| 地点 | 图库条目 | 大图尺寸（像素） | 实体版底纹 |
| --- | --- | --- | --- |
| 萨多卡 | [Sardaukar](https://dunecardshub.com/cards/579/uprising-sardaukar) | [1334×1090](https://dunecardshub.com/images/uprising-location-sardaukar.webp) | 三道竖痕 |
| 恪尽职守 | [Dutiful Service](https://dunecardshub.com/cards/569/uprising-dutiful-service) | [1332×1004](https://dunecardshub.com/images/uprising-location-dutiful-service.webp) | 单人剪影 |
| 运送资源 | [Deliver Supplies](https://dunecardshub.com/cards/567/uprising-deliver-supplies) | [1332×1008](https://dunecardshub.com/images/uprising-location-deliver-supplies.webp) | 运输船剪影 |
| 谍报 | [Espionage](https://dunecardshub.com/cards/570/uprising-espionage) | [1332×1088](https://dunecardshub.com/images/uprising-location-espionage.webp) | 眼罩 |
| 秘密 | [Secrets](https://dunecardshub.com/cards/580/uprising-secrets) | [1332×1008](https://dunecardshub.com/images/uprising-location-secrets.webp) | 兜帽与问号 |
| 最高委员会 | [High Council](https://dunecardshub.com/cards/575/uprising-high-council) | [2312×790](https://dunecardshub.com/images/uprising-location-hight-council.webp) | 议席与右侧四个席位 |
| 帝国特权 | [Imperial Privilege](https://dunecardshub.com/cards/577/uprising-imperial-privilege) | [2204×1208](https://dunecardshub.com/images/uprising-location-imperial-privilege.webp) | 信封 |
| 剑术大师 | [Swordmaster](https://dunecardshub.com/cards/584/uprising-swordmaster) | [2120×1184](https://dunecardshub.com/images/uprising-location-swordmaster.webp) | 持剑人影 |
| 议事堂 | [Assembly Hall](https://dunecardshub.com/cards/565/uprising-assembly-hall) | [1678×1244](https://dunecardshub.com/images/uprising-location-assembly-hall.webp) | 环形议席 |
| 集结力量 | [Gather Support](https://dunecardshub.com/cards/572/uprising-gather-support) | [1906×1174](https://dunecardshub.com/images/uprising-location-gather-support.webp) | 两名士兵 |
| 航运 | [Shipping](https://dunecardshub.com/cards/581/uprising-shipping) | [1584×1296](https://dunecardshub.com/images/uprising-location-shipping.webp) | 货箱 |
| 接受契约 | [Accept Contract](https://dunecardshub.com/cards/563/uprising-accept-contract) | [1570×1064](https://dunecardshub.com/images/uprising-location-accept-contract.webp) | 握手 |

可对照发行商发布的[谍报特写](https://d19y2ttatozxjp.cloudfront.net/wp-content/uploads/2023/09/08163103/DIU_DesignDiary3_Espionage-PO.jpg)、[恪尽职守与接受契约](https://d19y2ttatozxjp.cloudfront.net/wp-content/uploads/2023/09/28221103/DIU_DesignDiary3_AcceptContract_DutifulService.png)、[实体版兰兹拉德区域](https://d19y2ttatozxjp.cloudfront.net/wp-content/uploads/2023/09/06170903/DIU_DesignDiary3_LandstradBoardArea.png)及[电子版同一区域](https://news.direwolfdigital.com/wp-content/uploads/2026/05/20260528110230_1-copy.jpg)。

### 其他已有素材

图克的穴地使用用户提供的完整正面，单独计入领袖专属地点。起始牌使用用户提供的 7 张英文正面，匕首、有说服力的论点和沙丘各两张，其余各一张。中文效果保留在牌面详情中。

## 复验方法

- 在 1366×768、1440×900、1920×1080、360×640、390×844、844×390 六个尺寸，依次检查筹备房间、领袖确认、地图、派遣预览、揭示和购牌。按 Escape 取消揭示时应保留全部手牌，焦点回到揭示按钮。
- 开启契约，派特工前勾选逐项结算。结算恪尽职守的地点收益，撤销后应回到原来的待选效果。再次结算并取走契约，补出新契约后不能撤销。见[浏览器用例](../../e2e/dune-imperium.spec.ts)和[房主端用例](../../src/game-engine/plugins/dune-imperium/tests/interaction.test.ts)。
- 用四席、三个模组及三个本地电脑检查完整对局、终局和再开。联机检查覆盖两种房间模式、客人重连、手牌与领袖私有信息。外部模型失败回退使用模拟响应，未消耗真实密钥额度。
- [引擎验证命令](dune-imperium-uprising.md#verification)覆盖三席和四席、六种合法模组组合、自动和逐项结算。模拟完成只表示这些测试局能结束，不能证明全部卡牌组合与电子版一致。
