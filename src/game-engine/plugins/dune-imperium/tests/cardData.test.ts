import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { locations } from "../board";
import { imperiumCards, intrigueCards, reserveCards, startingDeck } from "../cards";
import type { Card, Effect, Expansion } from "../catalog";
import { commanderSkills, contracts, technologies } from "../expansions";
import { navigationCards } from "../navigationCards";
import { leaders } from "../leaders";
import { cardById, describeCard, describeEffect, imageForCard } from "../library";
import { locationArtwork } from "../ui/locationArtwork";

const illustrated = [...imperiumCards, ...reserveCards, ...intrigueCards, ...leaders, ...contracts, ...technologies];
const allCards = [...illustrated, ...startingDeck, ...commanderSkills, ...navigationCards];
const timings = ["acquire", "agent", "reveal", "combat", "endgame", "passive", "round"] as const;

interface GalleryEntry {
  id: string;
  source: string;
  module?: string;
  cost?: number;
  details?: { access?: string[]; persuasion?: number; swords?: number };
  en: { name: string };
}

it("maps every base space to its own full-size local tile and keeps Tuek separate", async () => {
  expect(locations).toHaveLength(22);
  for (const place of locations) {
    const { src, width, height, windowStyle } = locationArtwork(place.id);
    const filename = place.name.en.toLowerCase().replaceAll(" ", "-");
    expect(src).toBe(`/images/game-engine/dune-imperium/locations/${filename}.webp`);
    expect(windowStyle.backgroundImage).toContain(src);
    expect(await sharp(join("public", src)).metadata()).toMatchObject({ width, height, format: "webp" });
  }
  expect(locationArtwork("tueksSietch").src).toMatch(/\/tueks-sietch\.png$/);
});

