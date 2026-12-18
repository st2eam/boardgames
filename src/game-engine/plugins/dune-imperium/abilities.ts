import { imperiumChoices, payImperiumCost } from "./imperiumChoices";
import { board, makerSpaces } from "./board";
import { accessNames, factions, text, type Effect } from "./catalog";
import { allowDeployment, completeContracts, applyEffect, onTrash, removeOne, retreatOptions, retreatTroops } from "./effects";
import { cardById } from "./library";
import type { Choice, DuneState, Player } from "./state";

export function spyPairs(player: Player) {
  return player.spies.flatMap((post, index) => player.spies.slice(index + 1).map(other => post + other));
}

export function abilityChoices(state: DuneState, player: Player, source: string) {
  const printed = imperiumChoices(state, player, source);
  if (printed) return printed;
  const choices: Choice[] = [];
  const add = (zh: string, en: string, effect?: Effect, target?: string, card?: string, slot?: number) =>
    choices.push({ type: "ability", label: text(zh, en), effect, target, card, slot });
  function select(ids: string[], zh: string, en: string, test: (id: string) => boolean = () => true) {
    ids.forEach((id, slot) => {
      if (test(id)) add(zh + cardById(id).name.zh, en + cardById(id).name.en, undefined, undefined, id, slot);
    });
  }
  const access = board[state.lastLocation ?? ""]?.access;
  switch (source) {
    case "inspectTop": {
      const id = player.deck.at(-1)!;
      const face = cardById(id).name;
      add("放回牌库顶 · " + face.zh, "Keep on top of deck · " + face.en, undefined, "keepTop", id);
      add("弃掉" + face.zh, "Discard " + face.en, undefined, "discardTop", id);
      if (player.solari) add("付1索拉里摸取" + face.zh, "Draw " + face.en + " for 1 Solari",
        { solari: -1, draw: 1 }, "drawTop", id);
      return choices;
    }
    case "smuggleSpice":
      add("在图克的穴地放置1额外香料", "Add 1 bonus spice to Tuek’s Sietch", undefined, "place");
      for (const id of makerSpaces(state)) {
        if (state.spiceBonus[id] < 1) continue;
        const space = board[id];
        add("从" + space.name.zh + "拿1额外香料", "Take 1 bonus spice from " + space.name.en, { spice: 1 }, id);
      }
      break;
    case "sortThree": {
      if (player.deck.length < 3) break;
      const top = player.deck.slice(-3);
      top.forEach((face, keep) => top.forEach((other, trash) => {
        if (keep === trash) return;
        const draw = cardById(face).name;
        const remove = cardById(other).name;
        const discard = cardById(top[3 - keep - trash]).name;
        add("摸" + draw.zh + "，弃" + discard.zh + "，销毁" + remove.zh,
          "Draw " + draw.en + ", discard " + discard.en + ", trash " + remove.en, undefined, String(trash), face, keep);
      }));
      break;
    }
    case "discard12": case "discard38": case "discard43": case "discard61":
    case "discard98": case "discard101": case "discard182":
      select(player.hand, "弃掉", "Discard ");
      break;
    case "spiceInfluence":
      if (player.spice >= 3) add("支付3香料，提升1点影响力", "Pay 3 spice for 1 influence", { spice: -3, influence: 1 });
      break;
    case "transfer":
      for (const faction of factions) if (player.influence[faction])
        add(accessNames[faction].zh + "影响力 −1，另一阵营影响力 +1", accessNames[faction].en + " influence −1, another faction +1", { [faction]: -1, influence: 1 }, faction);
      break;
    case "logistics":
      add("获得1说服力", "Gain 1 persuasion", { persuasion: 1 });
      add("接受1份契约", "Accept 1 contract", { contract: 1 });
      break;
    case "forceRetreat":
      for (const rival of state.players) {
        if (rival === player) continue;
        for (const option of retreatOptions(rival, 1, 1)) choices.push({
          ...option, type: "ability", target: rival.id,
          label: text(rival.name + " · " + option.label.zh, rival.name + " · " + option.label.en),
        });
      }
      break;
    case "disruption":
      if (player.played.includes("95")) add("销毁本牌并部署部队", "Trash this card to deploy troops", { deploy: 2 }, "trash", "95");
      break;
    case "completeContract":
      for (const id of new Set(player.contracts)) {
        const face = cardById(id);
        add("完成 · " + face.name.zh, "Complete · " + face.name.en, undefined, id);
      }
      break;
    case "demands":
      if (player.played.includes("90")) add("销毁本牌，四阵营影响力各+1", "Trash to advance with all four factions",
        { emperor: 1, guild: 1, sisterhood: 1, fremen: 1 }, "trash", "90");
      break;
    case "delivery": case "priority": {
      const id = source === "delivery" ? "182" : "183";
      const spice = id === "182" ? 1 : 2;
      add("获得" + spice + "香料", "Gain " + spice + " spice", { spice });
      if (player.completedContracts >= 4 && player.played.includes(id))
        add("销毁本牌，获得1胜利点", "Trash this card for 1 VP", { points: 1 }, "trash", id);
      break;
    }
    case "miracle":
      if (player.played.includes("98")) select(state.market, "销毁本牌并获得", "Trash this to acquire ");
      break;
    case "blades": add("销毁塑钢刀，学习1项技能", "Trash Plasteel Blades to learn 1 skill"); break;
    case "vault": add("获得1张阴谋", "Gain 1 intrigue", { intrigue: 1 }); add("摸1张牌", "Draw 1 card", { draw: 1 }); break;
    case "weapons":
      for (const faction of Object.keys(player.influence) as (keyof Player["influence"])[]) {
        if (player.influence[faction]) add(accessNames[faction].zh + "影响力 −1，获得3剑", accessNames[faction].en + " influence −1 for 3 swords", { [faction]: -1, swords: 3 });
      }
      add("失去全部香料并销毁本技术", "Lose all your spice and trash this technology", undefined, "destroy");
      break;
    case "reserveTech": select(state.technologyStacks.flatMap(stack => stack.slice(-1)), "预留", "Reserve "); break;
    case "kota":
      add("获得1香料", "Gain 1 spice", { spice: 1 });
      select(player.technologies, "销毁技术，摸1张牌并获得1张阴谋 · ", "Trash for 1 card and 1 intrigue · ");
      break;
    case "irulan":
      select(state.market, "加入手牌 · ", "Take into hand · ", id => cardById(id).cost === 1);
      player.hand.forEach((id, index) => add("销毁 · " + cardById(id).name.zh, "Trash · " + cardById(id).name.en, undefined, "trash", id, index));
      break;
    case "elite": select(player.hand, "销毁手牌 · ", "Trash from hand · "); break;
    case "observer": select(player.hand, "弃牌并潜伏 · ", "Discard for deep cover · "); break;
    case "fenring":
      select(player.played, "销毁场上牌 · ", "Trash in play · ");
      add("潜伏在皇帝哨站", "Deep cover at Emperor", undefined, "emperor");
      break;
    case "research": if (player.water >= 2) add("付2水摸2张牌", "2 water for 2 cards", { water: -2, draw: 2 }); break;
    case "desperate": add("销毁技能获得3剑", "Trash skill for 3 swords", { swords: 3 }); break;
    case "withdraw": case "tactics":
      if (source === "tactics" && player.water && player.influence.fremen >= 2)
        add("付1水摸2张牌", "1 water for 2 cards", { water: -1, draw: 2 });
      for (const option of retreatOptions(player, 1, source === "withdraw" ? 1 : player.deployed + player.deployedCommanders))
        choices.push({ type: "ability", ...option, target: String(option.value) });
      break;
    case "train": {
      const step = player.training + 1;
      if (step === 1 || step === 3) add("放置间谍" + (step === 3 ? "＋2香料" : ""), "Place spy" + (step === 3 ? " +2 spice" : ""), { spy: 1, spice: step === 3 ? 2 : 0 });
      if ((step === 1 && player.solari) || step === 2 || step === 3) add("训练 · 销毁1张牌" + (step === 1 ? "（支付1索拉里）" : ""), "Train · Trash 1 card" + (step === 1 ? " (pay 1 Solari)" : ""), { trash: 1, solari: step === 1 ? -1 : 0 });
      if (step >= 4) add("征召1名士兵并放置1名间谍", "Recruit 1 troop and place 1 spy", { troops: 1, spy: 1 });
      break;
    }
    case "recallSpy": case "recallForSwords":
      for (const post of player.spies) add("召回间谍 " + post, "Recall spy " + post, { swords: source === "recallSpy" ? 2 : 3 }, post);
      break;
    case "mohiam":
      add("在兰兹拉德放置1名间谍", "Place 1 spy at a Landsraad post", undefined, "landsraad");
      if (player.spice) add("支付1香料放置1名间谍", "Pay 1 spice to place 1 spy", { spice: -1, spy: 1 });
      break;
    case "staban": case "citySpy": add("放置1名间谍", "Place 1 spy", undefined, source); break;
    case "tradeSpice": if (player.spice) add("1香料换3索拉里", "1 spice for 3 Solari", { spice: -1, solari: 3 }); break;
    case "tradeSolari": if (player.solari >= 2) add("支付2索拉里，获得1张阴谋", "Pay 2 Solari for 1 intrigue", { solari: -2, intrigue: 1 }); break;
    case "remember":
      if (player.spice && player.memories + player.garrison + player.deployed < 12)
        add("支付1香料，获得1张阴谋和1记忆", "Pay 1 spice for 1 intrigue and 1 memory", { spice: -1, intrigue: 1 });
      break;
    case "awaken": add("收回全部记忆并翻面，每收回1记忆摸1张牌", "Flip your leader and recover all memories. Draw 1 card per memory", { draw: player.memories }); break;
    case "repeat":
      if (player.water) add("付1水重复地点效果", "1 water to repeat space benefits");
      break;
    case "convert": if (player.spice) add("支付1香料，获得1水", "Pay 1 spice for 1 water", { spice: -1, water: 1 }); break;
    case "battleAgent": add("派遣特工参战", "Send this agent into combat"); break;
    case "kynes":
      if (access === "city") add("获得1索拉里", "Gain 1 Solari", { solari: 1 });
      if (access === "spiceTrade") add("获得1香料", "Gain 1 spice", { spice: 1 });
      if (access === "landsraad" && player.influence.emperor >= 2) add("获得1水", "Gain 1 water", { water: 1 });
      break;
    case "shaddam":
      add("征召1名士兵并获得1索拉里", "Recruit 1 troop and gain 1 Solari", { solari: 1, troops: 1 });
      if (player.solari >= 3) add("支付3索拉里，提升1点影响力", "Pay 3 Solari for 1 influence", { solari: -3, influence: 1 });
      break;
    case "paySpice": if (player.spice >= 4) add("4香料换1胜利点", "4 spice for 1 VP", { spice: -4, points: 1 }); break;
    case "paySolari": if (player.solari >= 6) add("6索拉里换1胜利点", "6 Solari for 1 VP", { solari: -6, points: 1 }); break;
    case "freighters": if (player.spice >= 3) add("3香料换1胜利点", "3 spice for 1 VP", { spice: -3, points: 1 }); break;
    case "paySpies":
      for (const pair of spyPairs(player)) add("召回间谍 " + pair + " 换1胜利点", "Recall spies " + pair + " for 1 VP", { points: 1 }, pair);
      break;
  }
  if (!choices.length || !["smuggleSpice", "sortThree", "discard38", "completeContract", "forceRetreat", "priority", "delivery", "logistics", "weapons", "vault", "reserveTech", "train", "kynes", "shaddam"].includes(source))
    add("跳过此项", "Skip this effect", undefined, "skip");
  return choices;
}

