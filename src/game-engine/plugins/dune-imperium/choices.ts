import { troopPayments, troopZones } from "./troops";
import { navigationChoices, plotChoices } from "./navigation";
import { isTwistedIntrigue } from "./twistedIntrigues";
import { twistedOptions } from "./twistedEffects";
import { intrigueOptions } from "./intrigueOptions";
import { abilityChoices } from "./abilities";
import { activeLocations, board, locations, optionsAt, posts } from "./board";
import { accessNames, factions, text, type Text } from "./catalog";
import { applicable, commanderCost, current, retreatOptions } from "./effects";
import { cardById } from "./library";
import type { Choice, DuneState, Player, Task } from "./state";

function cardChoice(type: string, card: string, verb: Text, value?: number): Choice {
  const name = cardById(card).name;
  return { type, card, ...(value !== undefined ? { value } : {}),
    label: text(verb.zh + " " + name.zh, verb.en + " " + name.en) };
}

const variantNames: Record<string, Text> = {
  spice: text(" · 获得1香料", " · Gain 1 spice"), draw: text(" · 摸1张牌", " · Draw 1 card"),
  waterOnly: text(" · 只取水", " · Water only"),
  normal: text("", ""), refine: text(" · 精炼", " · Refine"),
  water: text(" · 额外取水", " · Buy water"), breach: text(" · 摧毁盾墙", " · Breach the Shield Wall"),
  worms: text(" · 召唤沙虫", " · Summon sandworms"),
};

function agentChoices(state: DuneState, player: Player): Choice[] {
  if (player.agents < 1) return [];
  const moves: Choice[] = [];
  const hand = [...new Set(player.hand)].map(cardById);
  for (const place of activeLocations(state)) {
    const occupants = state.occupants[place.id] ?? [];
    const spies = place.posts.filter(post => player.spies.includes(post));
    if (occupants.includes(player.id) || (occupants.length && !spies.length) ||
      (place.id === "swordmaster" && player.swordmaster)) continue;
    const variants = optionsAt(state, player, place);
    for (const card of hand) {
      if (!player.ignoreThreshold && place.threshold && player.influence[place.threshold] < 2 && card.id !== "28" &&
          !(place.id === "sietchTabr" && player.leader === "193")) continue;
      const empowered = player.empowered && card.factions?.includes("sisterhood");
      const contractAccess = card.id === "94" && player.contracts.some(id => {
        const trigger = cardById(id).location;
        return trigger?.startsWith("harvest") ? place.access === "spiceTrade" : trigger && board[trigger]?.access === place.access;
      });
      const extraAccess = player.extraAccess && ["spiceTrade", "city", "landsraad"].includes(place.access);
      if (!(extraAccess || empowered || contractAccess || (player.invitation && place.access === "emperor") || card.access?.includes(place.access) || (card.id === "signetRing" && player.technologies.includes("176") && factions.some(f => f === place.access)) || (spies.length && (card.access?.includes("spy") || player.leader === "185")))) continue;
      for (const [variant] of variants) {
        const suffix = variantNames[variant];
        for (const target of occupants.length ? spies : ["", ...spies]) {
          const recall = !target ? text("", "") : occupants.length
            ? text(" · 渗透 " + target, " · Infiltrate " + target)
            : text(" · 情报 " + target, " · Gather intel " + target);
          const second = occupants.length ? spies.find(post => post !== target) : undefined;
          if (second) moves.push({ type: "sendAgent", card: card.id, location: place.id, variant, target, intelligence: second,
            label: text(card.name.zh + " → " + place.name.zh + suffix.zh + recall.zh + "＋情报 " + second,
              card.name.en + " → " + place.name.en + suffix.en + recall.en + " + Intel " + second) });
          if (player.leader === "185" && (second || (!target && spies.length))) continue;
          moves.push({
            type: "sendAgent", card: card.id, location: place.id, variant, target,
            label: text(card.name.zh + " → " + place.name.zh + suffix.zh + recall.zh,
              card.name.en + " → " + place.name.en + suffix.en + recall.en),
          });
        }
      }
    }
  }
  return moves;
}

