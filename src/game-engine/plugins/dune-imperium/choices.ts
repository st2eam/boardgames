import { board, locations, optionsAt, posts } from "./board";
import { accessNames, factions, text, type Text } from "./catalog";
import { applicable, current } from "./effects";
import { cardById } from "./library";
import type { Choice, DuneState, Player, Task } from "./state";

function cardChoice(type: string, card: string, verb: Text, value?: number): Choice {
  const name = cardById(card).name;
  return { type, card, ...(value !== undefined ? { value } : {}),
    label: text(verb.zh + " " + name.zh, verb.en + " " + name.en) };
}

const variantNames: Record<string, Text> = {
  normal: text("", ""), refine: text(" · 精炼", " · Refine"),
  water: text(" · 额外取水", " · Buy water"), breach: text(" · 拆墙", " · Breach wall"),
  worms: text(" · 召唤沙虫", " · Summon worms"),
};

function agentChoices(state: DuneState, player: Player): Choice[] {
  if (player.agents < 1) return [];
  const moves: Choice[] = [];
  const hand = [...new Set(player.hand)].map(cardById);
  for (const place of locations) {
    const occupants = state.occupants[place.id] ?? [];
    const spies = place.posts.filter(post => player.spies.includes(post));
    if (occupants.includes(player.id) || (occupants.length && !spies.length) ||
      (place.threshold && player.influence[place.threshold] < 2) ||
      (place.id === "swordmaster" && player.swordmaster)) continue;
    const variants = optionsAt(state, player, place);
    for (const card of hand) {
      if (!(card.access?.includes(place.access) || (spies.length && card.access?.includes("spy")))) continue;
      for (const [variant] of variants) {
        const suffix = variantNames[variant];
        for (const target of occupants.length ? spies : ["", ...spies]) {
          const recall = !target ? text("", "") : occupants.length
            ? text(" · 渗透 " + target, " · Infiltrate " + target)
            : text(" · 情报 " + target, " · Gather intel " + target);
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

const skip = { type: "skip", label: text("放弃本次机会", "Skip this opportunity") };

function taskChoices(state: DuneState, player: Player, task: Task): Choice[] {
  const choices: Choice[] = [];
  switch (task.type) {
    case "influence":
      for (const faction of factions) {
        if (player.influence[faction] >= 6) continue;
        const name = accessNames[faction];
        choices.push({ type: task.type, target: faction, label: text(name.zh + " +1", name.en + " +1") });
      }
      break;
    case "spy":
      if (player.spies.length < 3) {
        for (const post of posts) {
          if (state.players.some(other => other.spies.includes(post))) continue;
          const nearby = locations.filter(location => location.posts.includes(post));
          const prefix = post + " · ";
          choices.push({ type: "spy", target: post, label: text(prefix + nearby.map(l => l.name.zh).join(" / "),
            prefix + nearby.map(l => l.name.en).join(" / ")) });
        }
      }
      break;
    case "contract":
      for (const id of state.contracts) {
        if (id !== "520") choices.push(cardChoice("contract", id, text("接受", "Accept")));
        else for (const target of new Set(player.intrigues)) {
          const name = cardById(target).name;
          choices.push({ type: "contract", card: id, target,
            label: text("销毁「" + name.zh + "」换阴谋并摸1牌", "Trash " + name.en + " for a new intrigue and draw 1") });
        }
      }
      break;
    case "deploy":
      for (let commanders = 0; commanders <= Math.min(player.commanders, task.count); commanders++) {
        for (let troops = 0; troops <= Math.min(player.garrison, task.count - commanders); troops++) {
          if (!commanders && !troops) continue;
          choices.push({ type: "deploy", value: troops, target: String(commanders),
            label: text("部署 " + troops + " 兵" + (commanders ? "、" + commanders + " 指挥官" : ""),
              "Deploy " + troops + " troops" + (commanders ? " + " + commanders + " commanders" : "")) });
        }
      }
      choices.push({ type: "skip", label: text("保留在军营", "Keep in garrison") });
      break;
    case "trash":
      for (const zone of ["hand", "discard", "played"] as const) {
        const label = zone === "hand" ? text("销毁手牌", "Trash from hand") :
          zone === "played" ? text("销毁已出牌", "Trash in play") : text("销毁弃牌", "Trash from discard");
        for (const id of new Set(player[zone])) choices.push({ ...cardChoice("trash", id, label), target: zone });
      }
      choices.push(skip);
      break;
    case "recall":
      for (const [id, occupants] of Object.entries(state.occupants)) {
        if (occupants.includes(player.id) && id !== (task.location ?? state.lastLocation)) {
          choices.push({ type: "recall", location: id, label: text("召回 · " + board[id].name.zh, "Recall · " + board[id].name.en) });
        }
      }
      break;
    case "commander":
      if (player.solari >= 2 && state.commanders.includes(task.location!)) {
        choices.push({ type: "commander", location: task.location, label: text("付2索拉里招募指挥官", "Recruit commander for 2 Solari") });
      }
      choices.push(skip);
      break;
    case "skill":
      for (const id of state.skills) if (!player.skills.includes(id)) choices.push(cardChoice("skill", id, text("学习", "Learn")));
      break;
    case "technology":
      for (const stack of state.technologyStacks) {
        if (!stack.length) continue;
        const cost = Math.max(0, cardById(stack[0]).cost! - Number(player.council));
        if (player.spice >= cost) choices.push(cardChoice("technology", stack[0], text(cost + "香料购入", cost + " spice · Buy"), cost));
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
    const effect = cardById(id)[timing];
    if (applicable(state, player, effect)) choices.push(cardChoice("playIntrigue", id, text("使用阴谋", "Play intrigue")));
  }
  if (state.phase === "actions") {
    for (const id of player.technologies) {
      if (!player.exhausted.includes(id) && applicable(state, player, cardById(id).round))
        choices.push(cardChoice("useTechnology", id, text("启动", "Activate")));
    }
    if (player.reserveCommanders && !player.recruitedCommander && player.solari >= 2) {
      choices.push({ type: "reenlist", label: text("付2索拉里重新征召指挥官", "Reenlist commander for 2 Solari") });
    }
  }
  return choices;
}

export function legalChoices(state: DuneState): Choice[] {
  if (state.phase === "finished") return [];
  const player = current(state);
  if (state.tasks.length) return taskChoices(state, player, state.tasks[0]);
  if (state.phase === "leaders") return state.leaders.map(id => cardChoice("chooseLeader", id, text("选择", "Choose")));
  const choices = optionalActions(state, player);
  if (state.phase === "actions" && state.turn === "choose") {
    return [...agentChoices(state, player), ...choices, { type: "reveal", label: text("揭示剩余手牌", "Reveal remaining hand") }];
  }
  if (state.turn === "reveal" && state.phase === "actions") {
    for (const id of [...state.market, ...state.reserve]) {
      const cost = cardById(id).cost!;
      if (cost <= player.persuasion) choices.push(cardChoice("buyCard", id, text(cost + "说服力购入", cost + " persuasion · Buy"), cost));
    }
  }
  const label = state.phase === "combat" ? text("跳过战斗响应", "Pass combat priority")
    : state.phase === "endgame" ? text("确认终局分数", "Confirm final score")
      : state.turn === "reveal" ? text("结束揭示", "Finish reveal") : text("结束行动", "End turn");
  return [...choices, { type: "pass", label }];
}

const taskPrompts: Record<Task["type"], Text> = {
  commander: text("是否招募指挥官？", "Recruit this commander?"),
  skill: text("选择指挥官技能", "Choose a commander skill"),
  spy: text("选择间谍观察哨", "Choose a spy post"), recall: text("召回另一名特工", "Recall another agent"),
  contract: text("挑选契约", "Choose a contract"), influence: text("提升一项影响力", "Advance one faction"),
  technology: text("可购买一项技术", "Acquire a technology"),
  deploy: text("选择参战单位", "Deploy to the conflict"), trash: text("选择要销毁的牌", "Choose a card to trash"),
};
export function promptFor(state: DuneState): Text {
  if (state.tasks.length) return taskPrompts[state.tasks[0].type];
  if (state.phase === "leaders") return text("选择你的领袖", "Choose your leader");
  if (state.phase === "combat") return text("打出战斗阴谋或跳过", "Play a combat intrigue or pass");
  if (state.phase === "endgame") return text("结算终局阴谋", "Resolve endgame intrigues");
  if (state.phase === "finished") return text("对局结束", "Game over");
  if (state.turn === "reveal") return text("购买卡牌或结束揭示", "Acquire cards or finish reveal");
  if (state.turn === "agent") return text("使用额外能力或结束行动", "Use an ability or end turn");
  return text("派遣特工或揭示手牌", "Send an agent or reveal");
}
