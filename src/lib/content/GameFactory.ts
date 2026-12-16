import type { Game, GameSummary } from "@/types/game";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { GameRepository } from "./GameRepository";
import { parseRuleDocument } from "./ruleDocument";

// Pass only this rulebook's dimensions to the client, never the image buffers.
async function ruleImageSizes(slug: string, rules: string) {
  const prefix = `/images/rules/${slug}/`;
  if (!rules.includes(prefix)) return {};
  const directory = join(process.cwd(), "public", "images", "rules", slug);
  const files = (await readdir(directory)).filter((file) =>
    /\.(svg|png|jpe?g|webp)$/i.test(file) && rules.includes(prefix + file)
  );
  return Object.fromEntries(await Promise.all(files.map(async (file) => {
    const { autoOrient } = await sharp(join(directory, file)).metadata();
    return [prefix + file, autoOrient] as const;
  })));
}

export class GameFactory {
  static async createGame(slug: string, locale: string): Promise<Game> {
    const meta = await GameRepository.getGameMeta(slug);
    const rules = await GameRepository.getGameRules(slug, locale);
    const ruleDocument = parseRuleDocument(rules);
    ruleDocument.imageSizes = await ruleImageSizes(slug, rules);
    return { meta, rules, ruleDocument };
  }

  static async createGameSummary(slug: string): Promise<GameSummary> {
    const meta = await GameRepository.getGameMeta(slug);
    const hasScore = GameRepository.hasScoreConfig(slug);
    const hasTrainer = GameRepository.hasTrainerConfig(slug);
    const hasCalculator = GameRepository.hasCalculatorConfig(slug);
    const hasPlay = GameRepository.hasPlayConfig(slug);
    const trainerConfig = hasTrainer ? await GameRepository.getTrainerConfig(slug) : null;
    return {
      slug: meta.slug,
      name: meta.name,
      players: meta.players,
      duration: meta.duration,
      difficulty: meta.difficulty,
      tags: meta.tags,
      category: meta.category,
      hasScore,
      hasTrainer,
      hasCalculator,
      hasPlay,
      trainerType: trainerConfig?.type,
      family: meta.family,
      familyOrder: meta.familyOrder,
      variantType: meta.variantType,
      requiresBase: meta.requiresBase,
      price: meta.price,
      bggRank: meta.bggRank,
    };
  }
}