const skip = { type: "skip", label: text("跳过此项", "Skip this effect") };

function taskChoices(state: DuneState, player: Player, task: Task): Choice[] {
  const options = taskOptions(state, player, task);
  // A Signet agent effect invokes the leader. Its ordinary reveal does not.
  const invokesLeader = task.type === "resolve" && (task.effect?.signet || task.source === player.leader);
  const sourceLeader = task.sourceLeader ?? (invokesLeader ? player.leader : undefined);
  return sourceLeader ? options.map(option => ({ ...option, sourceLeader })) : options;
}

function taskOptions(state: DuneState, player: Player, task: Task): Choice[] {
  const choices: Choice[] = [];
  const fee = commanderCost(player);
  switch (task.type) {
    case "loseTroop":
      for (const losses of troopPayments(player, 1, false)) {
        const zone = troopZones[Object.keys(losses)[0] as keyof typeof troopZones];
        choices.push({ type: "loseTroop", losses, label: text("损失1名" + zone.zh, "Lose 1 · " + zone.en) });
      }
      break;
    case "plotCourse": return plotChoices(player);
    case "navigate": return navigationChoices(state, player, task);
    case "resolve": return [{ type: "resolve", label: task.label!, effect: task.effect, card: task.source }];
    case "ability": return abilityChoices(state, player, task.source!);
    case "discard":
      for (const id of new Set(player.hand)) choices.push(cardChoice("discard", id, text("弃掉", "Discard")));
      break;
    case "exchange":
      for (const id of new Set(player.intrigues)) choices.push(cardChoice("exchange", id, text("弃掉并补1张阴谋 ·", "Discard for 1 new intrigue ·")));
      choices.push(skip);
      break;
    case "defend":
      choices.push({ type: "defend", label: text("增援1名士兵", "Deploy 1 defender") }, skip);
      break;
    case "retreat": case "mobilize":
      for (const option of retreatOptions(player, 1, 1)) choices.push({ type: "retreat", ...option });
      if (task.type === "mobilize" && !player.noDeployment) {
        if (player.garrison > player.protectedTroops) choices.push({ type: "mobilize", label: text("部署1名士兵", "Deploy 1 troop") });
        if (player.commanders) choices.push({ type: "mobilize", target: "commander", label: text("部署1名指挥官", "Deploy 1 commander") });
      }
      choices.push(skip);
      break;
    case "alliance": {
      const faction = task.source as typeof factions[number];
      const highest = Math.max(...state.players.map(seat => seat.influence[faction]));
      for (const seat of state.players) if (seat.influence[faction] === highest)
        choices.push({ type: "alliance", target: seat.id, label: text("将同盟交给 " + seat.name, "Give the alliance to " + seat.name) });
      break;
    }
    case "influence":
      for (const faction of factions) {
        if (player.influence[faction] >= 6 || faction === task.excluded) continue;
        const name = accessNames[faction];
        choices.push({ type: task.type, target: faction, label: text(name.zh + "影响力 +1", name.en + " influence +1") });
      }
      break;
    case "spy":
      for (const post of posts) {
        const deep = ["emperor", "deep", "cover"].includes(task.source ?? "");
        if (state.players.some(other => (other === player || !deep) && other.spies.includes(post))) continue;
        if (task.source === "move" && board[state.lastLocation!].posts.includes(post)) continue;
        const nearby = locations.filter(location => location.posts.includes(post));
        if (task.source === "cover" && !board[state.lastLocation!]?.posts.includes(post)) continue;
        if (task.source === "emperor" && post !== "A") continue;
        if (task.source === "factions" && !["A","C","D"].includes(post)) continue;
        if (task.source === "citySpy" && !nearby.some(space => space.access === "city")) continue;
        if (task.source === "landsraad" && !nearby.some(space => space.access === "landsraad")) continue;
        for (const from of task.source === "move" ? [task.excluded!] : player.spies.length >= 3 - player.removedSpies ? player.spies : [""]) {
          const prefix = (from ? from + " → " : "") + post + " · ";
          choices.push({ type: "spy", target: post, variant: from, label: text(prefix + nearby.map(l => l.name.zh).join(" / "),
            prefix + nearby.map(l => l.name.en).join(" / ")) });
        }
      }
      if (task.source !== "move") choices.push(skip);
      break;
    case "contract":
      if (!task.source && !state.contracts.length && !player.personalContracts.length)
        choices.push({ type: "contract", variant: "empty", label: text("没有可选契约，获得2索拉里", "No contracts left · Gain 2 Solari") });
      for (const id of new Set(task.source === "bank" ? state.contractDeck.slice(-3) : [...state.contracts, ...player.personalContracts])) {
        if (id !== "520") choices.push(cardChoice("contract", id, text("接受", "Accept")));
        else for (const target of new Set(player.intrigues)) {
          const name = cardById(target).name;
          choices.push({ type: "contract", card: id, target,
            label: text("销毁「" + name.zh + "」，获得1张阴谋并摸1张牌", "Trash " + name.en + " for 1 new intrigue and draw 1 card") });
        }
      }
      break;
    case "deploy":
      if (player.noDeployment) return [skip];
      for (let commanders = 0; commanders <= Math.min(player.commanders, task.count); commanders++) {
        for (let troops = 0; troops <= Math.min(player.garrison - player.protectedTroops, task.count - commanders); troops++) {
          if (!commanders && !troops) continue;
          if (task.source === "combat" && Math.max(0, commanders - player.newCommanders) +
            Math.max(0, troops - player.recruited) > state.garrisonAllowance!) continue;
          choices.push({ type: "deploy", value: troops, target: String(commanders),
            label: text("部署" + [troops && troops + "名士兵", commanders && commanders + "名指挥官"].filter(Boolean).join("、"),
              "Deploy " + [troops && troops + (troops === 1 ? " troop" : " troops"),
                commanders && commanders + (commanders === 1 ? " commander" : " commanders")].filter(Boolean).join(" + ")) });
        }
      }
      choices.push({ type: "skip", label: text("不部署部队", "Keep units in the garrison") });
      break;
    case "trash":
      for (const zone of ["hand", "discard", "played"] as const) {
        const label = zone === "hand" ? text("销毁手牌", "Trash from hand") :
          zone === "played" ? text("销毁场上的牌", "Trash in play") : text("销毁弃牌堆中的牌", "Trash from discard pile");
        for (const id of new Set(player[zone])) choices.push({ ...cardChoice("trash", id, label), target: zone });
      }
      choices.push(skip);
      break;
    case "recall":
      for (const [id, occupants] of Object.entries(state.occupants)) {
        if (occupants.includes(player.id) && id !== (task.location ?? state.lastLocation)) {
          choices.push({ type: "recall", location: id, label: text("召回特工 · " + board[id].name.zh, "Recall agent · " + board[id].name.en) });
        }
      }
      break;
    case "commander":
      if (player.solari >= fee && state.commanders.includes(task.location!)) {
        choices.push({ type: "commander", location: task.location, label: text("付"+fee+"索拉里征召指挥官", "Recruit a commander for "+fee+" Solari") });
      }
      choices.push(skip);
      break;
    case "skill":
      for (const id of state.skills) if (!player.skills.includes(id)) choices.push(cardChoice("skill", id, text("学习", "Learn")));
      break;
    case "technology":
      for (const stack of [...state.technologyStacks, player.reservedTechnology ? [player.reservedTechnology] : []]) {
        if (!stack.length) continue;
        const cost = Math.max(0, cardById(stack[0]).cost! - Number(player.council) - Number(stack[0] === player.reservedTechnology) - Number(task.source === "discount"));
        if (player.spice < cost) continue;
        for (const post of stack[0] === "162" ? player.spies : [""]) {
          const price = text(
            (post ? "销毁哨站 " + post + " 的间谍，" : "") + "支付" + cost + "香料购买",
            (post ? "Trash the spy at " + post + " and pay " : "Pay ") + cost + " spice for",
          );
          choices.push({ ...cardChoice("technology", stack[0], price, cost), target: post });
        }
      }
      choices.push(skip);
      break;
  }
  return choices.length ? choices : [skip];
}

