import { accessNames, factions, text, type Effect, type Text } from "./catalog";
import { cardById, describeEffect } from "./library";
import type { Choice, DuneState, Player, Task } from "./state";

export function plotChoices(player: Player) {
  const { candidates, course } = player.navigation!;
  const moves: Choice[] = [];
  if (course.length < 4) {
    for (const card of candidates) {
      if (course.includes(card)) continue;
      const name = cardById(card).name;
      moves.push({ type: "plotCourse", card, label: text("第" + (course.length + 1) + "格 · " + name.zh,
        "Slot " + (course.length + 1) + " · " + name.en) });
    }
  } else moves.push({ type: "confirmCourse", label: text("确认航线", "Confirm course") });
  if (course.length) moves.push({ type: "undoCourse", label: text("撤回上一张", "Undo last card") });
  return moves;
}

export function navigationChoices(state: DuneState, player: Player, task: Task) {
  const card = task.source!;
  const options: Choice[] = [];
  const add = (effect: Effect, label?: Text, extra?: Partial<Choice>) => {
    const name = cardById(card).name;
    options.push({ type: "navigate", card, effect, ...extra, label: text(
      name.zh + " · " + (label?.zh ?? describeEffect(effect, "zh")),
      name.en + " · " + (label?.en ?? describeEffect(effect, "en"))) });
  };
  const decline = () => add({}, text("放弃", "Decline"), { variant: "decline" });
  switch (card) {
    case "navigation1":
      add({ spice: 1 });
      if (player.solari >= 2) for (const faction of factions) {
        if (faction !== task.faction && player.influence[faction] >= 2 && player.influence[faction] < 6)
          add({ solari: -2, [faction]: 1 }, undefined, { target: faction });
      }
      break;
    case "navigation2":
      add({ spy: 1 });
      for (const post of player.spies) {
        add({ intrigue: 1, spice: 2 }, text("召回 " + post + "，获得1张阴谋和2香料",
          "Recall " + post + " for 1 intrigue and 2 spice"), { target: post });
      }
      break;
    case "navigation3":
      add({ solari: 2 }, task.slot === 4 ? text("2索拉里，此后揭示时说服力+1", "2 Solari and +1 persuasion each reveal") : undefined);
      break;
    case "navigation4":
      add({ spice: 1 });
      if (task.slot === 1 && player.water && state.reserve.includes("538"))
        add({ water: -1 }, text("付1水获得「香料永流传」", "Pay 1 water for The Spice Must Flow"), { variant: "acquire" });
      break;
    case "navigation5":
      for (const zone of ["hand", "played", "discard"] as const) {
        const from = zone === "hand" ? text("手牌", "hand") : zone === "played" ? text("已出牌", "in play") : text("弃牌堆", "discard");
        for (const target of new Set(player[zone])) {
          const face = cardById(target);
          const bonus = (face.cost ?? 0) > 0;
          add(bonus ? { spice: 2 } : {}, text("销毁" + from.zh + "「" + face.name.zh + "」" + (bonus ? "得2香料" : ""),
            "Trash " + face.name.en + " (" + from.en + ")" + (bonus ? " for 2 spice" : "")), { variant: zone, target });
        }
      }
      decline();
      break;
    case "navigation6":
      add({ troops: 1 });
      if (player.solari >= 3) add({ solari: -3, troops: 3 }, undefined, { variant: "pay" });
      break;
    case "navigation7":
      add(Object.values(state.alliances).includes(player.id) ? { spice: 1, intrigue: 1 } : { spice: 1 });
      break;
    case "navigation8":
      add(task.faction === "guild" ? { water: 1, spice: 1 } : { water: 1 });
      break;
    case "navigation9":
      add({ draw: 1 });
      if (player.spice >= 5) add({ spice: -5, points: 1 }, undefined, { variant: "pay" });
      break;
    case "navigation10":
      for (const faction of factions) {
        if (!player.influence[faction]) continue;
        const name = accessNames[faction];
        add({}, text(name.zh + " −1，再选择一个阵营+1", name.en + " −1, then choose a faction to advance"), { target: faction });
      }
      decline();
      break;
  }
  return options;
}
