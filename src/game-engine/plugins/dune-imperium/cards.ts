import { text, type Card } from "./catalog";

export { intrigueCards } from "./intrigues";

// Starter identifiers describe card types. Only the number of copies is repeated in a player's deck.
export const startingDeck: Card[] = [
  {
    id: "convincingArgument", name: text("有说服力的论点", "Convincing Argument"),
    copies: 2, reveal: { persuasion: 2 },
  },
  {
    id: "dagger", name: text("匕首", "Dagger"),
    copies: 2, access: ["landsraad"], reveal: { swords: 1 },
  },
  {
    id: "diplomacy", name: text("外交", "Diplomacy"),
    access: ["emperor", "guild", "sisterhood", "fremen"],
    reveal: { persuasion: 1 },
  },
  {
    id: "duneTheDesertPlanet", name: text("沙丘：沙漠星球", "Dune, the Desert Planet"),
    copies: 2, access: ["spiceTrade"], reveal: { persuasion: 1 },
  },
  {
    id: "reconnaissance", name: text("侦察", "Reconnaissance"),
    access: ["city"], reveal: { persuasion: 1 },
  },
  {
    id: "seekAllies", name: text("寻求盟友", "Seek Allies"),
    access: ["emperor", "guild", "sisterhood", "fremen"],
    agent: { trashSelf: true },
  },
  {
    id: "signetRing", name: text("印戒", "Signet Ring"),
    access: ["landsraad", "city", "spiceTrade"],
    agent: { signet: true }, reveal: { persuasion: 1 },
  },
];