function optionalActions(state: DuneState, player: Player) {
  const choices: Choice[] = [];
  const timing = state.phase === "endgame" ? "endgame" : state.phase === "combat" ? "combat" : "agent";
  for (const id of new Set(player.intrigues)) {
    const alternatives = isTwistedIntrigue(id) ? twistedOptions(state, player, id) : intrigueOptions(state, player, id);
    if (alternatives) {
      choices.push(...alternatives);
      continue;
    }
    const effect = cardById(id)[timing];
    if (id === "133" && timing === "agent" && player.spice)
      choices.push({ ...cardChoice("playIntrigue", id, text("付1香料摸1张牌，可销毁1张牌 ·", "Pay 1 spice to draw 1 card. You may trash 1 card ·")), variant: "cunning" });
    if (id === "143" && timing === "agent") {
      state.market.forEach((face, slot) => choices.push({ ...cardChoice("playIntrigue", id, text("预留" + cardById(face).name.zh, "Reserve " + cardById(face).name.en)), slot }));
      continue;
    }
    if (id === "110" && timing === "combat") {
      for (const { label, value, retreatCommanders } of retreatOptions(player, 1, 2))
        choices.push({ ...cardChoice("playIntrigue", id, text(label.zh + "，购买技术少付1香料 ·", label.en + " for a 1 spice discount on technology ·")), value, retreatCommanders, variant:"discount" });
    }
    if (id === "118" && timing === "agent") {
      player.hand.forEach((_,slot) => choices.push({ ...cardChoice("playIntrigue", id, text("弃第"+(slot+1)+"张手牌，购买技术少付1香料 ·", "Discard card "+(slot+1)+" for a 1 spice discount on technology ·")), slot, variant:"discount" }));
    }
    if (id === "137" && timing === "agent" && player.water >= 2) {
      choices.push(cardChoice("playIntrigue", id, text("付2水，摧毁盾墙并召唤1条沙虫 ·", "Pay 2 water to breach the Shield Wall and summon 1 sandworm ·")));
      continue;
    }
    if (id === "131" && timing === "agent" && state.shieldWall)
      choices.push({ ...cardChoice("playIntrigue", id, text("摧毁盾墙 ·", "Breach the Shield Wall ·")), variant: "breach" });
    if (applicable(state, player, effect)) choices.push(cardChoice("playIntrigue", id, text("打出阴谋", "Play intrigue")));
  }
  if (state.phase === "actions") {
    for (const id of player.technologies) {
      if (id === "173" && state.turn === "reveal") continue;
      if (!player.exhausted.includes(id) && applicable(state, player, cardById(id).round))
        choices.push(cardChoice("useTechnology", id, text("启动", "Activate")));
    }
    const fee = commanderCost(player);
    if (player.reserveCommanders && !player.recruitedCommander && player.solari >= fee) {
      choices.push({ type: "reenlist", label: text("付"+fee+"索拉里重新征召指挥官", "Reenlist commander for "+fee+" Solari") });
    }
  }
  return choices;
}

