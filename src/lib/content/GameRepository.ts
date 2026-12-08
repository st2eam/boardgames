import type {
  GameMeta,
  ScoreConfig,
  TrainerConfig,
  CalculatorConfig,
  PlayConfig,
} from "@/types/game";
import type { Rankings } from "@/types/rankings";
import { loadJson, loadMarkdown, fileExists } from "./markdown";

const metaCache = new Map<string, GameMeta>();

export class GameRepository {
  static async getAllGameSlugs(): Promise<string[]> {
    return loadJson<string[]>("index.json");
  }

  static async getGameMeta(slug: string): Promise<GameMeta> {
    if (metaCache.has(slug)) return metaCache.get(slug)!;
    const raw = loadJson<Omit<GameMeta, "slug">>(slug, "meta.json");
    const meta = { ...raw, slug };
    metaCache.set(slug, meta);
    return meta;
  }

  static async getGameRules(slug: string, locale: string): Promise<string> {
    return loadMarkdown(slug, locale, "rules.md");
  }

  static hasTutorial(slug: string, locale: string): boolean {
    return fileExists(slug, locale, "tutorial.md");
  }

  static getTutorial(slug: string, locale: string): string | null {
    return this.hasTutorial(slug, locale) ? loadMarkdown(slug, locale, "tutorial.md") : null;
  }

  static hasRankings(slug: string): boolean {
    return fileExists(slug, "rankings.json");
  }

  static getRankings(slug: string): Rankings | null {
    return this.hasRankings(slug) ? loadJson<Rankings>(slug, "rankings.json") : null;
  }

  static async getScoreConfig(slug: string): Promise<ScoreConfig | null> {
    if (!fileExists(slug, "score.json")) {
      return null;
    }
    return loadJson<ScoreConfig>(slug, "score.json");
  }

  static hasScoreConfig(slug: string): boolean {
    return fileExists(slug, "score.json");
  }

  static async getTrainerConfig(slug: string): Promise<TrainerConfig | null> {
    if (!fileExists(slug, "trainer.json")) {
      return null;
    }
    return loadJson<TrainerConfig>(slug, "trainer.json");
  }

  static hasTrainerConfig(slug: string): boolean {
    return fileExists(slug, "trainer.json");
  }

  static async getCalculatorConfig(slug: string): Promise<CalculatorConfig | null> {
    if (!fileExists(slug, "calculator.json")) {
      return null;
    }
    return loadJson<CalculatorConfig>(slug, "calculator.json");
  }

  static hasCalculatorConfig(slug: string): boolean {
    return fileExists(slug, "calculator.json");
  }

  static hasPlayConfig(slug: string): boolean {
    return fileExists(slug, "play.json");
  }

  static async getPlayConfig(slug: string): Promise<PlayConfig | null> {
    if (!this.hasPlayConfig(slug)) {
      return null;
    }
    return loadJson<PlayConfig>(slug, "play.json");
  }

  static async getFamilyGames(family: string): Promise<GameMeta[]> {
    const slugs = await this.getAllGameSlugs();
    const result: GameMeta[] = [];
    for (const slug of slugs) {
      try {
        const meta = await this.getGameMeta(slug);
        if (meta.family === family) {
          result.push(meta);
        }
      } catch {
        // skip
      }
    }
    return result;
  }

  static async getAllTags(): Promise<string[]> {
    const slugs = await this.getAllGameSlugs();
    const tagSet = new Set<string>();
    for (const slug of slugs) {
      try {
        const meta = await this.getGameMeta(slug);
        meta.tags.forEach((tag) => tagSet.add(tag));
      } catch {
        // Skip games with invalid meta
      }
    }
    return Array.from(tagSet).sort();
  }
}
