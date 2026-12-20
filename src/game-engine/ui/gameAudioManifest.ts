import type { GameAudioCue } from "@/game-engine/core";

export type { GameAudioCue } from "@/game-engine/core";

type AudioPack = Record<GameAudioCue, string>;

const defaultPack: AudioPack = {
  click: "game-engine/default/click.ogg",
  action: "game-engine/default/action.ogg",
  agent: "game-engine/default/action.ogg",
  reveal: "game-engine/default/card.ogg",
  card: "game-engine/default/card.ogg",
  recruit: "game-engine/default/success.ogg",
  sandworm: "game-engine/default/action.ogg",
  spy: "game-engine/default/card.ogg",
  combat: "game-engine/default/action.ogg",
  resource: "game-engine/default/success.ogg",
  success: "game-engine/default/success.ogg",
  warning: "game-engine/default/warning.ogg",
  victory: "game-engine/default/victory.ogg",
  defeat: "game-engine/default/defeat.ogg",
  notification: "game-engine/default/notification.ogg",
};

const dunePack: AudioPack = {
  click: "game-engine/dune-imperium/click.ogg",
  action: "game-engine/dune-imperium/action.ogg",
  agent: "game-engine/dune-imperium/agent.ogg",
  reveal: "game-engine/dune-imperium/reveal.ogg",
  card: "game-engine/dune-imperium/card.ogg",
  recruit: "game-engine/dune-imperium/recruit.ogg",
  sandworm: "game-engine/dune-imperium/sandworm.ogg",
  spy: "game-engine/dune-imperium/spy.ogg",
  combat: "game-engine/dune-imperium/combat.ogg",
  resource: "game-engine/dune-imperium/resource.ogg",
  success: "game-engine/dune-imperium/success.ogg",
  warning: "game-engine/dune-imperium/warning.ogg",
  victory: "game-engine/dune-imperium/victory.ogg",
  defeat: "game-engine/dune-imperium/defeat.ogg",
  notification: "game-engine/dune-imperium/notification.ogg",
};

export function audioPackFor(pluginId: string): AudioPack {
  return pluginId === "dune-imperium" ? dunePack : defaultPack;
}

export function gameAudioUrl(file: string): string {
  const onShelf = typeof window === "undefined"
    ? process.env.NEXT_RUNTIME === "nodejs"
    : window.location.pathname.startsWith("/boardgames");
  return `${onShelf ? "/boardgames" : ""}/audio/${file}`;
}
