import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BASE_PATH } from "@/lib/seo";

export interface CatalogCover {
  src: string;
  srcSet?: string;
  objectPosition?: string;
}

// Keep the printed titles in frame when square artwork fills a wide card.
const coverPositions: Record<string, string> = {
  "texas-hold-em": "50% 29%",
  rummikub: "50% 16%",
  blackjack: "50% 24%",
};

interface Thumbnail {
  file: string;
  width: number;
}

function readManifest<T>(name: string): Record<string, T> {
  try {
    return JSON.parse(
      readFileSync(join(process.cwd(), "public", "data", name), "utf8")
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

export function loadCatalogCovers(slugs: string[]): Record<string, CatalogCover> {
  const originals = readManifest<string>("cover-manifest.json");
  const thumbnails = readManifest<Thumbnail[]>("cover-thumbnails.json");
  const covers: Record<string, CatalogCover> = {};

  for (const slug of slugs) {
    const extension = originals[slug];
    if (!extension) continue;

    const cover: CatalogCover = { src: `${BASE_PATH}/images/games/${slug}.${extension}` };
    if (coverPositions[slug]) cover.objectPosition = coverPositions[slug];
    const variants = thumbnails[slug];
    if (variants?.length) {
      const directory = `${BASE_PATH}/images/game-thumbnails`;
      cover.srcSet = variants.map(({ file, width }) => `${directory}/${file} ${width}w`).join(", ");
    }
    covers[slug] = cover;
  }

  return covers;
}