// The local gallery describes distinct faces, not a physical print manifest.
// This adaptation uses one copy per market face, with separate reserve supplies.
// Printed access, costs and base reveal icons are preserved. Conditional powers
// use the engine's available thresholds, including influence for faction bonds.
export const imperiumCards: Card[] = [
  {
    id: "11", name: text("矢志不渝", "Unswerving Loyalty"),
    cost: 1,
    reveal: { persuasion: 1, troops: 1, bonus: { condition: "fremen", deploy: 1 } },
  },
  {
    id: "12", name: text("折叠时空", "Space-Time Folding"),
    cost: 1, access: ["guild"],
    agent: { condition: "guild", draw: 1 },
    reveal: { persuasion: 1 },
  },
  {
    id: "14", name: text("秘术女子", "Weirding Woman"),
    cost: 1, access: ["city", "spiceTrade"],
    agent: { condition: "sisterhood", draw: 1 },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "15", name: text("萨多卡士兵", "Sardaukar Soldier"),
    cost: 1, access: ["city"],
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "17", name: text("走私者采集机", "Smuggler’s Harvester"),
    cost: 1, access: ["spiceTrade"],
    agent: { condition: "maker", spice: 1 },
    reveal: { persuasion: 1 },
  },
  {
    id: "19", name: text("造物主守护者", "Maker Keeper"),
    cost: 2, access: ["city"],
    agent: { condition: "sisterhood", water: 1 },
    reveal: { persuasion: 2, bonus: { condition: "fremen", spice: 1 } },
  },
  {
    id: "20", name: text("可靠线人", "Reliable Informant"),
    cost: 2, access: ["guild"],
    agent: { spy: 1 },
    reveal: { persuasion: 1, solari: 1 },
  },
  {
    id: "21", name: text("秘密信函", "Hidden Missive"),
    cost: 2, access: ["landsraad"],
    agent: { condition: "sisterhood", troops: 1, draw: 1 },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "22", name: text("环环相扣", "Wheels Within Wheels"),
    cost: 2, access: ["spy"],
    agent: { condition: "emperor", solari: 2 },
    reveal: { persuasion: 1, spy: 1, bonus: { condition: "guild", spice: 1 } },
  },
  {
    id: "23", name: text("费达金蒸馏帐篷", "Fedaykin Stilltent"),
    cost: 2, access: ["spiceTrade"],
    agent: { condition: "maker", troops: 1 },
    reveal: { water: 1 },
  },
  {
    id: "24", name: text("帝国情报总管", "Imperial Spymaster"),
    cost: 2, access: ["emperor", "spy"],
    agent: { condition: "spy", intrigue: 1 },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "25", name: text("间谍网络", "Spy Network"),
    cost: 2,
    acquire: { spy: 1 },
    reveal: { persuasion: 2, swords: 1, bonus: { condition: "twoSpies", intrigue: 1 } },
  },
  {
    id: "27", name: text("沙漠求生", "Desert Survival"),
    cost: 2, access: ["spiceTrade"],
    agent: { trash: 1 },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "28", name: text("卧底线人", "Undercover Asset"),
    cost: 2, access: ["landsraad", "city", "spiceTrade"],
    reveal: { swords: 2 },
  },
  {
    id: "30", name: text("姐妹会特工", "Bene Gesserit Operative"),
    cost: 3, access: ["sisterhood"],
    agent: { spy: 1 },
    reveal: { persuasion: 1, bonus: { condition: "twoSpies", persuasion: 2 } },
  },
  {
    id: "32", name: text("毛拉手枪", "Maula Pistol"),
    cost: 3, access: ["city", "spiceTrade"],
    agent: { draw: 1 },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "34", name: text("北方水务官", "Northern Watermaster"),
    cost: 3, access: ["city"],
    agent: { water: 1 },
    reveal: { persuasion: 1, bonus: { condition: "fremen", spice: 2 } },
  },
  {
    id: "35", name: text("秘密行动", "Covert Operation"),
    cost: 3, access: ["spy"],
    reveal: { spy: 2 },
  },
  {
    id: "37", name: text("双面间谍", "Double Agent"),
    cost: 3, access: ["landsraad", "city", "spiceTrade"],
    agent: { spy: 1 },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "38", name: text("宇航公会使节", "Guild Envoy"),
    cost: 3, access: ["emperor", "guild", "sisterhood", "fremen"],
    agent: { condition: "guild", draw: 1 },
    reveal: { persuasion: 1 },
  },
  {
    id: "40", name: text("叛军补给商", "Rebel Supplier"),
    cost: 3, access: ["city"],
    agent: { condition: "spy", troops: 2 },
    reveal: { swords: 1, spice: 1 },
  },
  {
    id: "42", name: text("权力算计", "Calculus of Power"),
    cost: 3, access: ["city", "spy"],
    agent: { trash: 1 },
    reveal: { persuasion: 2, bonus: { condition: "emperor", swords: 1 } },
  },
  {
    id: "43", name: text("宇航公会间谍", "Guild Spy"),
    cost: 3, access: ["spy"],
    acquire: { spy: 1 },
    agent: { condition: "guild", intrigue: 1 },
    reveal: { persuasion: 2 },
  },
  {
    id: "44", name: text("危险言辞", "Dangerous Rhetoric"),
    cost: 3, access: ["landsraad", "spy"],
    agent: { influence: 1, trashSelf: true },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "45", name: text("岔路", "Branching Path"),
    cost: 3, access: ["sisterhood", "city"],
    agent: { condition: "alliance", spice: 2 },
    reveal: { persuasion: 2 },
  },
  {
    id: "46", name: text("生态试验站", "Ecological Testing Station"),
    cost: 3, access: ["fremen", "city"],
    agent: { condition: "threeWater", draw: 1 },
    reveal: { persuasion: 1, bonus: { condition: "fremen", water: 1 } },
  },
  {
    id: "47", name: text("走私者庇护所", "Smuggler’s Haven"),
    cost: 4, access: ["guild", "spiceTrade"],
    reveal: { persuasion: 1, bonus: { condition: "twoSpies", spice: 2 } },
  },
  {
    id: "48", name: text("希沙克利", "Shishakli"),
    cost: 4, access: ["city", "spiceTrade"],
    agent: { trash: 1, draw: 1 },
    reveal: { swords: 2, bonus: { condition: "fremen", fremen: 1 } },
  },
  {
    id: "49", name: text("罗盘", "Paracompass"),
    cost: 4, access: ["city"],
    agent: { solari: 2 },
    reveal: { condition: "council", persuasion: 3 },
  },
  {
    id: "51", name: text("萨多卡协同", "Sardaukar Coordination"),
    cost: 4, access: ["emperor", "landsraad"],
    agent: { deploy: 2 },
    reveal: { persuasion: 2, swords: 1, bonus: { condition: "emperor", swords: 1 } },
  },
  {
    id: "53", name: text("真言出神", "Truthtrance"),
    cost: 4, access: ["emperor", "guild", "sisterhood", "fremen"],
    reveal: { persuasion: 1 },
  },
  {
    id: "55", name: text("公开表演", "Public Spectacle"),
    cost: 4, access: ["spy"],
    agent: { condition: "spy", influence: 1 },
    reveal: { persuasion: 1, spy: 1 },
  },
  {
    id: "56", name: text("南方长老", "Southern Elders"),
    cost: 4, access: ["sisterhood", "fremen"],
    agent: { condition: "sisterhood", troops: 2 },
    reveal: { water: 1, bonus: { condition: "fremen", persuasion: 2 } },
  },
  {
    id: "58", name: text("潜行暗处", "Tread in Darkness"),
    cost: 4, access: ["landsraad", "city", "spiceTrade"],
    agent: { condition: "sisterhood", trash: 1, draw: 1 },
    reveal: { persuasion: 2, swords: 1 },
  },
  {
    id: "60", name: text("宇航公会的青睐", "Spacing Guild’s Favor"),
    cost: 5, access: ["guild", "spiceTrade"],
    agent: { draw: 1 },
    reveal: { persuasion: 2, bonus: { condition: "guild", spice: 1 } },
  },
  {
    id: "61", name: text("被俘的门泰特", "Captured Mentat"),
    cost: 5, access: ["landsraad", "spiceTrade"],
    agent: { intrigue: 1 },
    reveal: { persuasion: 1 },
  },
  {
    id: "62", name: text("颠覆顾问", "Subversive Advisor"),
    cost: 5, access: ["spy"],
    acquire: { spy: 1 },
    agent: { influence: 1, trashSelf: true },
    reveal: { persuasion: 1 },
  },
  {
    id: "63", name: text("领导力", "Leadership"),
    cost: 5, access: ["fremen", "spiceTrade"],
    agent: { condition: "sandworm", draw: 1 },
    reveal: { persuasion: 2, swords: 1, bonus: { condition: "unit", swords: 1 } },
  },
  {
    id: "64", name: text("高层人脉", "In High Places"),
    cost: 5, access: ["emperor", "sisterhood"],
    acquire: { spy: 1 },
    agent: { condition: "sisterhood", draw: 1, spy: 1 },
    reveal: { persuasion: 2, bonus: { condition: "twoSpies", persuasion: 2 } },
  },
  {
    id: "65", name: text("突击舰队", "Strike Fleet"),
    cost: 5, access: ["spy"],
    acquire: { spy: 1 },
    agent: { condition: "spy", troops: 3 },
    reveal: { persuasion: 1, swords: 3 },
  },
  {
    id: "66", name: text("背叛谋略", "Treacherous Maneuver"),
    cost: 5, access: ["emperor", "guild", "sisterhood", "fremen"],
    agent: { condition: "emperor", influence: 1, trashSelf: true },
    reveal: { persuasion: 1, intrigue: 1 },
  },
  {
    id: "67", name: text("智谋过人的契妮", "Chani, Clever Tactician"),
    cost: 5, access: ["fremen", "city", "spiceTrade"],
    agent: { condition: "threeUnits", intrigue: 1 },
    reveal: { swords: 2, bonus: { condition: "fremen", persuasion: 2 } },
  },
  {
    id: "68", name: text("航运枢纽总部", "Junction Headquarters"),
    cost: 6, access: ["landsraad", "city", "spiceTrade"],
    agent: { condition: "alliance", spice: 1 },
    reveal: { persuasion: 1, water: 1, troops: 1 },
  },
  {
    id: "69", name: text("科林斯城", "Corrinth City"),
    cost: 6, access: ["emperor", "landsraad"],
    reveal: { solari: 5 },
  },
  {
    id: "70", name: text("虔诚的斯蒂尔格", "Stilgar, the Devoted"),
    cost: 6, access: ["fremen", "city", "spiceTrade"],
    agent: { troops: 2 },
    reveal: { persuasion: 2, bonus: { condition: "fremen", persuasion: 2 } },
  },
  {
    id: "71", name: text("沙漠之力", "Desert Power"),
    cost: 6, access: ["spiceTrade"],
    agent: { condition: "maker", spice: 2 },
    reveal: { persuasion: 2 },
  },
  {
    id: "73", name: text("不计代价", "Price Is No Object"),
    cost: 6, access: ["emperor", "sisterhood"],
    acquire: { solari: 2 },
    reveal: { persuasion: 2, solari: 2 },
  },
  {
    id: "74", name: text("战士万岁", "Long Live the Fighters"),
    cost: 7, access: ["fremen", "city"],
    agent: { draw: 1, trash: 1 },
    reveal: { persuasion: 2, swords: 3 },
  },
  {
    id: "75", name: text("推翻统治", "Overthrow"),
    cost: 8, access: ["emperor", "guild", "sisterhood", "fremen"],
    acquire: { intrigue: 1 },
    agent: { influence: 1 },
    reveal: { persuasion: 2, swords: 2, troops: 1 },
  },
  {
    id: "76", name: text("领航员", "Steersman"),
    cost: 8, access: ["guild", "landsraad", "city", "spiceTrade"],
    acquire: { guild: 1 },
    agent: { draw: 1, recall: 1 },
    reveal: { persuasion: 2, spice: 2 },
  },
  {
    id: "77", name: text("指明道路", "Pointing the Way"),
    cost: 6, requires: ["bloodlines"], access: ["fremen", "city", "spiceTrade"],
    agent: { condition: "sandworm", intrigue: 1 },
    reveal: { persuasion: 1, swords: 2, bonus: { condition: "command", influence: 1 } },
  },
  {
    id: "78", name: text("可能的未来", "Possible Futures"),
    cost: 8, requires: ["bloodlines"], access: ["landsraad", "city", "spiceTrade"],
    acquire: { water: 1 },
    agent: { influence: 1, bonus: { condition: "sisterhood", troops: 2 } },
    reveal: { persuasion: 2, water: 1 },
  },
  {
    id: "80", name: text("镇压叛乱", "Quash Rebellion"),
    cost: 5, requires: ["bloodlines"], access: ["emperor", "guild", "landsraad"],
    agent: { solari: 2 },
    reveal: { swords: 2, bonus: { condition: "commander", persuasion: 2 } },
  },
  {
    id: "82", name: text("踏沙", "Sandwalk"),
    cost: 1, requires: ["bloodlines"], access: ["spiceTrade"],
    agent: { condition: "maker", draw: 1 },
    reveal: { persuasion: 1, swords: 1, bonus: { condition: "fremen", persuasion: 1 } },
  },
  {
    id: "83", name: text("萨多卡制式", "Sardaukar Standard"),
    cost: 4, requires: ["bloodlines"], access: ["emperor", "city"],
    reveal: { persuasion: 2, troops: 1 },
  },
  {
    id: "85", name: text("紧急晶丝传讯", "Urgent Shigawire"),
    cost: 2, requires: ["bloodlines"], access: ["sisterhood", "city"],
    agent: { condition: "sisterhood", draw: 1 },
    reveal: { persuasion: 1 },
  },
  {
    id: "86", name: text("计中计", "Shrouded Counsel"),
    cost: 4, requires: ["bloodlines"], access: ["spy"],
    agent: { intrigue: 1 },
    reveal: { persuasion: 1, bonus: { condition: "command", trash: 1 } },
  },
  {
    id: "87", name: text("南方信仰", "Southern Faith"),
    cost: 5, requires: ["bloodlines"], access: ["fremen", "city"],
    agent: { draw: 1 },
    reveal: { persuasion: 1, swords: 2, bonus: { condition: "command", spice: 2 } },
  },
  {
    id: "88", name: text("厄拉科斯观察站", "Arrakis Observer"),
    cost: 3, requires: ["bloodlines"], access: ["city", "spiceTrade"],
    agent: { spy: 1, bonus: { condition: "guild", spice: 1 } },
    reveal: { persuasion: 1, bonus: { condition: "spy", swords: 3 } },
  },
  {
    id: "89", name: text("夸夸其谈", "Bombast"),
    cost: 1, requires: ["bloodlines"], access: ["landsraad"],
    reveal: { persuasion: 1, bonus: { condition: "command", solari: 3, trashSelf: true } },
  },
  {
    id: "90", name: text("宇联商会的要求", "CHOAM Demands"),
    cost: 6, requires: ["bloodlines", "choam"], access: ["landsraad", "city", "spiceTrade"],
    agent: { contract: 1 },
    reveal: { condition: "fourContracts", trashSelf: true, emperor: 1, guild: 1, sisterhood: 1, fremen: 1 },
  },
  {
    id: "91", name: text("指挥中心", "Command Center"),
    cost: 3, requires: ["bloodlines"], access: ["emperor", "city"],
    agent: { condition: "emperor", troops: 1 },
    reveal: { persuasion: 1, bonus: { condition: "threeUnits", persuasion: 2 } },
  },
  {
    id: "92", name: text("腐败官员", "Corrupt Bureaucrat"),
    cost: 4, requires: ["bloodlines", "choam"], access: ["guild", "landsraad", "spy"],
    agent: { condition: "spy", contract: 1 },
    reveal: { persuasion: 2 },
  },
  {
    id: "94", name: text("交运物流", "Delivery Logistics"),
    cost: 2, requires: ["bloodlines", "choam"],
    reveal: { contract: 1 },
  },
  {
    id: "95", name: text("扰乱战术", "Disruption Tactics"),
    cost: 2, requires: ["bloodlines"], access: ["fremen", "spiceTrade"],
    reveal: { persuasion: 1, trashSelf: true, deploy: 2 },
  },
  {
    id: "96", name: text("盟友陨落", "Eliminate Allies"),
    cost: 2, requires: ["bloodlines"], access: ["spy"],
    agent: { trash: 1 },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "97", name: text("精锐部队", "Elite Forces"),
    cost: 3, requires: ["bloodlines"], access: ["emperor", "guild"],
    agent: { trash: 1, bonus: { condition: "emperor", troops: 1, deploy: 1 } },
    reveal: { persuasion: 1, swords: 1 },
  },
  {
    id: "98", name: text("精心设计的奇迹", "Engineered Miracle"),
    cost: 3, requires: ["bloodlines"], access: ["fremen", "spiceTrade"],
    agent: { water: 1 },
    reveal: { persuasion: 1, bonus: { condition: "command", persuasion: 2 } },
  },
  {
    id: "99", name: text("弗雷曼战名", "Fremen War Name"),
    cost: 4, requires: ["bloodlines"], access: ["fremen", "spiceTrade"],
    agent: { condition: "maker", troops: 1, draw: 1 },
    reveal: { persuasion: 2, bonus: { condition: "fremen", swords: 2 } },
  },
  {
    id: "100", name: text("圣战", "Holy War"),
    cost: 5, requires: ["bloodlines"], access: ["emperor", "guild", "sisterhood", "landsraad"],
    reveal: { persuasion: 1, troops: 1, bonus: { condition: "fremen", deploy: 2 } },
  },
  {
    id: "101", name: text("信念", "I Believe"),
    cost: 3, requires: ["bloodlines"], access: ["fremen", "city"],
    agent: { draw: 1 },
    reveal: { persuasion: 1, bonus: { condition: "command", troops: 2 } },
  },
  {
    id: "102", name: text("帝国王座舰", "Imperial Throneship"),
    cost: 7, requires: ["bloodlines"], access: ["emperor", "guild", "sisterhood", "landsraad", "city", "spiceTrade"],
    acquire: { emperor: 1 },
    agent: { intrigue: 1 },
    reveal: { persuasion: 2, bonus: { condition: "threeUnits", persuasion: 1, solari: 3 } },
  },
  {
    id: "104", name: text("谍报训练", "Intelligence Training"),
    cost: 3, requires: ["bloodlines"], access: ["landsraad", "city"],
    acquire: { spy: 1 },
    reveal: { persuasion: 1, swords: 1, bonus: { condition: "command", spy: 1 } },
  },
  {
    id: "106", name: text("伊克斯大使", "Ixian Ambassador"),
    cost: 4, requires: ["bloodlines", "technology"], access: ["landsraad"],
    agent: { spice: 1 },
    reveal: { persuasion: 1, bonus: { condition: "technology", influence: 1 } },
  },
  {
    id: "107", name: text("无惧祷文", "Litany Against Fear"),
    cost: 3, requires: ["bloodlines"],
    reveal: { persuasion: 2 },
  },
  {
    id: "108", name: text("商业事务", "Mercantile Affairs"),
    cost: 5, requires: ["bloodlines", "choam"], access: ["sisterhood", "city", "spiceTrade", "spy"],
    acquire: { contract: 1 },
    agent: { condition: "contract", intrigue: 1 },
    reveal: { persuasion: 2 },
  },
  {
    id: "181", name: text("货运商", "Cargo Runner"),
    cost: 3, requires: ["choam"], access: ["landsraad", "city", "spiceTrade"],
    agent: { condition: "twoContracts", draw: 1, bonus: { condition: "fourContracts", draw: 1 } },
    reveal: { persuasion: 1 },
  },
  {
    id: "182", name: text("交付协议", "Delivery Agreement"),
    cost: 5, requires: ["choam"], access: ["city"],
    agent: { contract: 1 },
    reveal: { spice: 1 },
  },
  {
    id: "183", name: text("优先合约", "Priority Contracts"),
    cost: 6, requires: ["choam"], access: ["landsraad", "spiceTrade"],
    agent: { contract: 1 },
    reveal: { spice: 2 },
  },
  {
    id: "184", name: text("星际贸易", "Interstellar Trade"),
    cost: 7, requires: ["choam"], access: ["landsraad", "city", "spiceTrade"],
    acquire: { contract: 1 },
    agent: { influence: 1 },
    reveal: { condition: "contract", persuasion: 1, bonus: { condition: "twoContracts", persuasion: 1 } },
  },
];

// Players buy from shared supplies separate from the five-card market.
export const reserveCards: Card[] = [
  {
    id: "537", name: text("暗中准备", "Prepare the Way"),
    cost: 2, copies: 8, access: ["landsraad", "city"],
    agent: { condition: "sisterhood", draw: 1 },
    reveal: { persuasion: 2 },
  },
  {
    id: "538", name: text("香料永流传", "The Spice Must Flow"),
    cost: 9, copies: 10,
    acquire: { points: 1 },
    reveal: { spice: 1 },
  },
];