function purchases(state: DuneState, player: Player): Choice[] {
  if (state.turn !== "reveal" || state.phase !== "actions") return [];
  return [...state.market, ...state.reserve, ...player.heldMarket].flatMap((id, slot) => {
    const held = slot >= state.market.length + state.reserve.length;
    const cost = Math.max(0, cardById(id).cost! - Number(held));
    return cost <= player.persuasion ? [{ ...cardChoice("buyCard", id, text(cost + "说服力购买", cost + " persuasion · Buy"), cost), slot }] : [];
  });
}

export function legalChoices(state: DuneState): Choice[] {
  if (state.phase === "finished") return [];
  const player = current(state);
  if (state.tasks.length) {
    const first = state.tasks[0];
    if (first.owner || state.phase !== "actions" || first.type === "skill" || ["sortThree", "bank", "inspectTop", "twistedDevious"].includes(first.source ?? "")) return taskChoices(state, player, first);
    const pending: Choice[] = [];
    for (const [taskIndex, task] of state.tasks.entries()) {
      if (task.owner) break;
      // Later navigation rewards cannot leapfrog a card to their left.
      if (task.type === "navigate" && state.tasks.find(item => item.type === "navigate") !== task) continue;
      const options = taskChoices(state, player, task);
      for (const option of options) {
        if (option.type === "skip" && options.length === 1 && taskIndex !== 0) continue;
        pending.push({ ...option, taskIndex, label: option.type === "skip" && state.tasks.length > 1 ?
          text("跳过 · " + taskPrompts[task.type].zh, "Skip · " + taskPrompts[task.type].en) : option.label });
      }
    }
    return [...pending, ...optionalActions(state, player), ...purchases(state, player)];
  }
  if (state.phase === "leaders") return state.leaders.map(id => cardChoice("chooseLeader", id, text("选择", "Choose")));
  const choices = optionalActions(state, player);
  if (state.phase === "actions" && state.turn === "choose") {
    if (player.hand.includes("107")) choices.push(cardChoice("skipTurn", "107", text("摸1张牌并跳过本回合", "Draw 1 card and skip this turn")));
    return [...agentChoices(state, player), ...choices, { type: "reveal", label: text("揭示剩余手牌", "Reveal remaining hand") }];
  }
  choices.push(...purchases(state, player));
  const label = state.phase === "combat" ? text("本次不打出战斗阴谋", "Pass this combat opportunity")
    : state.phase === "endgame" ? text("结束终局行动", "Finish endgame actions")
      : state.turn === "reveal" ? text("结束揭示", "Finish reveal") : text("结束行动", "End turn");
  return [...choices, { type: "pass", label }];
}

