import type { GameAudioCue } from "@/game-engine/core";
import type { Choice } from "./state";

function choiceText(choice: Choice): string {
  return `${choice.label?.zh ?? ""} ${choice.label?.en ?? ""}`.toLowerCase();
}

/** Map a Dune choice to a behavior-specific sound without depending on UI code. */
export function duneAudioCueForChoice(choice: Choice): GameAudioCue {
  const label = choiceText(choice);
  if (choice.effect?.sandworm || label.includes("沙虫") || label.includes("sandworm")) return "sandworm";
  if (choice.effect?.troops || label.includes("征召士兵") || label.includes("recruit")) return "recruit";

  switch (choice.type) {
    case "sendAgent": return "agent";
    case "reveal":
    case "plotCourse":
    case "confirmCourse":
    case "undoCourse":
      return "reveal";
    case "buyCard":
    case "playIntrigue":
    case "discard":
    case "exchange":
    case "trash":
      return "card";
    case "commander":
    case "reenlist":
      return "recruit";
    case "spy":
    case "recall":
      return "spy";
    case "deploy":
    case "mobilize":
    case "defend":
    case "retreat":
    case "loseTroop":
      return "combat";
    case "influence":
    case "alliance":
    case "technology":
    case "useTechnology":
    case "contract":
    case "skill":
      return "resource";
    case "pass":
    case "skip":
    case "skipTurn":
    case "undo":
    case "chooseLeader":
      return "notification";
    default:
      return "action";
  }
}

