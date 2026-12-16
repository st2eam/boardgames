import { Assets, Texture } from "pixi.js";
import { FULL_GAME_ROLES } from "../../cards";
import { cardBackUrl, cardFaceUrl } from "../cardArt";

export type LoveLetterTextures = {
  back: Texture;
  ranks: Map<number, Texture>;
};

let cache: LoveLetterTextures | null = null;
let loading: Promise<LoveLetterTextures> | null = null;

export async function loadLoveLetterTextures(): Promise<LoveLetterTextures> {
  if (cache) return cache;
  if (loading) return loading;

  loading = (async () => {
    const back = cardBackUrl();
    const faces = FULL_GAME_ROLES.map((role, rank) => cardFaceUrl(rank, role));
    await Assets.load([back, ...faces]);

    cache = {
      back: Assets.get(back),
      ranks: new Map(faces.map((url, rank) => [rank, Assets.get<Texture>(url)])),
    };
    return cache;
  })();

  try {
    return await loading;
  } catch (e) {
    loading = null;
    throw e;
  }
}

export function textureForCard(
  textures: LoveLetterTextures | null,
  rank: number,
  faceDown: boolean,
): Texture | null {
  if (!textures) return null;
  if (faceDown) return textures.back;
  return textures.ranks.get(rank) ?? null;
}