const taskPrompts: Record<Task["type"], Text> = {
  loseTroop: text("选择损失的部队", "Choose a troop to lose"),
  plotCourse: text("按顺序选择4张导航牌", "Choose 4 Navigation cards in order"),
  navigate: text("结算导航牌", "Resolve Navigation"),
  resolve: text("选择下一项要结算的效果", "Choose the next effect"),
  ability: text("选择效果", "Choose an effect"), defend: text("是否派兵增援？", "Deploy a defender?"), discard: text("选择要弃掉的手牌", "Choose a card to discard"),
  exchange: text("可弃1张阴谋，再获得1张阴谋", "You may discard 1 intrigue for a new one"), mobilize: text("部署或撤退", "Deploy or retreat"),
  retreat: text("撤退", "Retreat"), alliance: text("决定同盟归属", "Choose alliance holder"),
  commander: text("是否征召指挥官？", "Recruit this commander?"),
  skill: text("选择指挥官技能", "Choose a commander skill"),
  spy: text("选择放置间谍的哨站", "Choose a spy post"), recall: text("召回另一名特工", "Recall another agent"),
  contract: text("选择契约", "Choose a contract"), influence: text("选择一个阵营提升1点影响力", "Choose a faction to gain 1 influence"),
  technology: text("可购买1项技术", "You may buy 1 technology"),
  deploy: text("选择参战单位", "Deploy to the conflict"), trash: text("选择要销毁的牌", "Choose a card to trash"),
};
export function promptFor(state: DuneState): Text {
  if (state.tasks.length) return taskPrompts[state.tasks[0].type];
  if (state.phase === "leaders") return text("选择你的领袖", "Choose your leader");
  if (state.phase === "combat") return text("打出战斗阴谋或跳过", "Play a combat intrigue or pass");
  if (state.phase === "endgame") return text("打出终局阴谋或结束终局行动", "Play an endgame intrigue or finish");
  if (state.phase === "finished") return text("对局结束", "Game over");
  if (state.turn === "reveal") return text("购买卡牌或结束揭示", "Buy cards or finish your reveal");
  if (state.turn === "agent") return text("使用额外能力或结束行动", "Use an ability or end turn");
  return text("派遣特工或揭示手牌", "Send an agent or reveal your hand");
}
