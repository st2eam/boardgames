# 《起义》基础版契约正面与印数

按玩家提供的 [BoardGameGeek 实拍图](https://boardgamegeek.com/image/7954932/dune-imperium-uprising)下半部逐行核对。下表沿用照片的方向，每格对应一枚实物。图片来自项目已有图库，数字是项目编号。照片上方 10 枚带有后续契约奖励的伊克斯起始契约单独使用。

| 第 1 列 | 第 2 列 | 第 3 列 | 第 4 列 |
| --- | --- | --- | --- |
| ![506](../../public/images/tier-lists/dune-imperium/506.webp)<br>506 谍报 · 3 索拉里 | ![507](../../public/images/tier-lists/dune-imperium/507.webp)<br>507 收获 4+ · 4 索拉里 | ![508](../../public/images/tier-lists/dune-imperium/508.webp)<br>508 收获 3+ · 3 索拉里 | ![509](../../public/images/tier-lists/dune-imperium/509.webp)<br>509 研究站 · 3 索拉里 |
| ![510](../../public/images/tier-lists/dune-imperium/510.webp)<br>510 研究站 · 2 索拉里、1 间谍 | ![514](../../public/images/tier-lists/dune-imperium/514.webp)<br>514 香料精炼厂 · 1 水 | ![503](../../public/images/tier-lists/dune-imperium/503.webp)<br>503 萨多卡 · 摸 2 张牌 | ![508](../../public/images/tier-lists/dune-imperium/508.webp)<br>508 收获 3+ · 3 索拉里 |
| ![505](../../public/images/tier-lists/dune-imperium/505.webp)<br>505 公会运输舰 · 2 水 | ![513](../../public/images/tier-lists/dune-imperium/513.webp)<br>513 香料精炼厂 · 摸 2 张牌 | ![512](../../public/images/tier-lists/dune-imperium/512.webp)<br>512 阿拉肯 · 1 水 | ![511](../../public/images/tier-lists/dune-imperium/511.webp)<br>511 阿拉肯 · 1 兵、1 间谍 |
| ![518](../../public/images/tier-lists/dune-imperium/518.webp)<br>518 运送资源 · 3 索拉里 | ![517](../../public/images/tier-lists/dune-imperium/517.webp)<br>517 获得「香料永流传」· 公会影响力 +1、3 索拉里 | ![515](../../public/images/tier-lists/dune-imperium/515.webp)<br>515 最高委员会 · 3 索拉里 | ![502](../../public/images/tier-lists/dune-imperium/502.webp)<br>502 萨多卡 · 召回另一名特工 |
| ![501](../../public/images/tier-lists/dune-imperium/501.webp)<br>501 即时 · 2 索拉里 | ![504](../../public/images/tier-lists/dune-imperium/504.webp)<br>504 公会运输舰 · 2 兵 | ![516](../../public/images/tier-lists/dune-imperium/516.webp)<br>516 最高委员会 · 姐妹会影响力 +1 | ![506](../../public/images/tier-lists/dune-imperium/506.webp)<br>506 谍报 · 3 索拉里 |

**共 18 种正面、20 枚。** 506 在第 1 行第 1 列和第 5 行第 4 列，508 在第 1 行第 3 列和第 2 行第 4 列。其余各 1 枚。[Tabletop Toby 开箱 35:02](https://www.youtube.com/watch?v=M0a4xLCYNXM&t=2102s)的未拆冲板也能看到两枚「收获 3+」。[36:45](https://www.youtube.com/watch?v=M0a4xLCYNXM&t=2205s)可看到阿拉肯的部队与间谍奖励，[37:16](https://www.youtube.com/watch?v=M0a4xLCYNXM&t=2236s)展示了即时契约。印数以这份英文实物为准。

## 开局核对

| 启用的内容 | 选中沙达姆 | 公共明置 | 公共暗堆 | 萨多卡留置 |
| --- | --- | ---: | ---: | ---: |
| 宇联商会 | 否 | 2 | 18 | 0 |
| 宇联商会 | 是 | 2 | 16 | 2 |
| 宇联商会和血脉永续 | 否 | 2 | 26 | 0 |
| 宇联商会和血脉永续 | 是 | 2 | 24 | 2 |

[沙达姆正面](../../public/images/tier-lists/dune-imperium/202.webp)要求在选中他时留置 502、503。按[官方 FAQ 第 3 页](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_FAQ_25-1-13.pdf#page=3)，两枚均待领取。沙达姆每次获得契约时可以改选其中一枚，无需补公共行。[《血脉永续》第 2 页](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_BLOODLINES_Rulebook.pdf#page=2)另加 8 枚。

## 结算核对

- [《起义》第 16 页](https://www.direwolfdigital.com/assets/dune/DUNE_IMPERIUM_UPRISING_Main_Rulebook_23-10-12.pdf#page=16)规定地点契约在派遣时检查。到达后才获得的同款契约要留到下一次派遣。收获契约还要求前往造物主地点，整回合从不同来源获得的香料可以相加。用尽契约后，每个契约图标改给 2 索拉里。
- [官方 FAQ 第 1 页](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_FAQ_25-1-13.pdf#page=1)规定一次到达必须完成全部符合条件的地点契约。玩家可选择各份契约、地点收益和特工效果的结算顺序。
- [实物对照和回归用例](../../src/game-engine/plugins/dune-imperium/tests/contracts.test.ts)用上图 20 格的独立清单核对开局，不从引擎的印数配置生成预期值。

## 本轮规则核验范围

| 检查项 | 依据与实测 |
| --- | --- |
| 帝国牌 | [80 种正面的测试](../../src/game-engine/plugins/dune-imperium/tests/imperiumEffects.test.ts)分别走自动、手动流程，检查合法派遣或无派遣图标、揭示效果、后续选择能否结束，以及资源和兵力范围。每张牌都检查一条可行路径，另用指定局面验证条件和数值。 |
| 费用与选择 | 检查「背叛谋略」支付两张牌后替换影响力奖励、「间谍网络」召回间谍、「不计代价」用索拉里购买到手、「优先合约」达标后可销毁换分。 |
| 指挥官与部署 | 依据[《血脉永续》第 4–5 页](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_BLOODLINES_Rulebook.pdf#page=4)核对[撤退和部署局面](../../src/game-engine/plugins/dune-imperium/tests/commanderTiming.test.ts)。最后一名指挥官撤退时撤销战斗技能加成。多枚战斗图标共用两名原驻军的额度，本回合后续征召的部队仍可部署。 |
| 指挥 | 本次揭示累计产生 6 点说服力即可触发。已花费的说服力计入总数。测试先买牌再召回间谍，确认「信念」只征召一次。 |
| 检查边界 | 自动模拟检查对局推进、资源上下限和终局。没有穷举所有组合。亚孔第 10 张导航牌沿用[同类费用裁定](dune-imperium-navigation.zh.md)，仍需区分推断和该牌的直接裁定。 |
