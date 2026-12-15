import type { RankingLocale } from "@/types/rankings";
import { rankingCopy } from "./copy";

export const expansionGuides: Record<string, [string, string]> = {
  "ark-nova-marine-worlds": ["ark-nova", "marine"],
  "wingspan-europe": ["wingspan", "european"],
  "wingspan-oceania": ["wingspan", "oceania"],
  "wingspan-asia": ["wingspan", "asia"],
};

type Text = [string, string];
const labels: Record<string, Text> = {
  animals: ["动物", "Animals"], sponsors: ["赞助", "Sponsors"], projects: ["保护项目", "Projects"],
  baseProjects: ["基础项目", "Base projects"], finals: ["终局", "Final scoring"], actions: ["行动", "Actions"],
  maps: ["地图", "Maps"], birds: ["鸟牌", "Birds"], bonus: ["奖励牌", "Bonus cards"],
  box: ["全部盒子", "All boxes"], core: ["本体", "Base"], marine: ["海洋世界", "Marine Worlds"],
  european: ["欧洲", "Europe"], oceania: ["大洋洲", "Oceania"], asia: ["亚洲", "Asia"],
  animal: ["全部类别", "All types"], predator: ["食肉", "Predator"], herbivore: ["食草", "Herbivore"],
  bird: ["鸟类", "Bird"], primate: ["灵长", "Primate"], reptile: ["爬行", "Reptile"], sea: ["海洋", "Marine"],
  Petting: ["亲子园", "Petting"], bear: ["熊", "Bear"], continent: ["全部大洲", "All continents"],
  Europe: ["欧洲", "Europe"], Asia: ["亚洲", "Asia"], Africa: ["非洲", "Africa"], Australia: ["澳洲", "Australia"],
  Americas: ["美洲", "Americas"], habitat: ["全部栖息地", "All habitats"], Forest: ["森林", "Forest"],
  Grassland: ["草原", "Grassland"], Wetland: ["湿地", "Wetland"], color: ["全部能力", "All powers"],
  brown: ["棕 · 发动", "Brown · Activate"], white: ["白 · 打出", "White · Play"],
  pink: ["粉 · 回合间", "Pink · Between turns"], teal: ["蓝绿 · 轮末", "Teal · Round end"],
  yellow: ["黄 · 终局", "Yellow · Game end"], none: ["无能力", "No power"],
  start: ["起手建议", "Opening"], open: ["适合起手", "Early pick"], later: ["看条件再拿", "Conditional"],
};

export function label(key: string, locale: RankingLocale) {
  return labels[key]?.[locale === "zh" ? 0 : 1] ?? key;
}

const contexts: Record<string, Text> = {
  animals: ["先看费用、空围栏和前提。起手筛选显示不超过 12 钱、没有额外图标门槛的动物，仍需合适场地。", "Opening picks cost at most 12 and have no extra prerequisites. Check housing and terrain separately."],
  sponsors: ["等级决定打出时机。收入类看还剩几次休息，互动类要数全桌图标。", "Check sponsor level, breaks left and which icons other players can trigger."],
  projects: ["手牌中的保护项目。箭头左边是要求，右边是保护分。繁育项目的星号表示声望。", "Deck projects show requirements → conservation points. Stars in breeding projects mean reputation."],
  baseProjects: ["公共基础项目按争抢优先级评分。数字依次表示各格的图标要求和保护分。", "Priority of shared goals. Numbers show required icons → conservation points."],
  finals: ["按终局留下这张牌的价值评分。四档门槛依次对应 1 至 4 保护分。", "Which final card to keep. Four thresholds award one to four conservation points."],
  actions: ["按开局选牌价值比较 20 张变体。另列 5 张标准行动供对照。", "Draft priority for 20 variants. Five standard actions are included for reference."],
  maps: ["按地图 1–8 的常规开局评价。入门图 A 和基础图 0 仅作对照。", "Standard starts on maps 1–8. A and 0 are reference maps."],
  birds: ["使用大洋洲玩家板和花蜜，保留两张可选移除的渡鸦。起手优先看两食以内、可持续获益的 S/A 牌。", "Oceania mats and nectar, with both optional ravens retained. Early picks are repeating S/A powers costing up to two food."],
  bonus: ["数字表示条件 → 分值，× 表示每项计分。亚洲盒的 3 张修订牌合并展示。涉及名称时请核对手中版本。", "Thresholds → points, or × points per item. Three Asia revisions share entries with base. Check name lists in your edition."],
};