export function resolveAbility(state: DuneState, player: Player, source: string, choice: Choice) {
  const { target, card, effect } = choice;
  if (target === "skip") return;
  payImperiumCost(state, player, source, choice);
  if (source === "corrinth") {
    discardCard(state, player, card!);
    discardCard(state, player, target!);
  }
  const spy = (source: string) => state.tasks.unshift({ type: "spy", count: 1, source,
    ...(choice.sourceLeader && { sourceLeader: choice.sourceLeader }) });
  if (source === "inspectTop" && target === "discardTop") player.discard.push(player.deck.pop()!);
  if (source === "smuggleSpice") {
    if (target === "place") state.spiceBonus.tueksSietch++;
    else state.spiceBonus[target!]--;
  }
  if (source.startsWith("discard") && card) {
    const guild = !!cardById(card).factions?.includes("guild");
    discardCard(state, player, card);
    const rewards: Record<string, Effect> = {
      discard12: { draw: guild ? 2 : 1 }, discard38: { draw: guild ? 2 : 0 },
      discard43: { draw: 1, intrigue: Number(guild) }, discard61: { draw: 1, intrigue: 1 },
      discard98: { water: 1 }, discard101: { draw: 1 }, discard182: { contract: 1 },
    };
    applyEffect(state, player, rewards[source]);
  }
  if (source === "sortThree") {
    const top = player.deck.splice(-3);
    const keep = choice.slot!;
    const trash = Number(target);
    player.hand.push(top[keep]);
    player.discard.push(top[3 - keep - trash]);
    onTrash(state, player, top[trash]);
  }
  if (source === "forceRetreat") {
    retreatTroops(state, state.players.find(rival => rival.id === target)!, 1, choice.retreatCommanders);
  }
  if (source === "completeContract") {
    completeContracts(state, player, cardById(target!).location!, [target!]);
    const due = state.tasks.findIndex(task => task.variant === "contracts" && task.source === target);
    if (due >= 0) state.tasks.splice(due, 1);
    if (state.harvestContracts) removeOne(state.harvestContracts, target!);
  }
  if (["delivery", "priority", "demands", "disruption"].includes(source) && target === "trash" && card) {
    if (!removeOne(player.played, card)) return;
    onTrash(state, player, card);
  }
  if (source === "miracle" && card && removeOne(player.played, "98")) {
    onTrash(state, player, "98");
    state.market.splice(choice.slot!, 1, ...state.imperiumDeck.splice(-1));
    player.discard.push(card);
    (player.acquiredThisReveal ??= []).push(card);
    if (player.callToArms) applyEffect(state, player, { troops: 1 });
    applyEffect(state, player, cardById(card).acquire);
  }
  if (source === "weapons" && target === "destroy") {
    player.spice = 0;
    removeOne(player.technologies, "165");
  }
  if (source === "blades" && removeOne(player.technologies, "172")) state.tasks.unshift({ type: "skill", count: 1 });
  if (source === "reserveTech" && card) {
    player.reservedTechnology = card;
    state.technologyStacks.find(stack => stack.at(-1) === card)!.pop();
  }
  if (source === "kota" && card) {
    removeOne(player.technologies, card);
    applyEffect(state, player, { intrigue: 1, draw: 1 });
  }
  if (source === "elite" || (source === "irulan" && target === "trash")) {
    removeOne(player.hand, card!);
    onTrash(state, player, card!);
    if (source === "irulan" && cardById(card!).cost) applyEffect(state, player, { spice: 2 });
    if (source === "elite" && cardById(card!).factions?.includes("emperor")) {
      applyEffect(state, player, { intrigue: 1, troops: 1 });
      allowDeployment(state, player);
    }
  } else if (source === "irulan" && card) {
    state.market.splice(choice.slot!, 1, ...state.imperiumDeck.splice(-1));
    player.hand.push(card);
    applyEffect(state, player, cardById(card).acquire);
  }
  if (source === "observer") {
    discardCard(state, player, card!);
    spy("deep");
    if (cardById(card!).factions?.includes("guild")) applyEffect(state, player, { spice: 2 });
  }
  if (source === "fenring") {
    if (card) { removeOne(player.played, card); onTrash(state, player, card); }
    else spy("emperor");
  }
  if (source === "withdraw" || (source === "tactics" && target)) {
    const amount = Number(target ?? 1);
    retreatTroops(state, player, amount, choice.retreatCommanders);
  }
  if (source === "paySpies") for (const post of target!) removeOne(player.spies, post);
  if (source === "train") player.training = Math.min(4, player.training + 1);
  if (source === "desperate") removeOne(player.skills, "commanderDesperate");
  if (source === "remember") player.memories++;
  if (source === "awaken") { player.leader = "201"; player.memories = 0; }
  if (source === "repeat") {
    player.water--;
    const benefits = { ...board[state.lastLocation!].effect };
    for (const key of ["spice","water","solari"] as const) if ((benefits[key] ?? 0) < 0) delete benefits[key];
    applyEffect(state, player, benefits, choice.sourceLeader);
  }
  if (source === "battleAgent") {
    removeOne(state.occupants[state.lastLocation!], player.id);
    player.battleAgent = player.swordmaster ? 3 : 2;
  }
  if (source === "recallSpy" || source === "recallForSwords") {
    removeOne(player.spies, target!);
    player.recalledSpy = true;
  }
  if (source === "staban" || source === "citySpy" || target === "landsraad") spy(target!);
  applyEffect(state, player, effect, choice.sourceLeader);
  if (source === "transfer") state.tasks.at(-1)!.excluded = target;
}

export function discardCard(state: DuneState, player: Player, id: string) {
  removeOne(player.hand, id);
  player.discard.push(id);
  if (id === "60") applyEffect(state, player, { spice: 2 });
  if (id === "92") player.solari += 3;
}
