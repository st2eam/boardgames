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
      add("放回" + face.zh, "Keep " + face.en, undefined, "keepTop", id);
      add("弃掉" + face.zh, "Discard " + face.en, undefined, "discardTop", id);
      if (player.solari) add("付1索拉里摸取" + face.zh, "Draw " + face.en + " for 1 Solari",
        { solari: -1, draw: 1 }, "drawTop", id);
      return choices;
    }
    case "smuggleSpice":
      add("在图克的穴地放1额外香料", "Add 1 bonus spice to Tuek’s Sietch", undefined, "place");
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
      if (player.spice >= 3) add("3香料换影响力", "3 spice for influence", { spice: -3, influence: 1 });
      break;
    case "transfer":
      for (const faction of factions) if (player.influence[faction])
        add(accessNames[faction].zh + " −1，另选阵营+1", accessNames[faction].en + " −1, another +1", { [faction]: -1, influence: 1 }, faction);
      break;
    case "logistics":
      add("获得说服力", "Gain persuasion", { persuasion: 1 });
      add("拿取契约", "Take a contract", { contract: 1 });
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
      if (player.played.includes("95")) add("销毁本牌并部署", "Trash and deploy", { deploy: 2 }, "trash", "95");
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
        add("销毁本牌换1分", "Trash for a point", { points: 1 }, "trash", id);
      break;
    }
    case "miracle":
      if (player.played.includes("98")) select(state.market, "销毁本牌并获得", "Trash this to acquire ");
      break;
    case "blades": add("销毁塑钢刀获得技能", "Trash Plasteel Blades for skill"); break;
    case "vault": add("获取阴谋", "Gain intrigue", { intrigue: 1 }); add("摸牌", "Draw", { draw: 1 }); break;
    case "weapons":
      for (const faction of Object.keys(player.influence) as (keyof Player["influence"])[]) {
        if (player.influence[faction]) add("降1影响力获得3剑 · " + faction, "-1 influence for 3 swords · " + faction, { [faction]: -1, swords: 3 });
      }
      add("失去所有香料并销毁技术", "Lose all spice and trash technology", undefined, "destroy");
      break;
    case "reserveTech": select(state.technologyStacks.flatMap(stack => stack.slice(-1)), "预留", "Reserve "); break;
    case "kota":
      add("获得香料", "Gain spice", { spice: 1 });
      select(player.technologies, "销毁技术，摸牌并获得阴谋 · ", "Recycle tech · ");
      break;
    case "irulan":
      select(state.market, "获取到手牌 · ", "Take into hand · ", id => cardById(id).cost === 1);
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
      if ((step === 1 && player.solari) || step === 2 || step === 3) add("训练 · 销毁牌", "Train · Trash", { trash: 1, solari: step === 1 ? -1 : 0 });
      if (step >= 4) add("征兵并放置间谍", "Recruit and place spy", { troops: 1, spy: 1 });
      break;
    }
    case "recallSpy": case "recallForSwords":
      for (const post of player.spies) add("召回间谍 " + post, "Recall spy " + post, { swords: source === "recallSpy" ? 2 : 3 }, post);
      break;
    case "mohiam":
      add("兰兹拉德间谍", "Landsraad spy", undefined, "landsraad");
      if (player.spice) add("付1香料放置间谍", "1 spice for spy", { spice: -1, spy: 1 });
      break;
    case "staban": case "citySpy": add("放置间谍", "Place spy", undefined, source); break;
    case "tradeSpice": if (player.spice) add("1香料换3索拉里", "1 spice for 3 Solari", { spice: -1, solari: 3 }); break;
    case "tradeSolari": if (player.solari >= 2) add("2索拉里换阴谋", "2 Solari for intrigue", { solari: -2, intrigue: 1 }); break;
    case "remember":
      if (player.spice && player.memories + player.garrison + player.deployed < 12)
        add("付1香料获得阴谋并留下记忆", "Spend spice to gain intrigue and store memory", { spice: -1, intrigue: 1 });
      break;
    case "awaken": add("收回记忆并翻面", "Recall memories and transform", { draw: player.memories }); break;
    case "repeat":
      if (player.water) add("付1水重复地点效果", "1 water to repeat space benefits");
      break;
    case "convert": if (player.spice) add("1香料换1水", "Spice for water", { spice: -1, water: 1 }); break;
    case "battleAgent": add("派特工参战", "Deploy agent"); break;
    case "kynes":
      if (access === "city") add("获得索拉里", "Gain Solari", { solari: 1 });
      if (access === "spiceTrade") add("获得香料", "Gain spice", { spice: 1 });
      if (access === "landsraad" && player.influence.emperor >= 2) add("获得水", "Gain water", { water: 1 });
      break;
    case "shaddam":
      add("征兵并获得索拉里", "Recruit and gain Solari", { solari: 1, troops: 1 });
      if (player.solari >= 3) add("付3索拉里提升影响力", "3 Solari for influence", { solari: -3, influence: 1 });
      break;
    case "paySpice": if (player.spice >= 4) add("4香料换1分", "4 spice for 1 point", { spice: -4, points: 1 }); break;
    case "paySolari": if (player.solari >= 6) add("6索拉里换1分", "6 Solari for 1 point", { solari: -6, points: 1 }); break;
    case "freighters": if (player.spice >= 3) add("3香料换1分", "3 spice for 1 point", { spice: -3, points: 1 }); break;
    case "paySpies":
      for (const pair of spyPairs(player)) add("召回间谍 " + pair + " 换1分", "Recall spies " + pair + " for 1 point", { points: 1 }, pair);
      break;
  }
  if (!choices.length || !["smuggleSpice", "sortThree", "discard38", "completeContract", "forceRetreat", "priority", "delivery", "logistics", "weapons", "vault", "reserveTech", "train", "kynes", "shaddam"].includes(source))
    add("放弃本次机会", "Skip this opportunity", undefined, "skip");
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
  const spy = (source: string) => state.tasks.unshift({ type: "spy", count: 1, source });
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
    applyEffect(state, player, benefits);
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
  applyEffect(state, player, effect);
  if (source === "transfer") state.tasks.at(-1)!.excluded = target;
}

export function discardCard(state: DuneState, player: Player, id: string) {
  removeOne(player.hand, id);
  player.discard.push(id);
  if (id === "60") applyEffect(state, player, { spice: 2 });
  if (id === "92") player.solari += 3;
}