export function guide(slug: string, locale: RankingLocale) {
  const zh = locale === "zh";
  const copy = rankingCopy[locale];
  const ark = slug === "ark-nova";
  const wings = slug === "wingspan";
  if (!ark && !wings) return {
    ...copy, boxes: [], filters: {}, sources: [], method: "",
    category: (key: string) => copy[key as keyof typeof copy.context],
    contextFor: (key: string) => copy.context[key as keyof typeof copy.context],
  };
  return {
    ...copy,
    title: ark ? (zh ? "方舟动物园强度榜" : "Ark Nova tier list") : (zh ? "展翅翱翔强度榜" : "Wingspan tier list"),
    edition: (zh ? "3–4 人 · 本体＋" : "3–4 players · Base + ") + (ark ? label("marine", locale) : zh ? "欧洲、大洋洲、亚洲" : "Europe, Oceania, Asia"),
    description: zh ? "本站按扩展全开的常规局评级，同档不分先后。筛选盒子只改变显示范围。点开卡牌，可看能力摘要、选牌建议和本体差异。" : "Editorial ratings assume all listed expansions. Box filters preserve ratings. Entries within a tier are tied. Open a card for timing, conditions and base-game differences.",
    search: zh ? "搜中英文名、编号或能力" : "Name, ID or ability",
    boxes: ark ? ["core", "marine"] : ["core", "european", "oceania", "asia"],
    filters: ark ? { animals: ["animal", "continent", "start"] } : { birds: ["habitat", "color", "start"] },
    category: (key: string) => label(key, locale),
    contextFor: (key: string) => contexts[key]?.[zh ? 0 : 1],
    method: ark
      ? zh ? "参考岩田会长的本体动物与赞助榜、No Wonders 双人对局分析，按多人抢位、全桌触发和浪潮刷新调整。双人样本仅供参考。替换牌按新版计，在两盒均可查到。图片来自 Ark Nova Fan Hub 和 Ark Nova Cards，部分项目牌仅有英文图。" : "Iwata’s base animal and sponsor rankings and No Wonders’ two-player analysis inform our assessment of competition, table triggers and waves. Revisions are rated once and listed in both boxes. Images from Ark Nova Fan Hub and Ark Nova Cards. Action cards and maps use the Chinese edition."
      : zh ? "以 Wingsplain 的鸟牌榜和奖励榜为参考，结合数字版对局分析，按多人触发、共享收益、花蜜和行动成本调整。低使用率不直接等于弱。中文鸟名参考 IOC，部分与实体版不同。鸟图取自 Steam 社区的数字版图鉴，奖励牌图来自 Wingsearch。" : "Based on Wingsplain rankings and digital play analysis. We consider shared gains, between-turn triggers, nectar and action costs. Low usage alone does not imply weakness. Bird images are from the Chinese digital edition guide on Steam. Bonus card images are from Wingsearch.",
    sources: ark ? [
      ["Ark Nova", "https://www.feuerland-spiele.de/en/games/arche-nova/"],
      ["Marine Worlds", "https://ludex.dev/ark-nova/marine-worlds/"],
      ["Ark Nova Fan Hub", "https://arknova.ender-wiggin.com/zh-CN"],
      ["Ark Nova Cards", "https://ssimeonoff.github.io/ark-nova.html"],
      [label("animals", locale), "https://note.com/fond_marten1324/n/n3e96530c2310?hl=en"],
      [label("sponsors", locale), "https://note.com/fond_marten1324/n/nd3c0a6b7e511?hl=en"],
      ["No Wonders", "https://www.youtube.com/watch?v=NTsAbHt_Nr4"],
    ] : [
      [zh ? "Steam 数字版图鉴" : "Steam bird guide", "https://steamcommunity.com/sharedfiles/filedetails/?id=3825466302"],
      ["Wingsearch", "https://navarog.github.io/wingsearch/"],
      ["IOC", "https://www.worldbirdnames.org/ioc-lists/master-list-2/"],
      [label("birds", locale), "https://wingsplain.com/wingspan-bird-card-tier-list/"],
      [label("bonus", locale), "https://wingsplain.com/wingspan-bonus-card-tier-list/"],
      [zh ? "数字版对局分析" : "Digital play analysis", "https://wingsplain.com/wingspan-digital-play-data/"],
    ],
  };
}