describe("Dune card data", () => {
  it("uses seven distinct starter faces and makes a ten-card starting deck", () => {
    const positions = startingDeck.map(imageForCard);
    for (const path of positions) {
      expect(path).toMatch(/starter-cards\/.+\.png$/);
      expect(existsSync(join("public", path!.slice("/boardgames/".length)))).toBe(true);
    }
    expect(positions).not.toContain(undefined);
    expect(new Set(positions).size).toBe(7);
    expect(startingDeck.reduce((size, card) => size + (card.copies ?? 1), 0)).toBe(10);
    expect(startingDeck.filter(card => card.agent?.signet).map(card => card.id)).toEqual(["signetRing"]);
    const available = new Set(startingDeck.flatMap(card => card.access ?? []));
    for (const location of locations) expect(available.has(location.access), location.id).toBe(true);
  });

  it("keeps stable identities and displays the effect of every card in both locales", () => {
    expect(new Set(allCards.map(card => card.id)).size).toBe(allCards.length);
    for (const card of allCards) {
      expect(cardById(card.id)).toEqual(card);
      for (const locale of ["en", "zh"] as const) {
        expect(card.name[locale].trim(), card.id).not.toBe("");
        const description = describeCard(card, locale);
        expect(description, card.id).not.toBe("");
        expect(description, card.id).not.toMatch(/undefined|NaN/);
      }
    }
  });

  it("distinguishes influence, card draws and optional trash effects in both languages", () => {
    const effect = { emperor: 1, draw: 2, trash: 1, bonus: { condition: "command", draw: 1 } } as const;
    expect(describeEffect(effect, "zh")).toBe("皇帝影响力 +1 · 摸2张牌 · 可销毁1张牌 · [说服力总计≥6，含已花费的说服力] 摸1张牌");
    expect(describeEffect(effect, "en")).toBe("Emperor influence +1 · Draw 2 cards · You may trash 1 card · [At least 6 persuasion, including spent persuasion] Draw 1 card");
  });

  it("keeps the basic cost, optional benefit and fallback visible on spaces", () => {
    const spaces = Object.fromEntries(locations.map(place => [place.id, place.description]));
    expect(spaces.gatherSupport.zh).toContain("还可以支付2索拉里");
    expect(spaces.gatherSupport.en).toContain("may also pay 2 Solari");
    expect(spaces.dutifulService.zh).toContain("若没有可选契约，改为获得2索拉里");
    expect(spaces.dutifulService.en).toContain("If none are available, gain 2 Solari instead");
  });

  it("distinguishes a combat icon from a separate deployment limit", () => {
    expect(describeCard(cardById("109"), "zh")).toContain("可部署部队");
    expect(describeCard(cardById("131"), "zh")).toContain("可部署至多4个单位");
    expect(describeCard(cardById("131"), "en")).toContain("Deploy up to 4 units");
  });

  it("maps 201 distinct standard and expansion faces to the matching local artwork and edition", () => {
    // Only tests read the editorial gallery. Runtime abilities never depend on ranking copy.
    const gallery: Record<string, GalleryEntry[]> = JSON.parse(
      readFileSync(join("content", "games", "dune-imperium", "rankings.json"), "utf8"),
    );
    const entries = new Map(Object.values(gallery).flat().map(entry => [entry.id, entry]));
    expect(illustrated).toHaveLength(201);
    for (const card of illustrated) {
      const entry = entries.get(card.id)!;
      expect(entry, card.id).toBeDefined();
      expect(card.name.en.split(" · ")[0]).toBe(entry.en.name.split(" · ")[0]);
      const image = imageForCard(card);
      expect(image).toBe(`/boardgames/images/tier-lists/dune-imperium/${card.id}.webp`);
      expect(existsSync(join("public", image!.slice("/boardgames/".length))), image).toBe(true);

      const required: Expansion[] = [];
      if (entry.source.includes("bloodlines-")) required.push("bloodlines");
      if (technologies.includes(card) || entry.module === "tech") required.push("technology");
      if (contracts.includes(card) || entry.module === "choam") required.push("choam");
      expect(card.requires ?? [], card.id).toEqual(required);
      entries.delete(card.id);
    }
    // Exclude the Jessica reverse and Ix starters.
    expect([...entries.keys()].sort()).toEqual([
      "201", "491", "492", "493", "494", "495", "496", "497", "498", "499", "500",
    ]);
    for (const entry of gallery.cards) {
      const card = cardById(entry.id);
      expect(card.cost).toBe(entry.cost);
      expect(card.access ?? []).toEqual(entry.details?.access ?? []);
      if (entry.details?.persuasion) expect(card.reveal?.persuasion).toBe(entry.details.persuasion);
      if (entry.details?.swords) expect(card.reveal?.swords).toBe(entry.details.swords);
    }
  });

  it("keeps the main and reserve markets separate and restricts triggers to valid spaces", () => {
    expect(imperiumCards).toHaveLength(80);
    expect(reserveCards.map(card => card.id)).toEqual(["537", "538"]);
    expect(reserveCards.map(card => card.copies)).toEqual([8, 10]);
    expect(leaders).toHaveLength(18);
    expect(leaders.filter(card => !card.agent).map(card => card.id)).toEqual(["186"]);
    expect(intrigueCards.every(card => card.agent || card.combat || card.endgame)).toBe(true);
    expect(technologies.every(card => card.cost && (card.rules || card.acquire || card.round || card.passive))).toBe(true);
    expect(commanderSkills).toHaveLength(7);
    expect(commanderSkills.every(skill => skill.copies === 2)).toBe(true);
    for (const skill of commanderSkills) {
      expect(skill.requires).toEqual(["bloodlines"]);
      expect(Boolean(skill.reveal)).not.toBe(Boolean(skill.combat));
    }
    const triggers = new Set([...locations.map(location => location.id), "harvestThree", "harvestFour", "spiceMustFlow", "alliance"]);
    expect(contracts.filter(card => !card.location).map(card => card.id)).toEqual(["501", "520"]);
    for (const contract of contracts) {
      expect(contract.acquire).toBeDefined();
      if (contract.location) expect(triggers.has(contract.location), contract.id).toBe(true);
    }
  });

  it("describes leader signets together with passive and persistent rules", () => {
    const muadDib = describeCard(cardById("180"), "zh");
    expect(muadDib).toContain("印戒");
    expect(muadDib).toContain("每次揭示");

    const piter = describeCard(cardById("187"), "zh");
    expect(piter).toContain("印戒");
    expect(piter).toContain("每轮开始时");
  });

  it("never charges an automatic effect or asks for a disabled expansion", () => {
    function checkEffect(card: Card, effect: Effect, allowsCost: boolean) {
      for (const [key, value] of Object.entries(effect)) {
        if (typeof value !== "number") continue;
        expect(Number.isInteger(value) && value !== 0, card.id).toBe(true);
        if (value < 0) {
          expect(allowsCost, card.id).toBe(true);
          expect(["water", "spice", "solari"]).toContain(key);
        }
      }
      if (effect.contract || ["contract", "twoContracts", "fourContracts"].includes(effect.condition ?? "")) {
        expect(card.requires, card.id).toContain("choam");
      }
      if (effect.condition === "commander") expect(card.requires, card.id).toContain("bloodlines");
      if (effect.condition === "technology" || effect.condition === "threeTechnology") {
        expect(card.requires, card.id).toContain("technology");
      }
      if (effect.bonus) checkEffect(card, effect.bonus, false);
    }
    for (const card of allCards) {
      for (const timing of timings) {
        const effect = card[timing];
        if (!effect) continue;
        const mayPay = timing === "round" || (intrigueCards.includes(card) && timing !== "endgame");
        checkEffect(card, effect, mayPay);
      }
    }
  });
});
