# 《沙丘：帝国：起义》亚孔导航牌与契约核对

## 领航员亚孔

[俄站领袖页](https://dune-imperium.ru/navigator-jirkun/)的「Навигационные карты」图集中有 10 张不同的牌。下表的编号取自图片文件名，中文短名用于游戏内辨认。图集展示顺序不限制玩家的选择。

按[项目内的领袖正面](../../public/images/tier-lists/dune-imperium/186.webp)，亚孔开局没有水，起始牌组移除印戒。洗混 10 张导航牌，抽 5 张，自选 4 张从左到右面朝下排好，其余移出本局。单个回合累计获得至少 3 香料时，摸 1 张牌。

每当一个阵营的影响力从 2 以下升至 2 或更高，翻开最左侧未使用的导航牌并结算。四张用完即止。[《血脉永续》规则书第 12 页](https://d19y2ttatozxjp.cloudfront.net/pdfs/DUNE_IMPERIUM_BLOODLINES_Rulebook.pdf#page=12)允许本人随时查看面朝下的牌。影响力降到 2 以下后再次升至 2，同一阵营也能再次触发。

| 点击编号查看原站牌面 | 结算效果 |
| --- | --- |
| [01 · 外交](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-1-44х67.jpg) | 获得1香料，或付2索拉里，选择另一个影响力至少为2的阵营，影响力+1。 |
| [02 · 谍网](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-2-44х67.jpg) | 放置1名间谍，或召回1名间谍，获得1张阴谋和2香料。 |
| [03 · 议席](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-3-44х67.jpg) | 获得2索拉里。若在第4格，此后每次揭示额外获得1说服力。 |
| [04 · 香料永流传](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-4-44х67.jpg) | 获得1香料。若在第1格，可改为付1水获得「香料永流传」。 |
| [05 · 精简](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-5-44х67.jpg) | 可销毁1张牌。若其费用至少为1，获得2香料。 |
| [06 · 征兵](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-6-44х67.jpg) | 征召1兵，或付3索拉里征召3兵。 |
| [07 · 同盟](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-7-44х67.jpg) | 获得1香料。持有同盟时，另获得1张阴谋。 |
| [08 · 公会](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-8-44х67.jpg) | 获得1水。若因宇航公会影响力达到2而触发，另获得1香料。 |
| [09 · 声望](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-9-44х67.jpg) | 摸1张牌，或付5香料获得1胜利点。 |
| [10 · 调动](https://dune-imperium.ru/wp-content/uploads/2025/12/Навигационная-карта-10-44х67.jpg) | 可先失去1点任意阵营影响力，再获得1点任意阵营影响力。 |

第 10 张的两个图标都允许任选阵营。引擎按先付后得处理，允许先降低再提升同一阵营。俄站 [FAQ](https://dune-imperium.ru/faq/) 的「Смена лояльности」对同类影响力费用有示例，未单列本牌的裁定。

## 宇联商会契约

- [俄站契约检索](https://dune-imperium.ru/?s=контракт)和 [FAQ](https://dune-imperium.ru/faq/)说明了契约的触发及顺序。同一地点满足多份契约时应全部完成。这条规则无法推断同一牌面的印数。
- [沙达姆领袖页](https://dune-imperium.ru/shaddam-korino-iv/)确认两份私人契约单独留置。[《起义》规则书第 16 页](https://www.direwolfdigital.com/assets/dune/DUNE_IMPERIUM_UPRISING_Main_Rulebook_23-10-12.pdf#page=16)说明公共池为 20 枚，开局翻开 2 枚，另有 10 枚不同背面的伊克斯起始契约。
- [《血脉永续》组件清单](https://dune-imperium.ru/dune-imperium-bloodlines/)中的 8 枚扩展契约也应单独计算。

[项目现有定义](../../src/game-engine/plugins/dune-imperium/expansions.ts)收录了 16 种基础公共契约，编号为 501 和 504 至 518。俄站未查到这 16 种各自的份数。仍需核对基础版 20 枚公共契约的完整正面合照或逐款数量清单。缺口共 4 枚，不能据此认定恰好有 4 种各重复一次。
