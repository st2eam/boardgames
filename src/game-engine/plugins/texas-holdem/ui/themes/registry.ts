import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";
import assets from "./assets.json";
import { arc, gear, transfer, type WagerStrategy } from "./wager";

export type ThemeId = keyof typeof assets;
type Translation = readonly [zh: string, en: string];
export type Theme = {
  id: ThemeId;
  title: Translation;
  detail: Translation;
  names: readonly Translation[];
  mark: string;
  wager: WagerStrategy;
  // Per-theme assets are resolved from the same manifest used by the packager.
  art: Record<string, string>;
};

export const themes: Record<ThemeId, Theme> = {
  token: {
    id: "token", title: ["TOKEN", "TOKEN"], detail: ["极简 · 数字额度", "Minimal · Numbers"],
    names: [
      ["折线", "Zig"], ["余弦", "Cosine"], ["向量", "Vector"],
      ["棱镜", "Prism"], ["像素", "Pixel"], ["轨道", "Orbit"],
      ["矩阵", "Matrix"], ["回声", "Echo"], ["斜率", "Slope"],
    ],
    mark: "M4 31L17 9H24L11 31ZM18 31L31 9H38L25 31Z",
    wager: transfer,
    art: assets.token,
  },
  forest: {
    id: "forest", title: ["松林夜局", "Pinewood Poker"], detail: ["森林 · 松果", "Forest · Pine cones"],
    names: [
      ["枫糖", "Maple"], ["栗子", "Hazel"], ["夜露", "Dew"],
      ["白桦", "Birch"], ["苔苔", "Moss"], ["山岚", "Mist"],
      ["橡果", "Acorn"], ["雪松", "Cedar"], ["琥珀", "Amber"],
    ],
    mark: "M20 3L8 18H14L5 30H35L26 18H32ZM20 30V37",
    wager: arc,
    art: assets.forest,
  },
  steam: {
    id: "steam", title: ["黄铜工坊", "Brass Works"], detail: ["蒸汽 · 齿轮", "Steam · Gears"],
    names: [
      ["夜枭", "Owl"], ["铜豆", "Cog"], ["青羽", "Azure"],
      ["发条", "Spring"], ["赤焰", "Ember"], ["银梭", "Silver"],
      ["铆钉", "Rivet"], ["涡轮", "Turbo"], ["铸铁", "Iron"],
    ],
    mark: "M16 3H24L25 8L29 10L34 9L37 16L33 20V23L36 27L32 33L27 32L24 34L23 38H16L15 33L11 31L6 32L3 26L7 22V18L3 14L7 8L12 9L15 7ZM27 20A7 7 0 1 1 13 20A7 7 0 1 1 27 20",
    wager: gear,
    art: assets.steam,
  },
};

export const allThemes = Object.values(themes);
export const defaultTheme = themes.token;

export function getTheme(id: unknown): Theme {
  return typeof id === "string" && Object.hasOwn(themes, id) ? themes[id as ThemeId] : defaultTheme;
}

export function artUrl(file: string) {
  return gameImageUrl("texas-holdem", file);
}

export function artStyle(theme: Theme) {
  return Object.fromEntries(Object.entries(theme.art).map(([role, file]) =>
    ["--" + role, 'url("' + artUrl(file) + '")']));
}

// Seat zero normally belongs to the host. Always use absolute table order,
// independent of our viewpoint, blind position and the order in the DOM.
export function portraitIndex(seat: number) {
  return (seat + 8) % 9;
}

export function seatLabel(index: number) {
  return "①②③④⑤⑥⑦⑧⑨"[index] ?? "";
}

export function displayName(theme: Theme, zh: boolean, id: string, original: string, index: number) {
  // A disconnected human retains their id even while temporarily controlled by AI.
  if (index < 0 || !/^ai-\d+$/.test(id)) return original;
  return theme.names[portraitIndex(index)][zh ? 0 : 1];
}
