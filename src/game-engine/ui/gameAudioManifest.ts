export type GameAudioCue = "click" | "action" | "card" | "success" | "warning" | "victory" | "defeat" | "notification";

type AudioPack = Record<GameAudioCue, string>;

const defaultPack: AudioPack = {
  click: "game-engine/default/click.ogg",
  action: "game-engine/default/action.ogg",
  card: "game-engine/default/card.ogg",
  success: "game-engine/default/success.ogg",
  warning: "game-engine/default/warning.ogg",
  victory: "game-engine/default/victory.ogg",
  defeat: "game-engine/default/defeat.ogg",
  notification: "game-engine/default/notification.ogg",
};

const dunePack: AudioPack = {
  click: "game-engine/dune-imperium/click.ogg",
  action: "game-engine/dune-imperium/action.ogg",
  card: "game-engine/dune-imperium/card.ogg",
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
