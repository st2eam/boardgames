import { expect, test } from "@playwright/test";

const rankings = "/boardgames/zh/games/dune-imperium/rankings/";

test.use({ hasTouch: true });

test("each Dune list opens the card and notes in one tap", async ({ page }) => {
  await page.goto(rankings + "#leaders");
  const table = page.getByRole("table");
  const search = page.getByRole("searchbox");
  const nav = page.getByRole("navigation", { name: "卡牌与领袖强度榜" });
  await expect(nav.locator('[href="#leaders"]')).toHaveAttribute("aria-current", "true");

  for (const [category, counts] of [
    ["leaders", [4, 2, 7, 3, 3]],
    ["cards", [16, 29, 16, 14, 5, 2]],
    ["tech", [4, 5, 3, 5, 1]],
    ["contracts", [5, 10, 11, 6, 4]],
    ["intrigues", [16, 16, 13, 11, 1]],
  ] as const) {
    const link = nav.locator(`[href="#${category}"]`);
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "true");
    await expect(search).toHaveValue("");
    await expect(table.locator("tbody tr")).toHaveCount(counts.length);
    expect(await table.locator("tbody tr").evaluateAll((rows) =>
      rows.map((row) => row.querySelectorAll("button").length),
    )).toEqual(counts);
    // A loaded thumbnail can still be clipped if WebKit uses its intrinsic height.
    const thumbnail = table.locator("tbody img").first();
    await expect(thumbnail).toHaveCSS("object-fit", "contain");
    const edgeMismatch = await thumbnail.evaluate(async (image: HTMLImageElement) => {
      await image.decode();
      const frame = image.parentElement!.getBoundingClientRect();
      const rect = image.getBoundingClientRect();
      return Math.max(...(["top", "right", "bottom", "left"] as const)
        .map((edge) => Math.abs(rect[edge] - frame[edge])));
    });
    expect(edgeMismatch, `${category} thumbnail must fit its frame`).toBeLessThanOrEqual(1);
    await table.getByRole("button").first().tap();
    const preview = page.locator("aside[aria-labelledby]");
    const image = preview.getByRole("img");
    await expect(image).toBeInViewport();
    await expect(preview.getByText("点评", { exact: true })).toBeInViewport();
    await expect(preview.getByRole("button", { name: /详情/ })).toHaveCount(0);
    await expect(preview.getByRole("link", { name: "查看原卡" })).toHaveAttribute("href", /^https:\/\/dunecardshub\.com\//);
    await expect(page.locator('a[href*="bilibili.com"], a[href*="bili2233.cn"]')).toHaveCount(0);
    await preview.getByRole("button", { name: "关闭说明" }).tap();
    await expect(preview).toBeHidden();
    await search.fill("no matching card");
    await expect(table.getByText("没有匹配的条目。")).toBeVisible();
  }

  await search.fill("Ripples in the Sand");
  const card = table.getByRole("button", { name: "沙中涟漪" });
  await card.press("Enter");
  const preview = page.getByRole("complementary", { name: /沙中涟漪/ });
  await expect(preview.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();

  await nav.locator('[href="#cards"]').click();
  await table.getByRole("button", { name: "香料永流传" }).click();
  const reserve = page.getByRole("complementary", { name: /香料永流传/ });
  await expect(reserve.getByText("未评 · 储备牌")).toBeVisible();
  await expect(reserve.getByRole("link")).toHaveCount(1);
});

test.describe("desktop rankings", () => {
  test.use({ hasTouch: false, viewport: { width: 1280, height: 800 } });

  test("hover keeps the notes compact and details remain accessible", async ({ page }) => {
    await page.goto(rankings);
    const card = page.getByRole("button", { name: "夸夸其谈" });
    await card.hover();
    const preview = page.getByRole("complementary", { name: /夸夸其谈/ });
    await expect(preview.getByText("点评", { exact: true })).toBeVisible();
    await expect(preview.getByRole("img")).toHaveCount(0);
    await card.click();
    await preview.getByRole("button", { name: "查看详情" }).click();
    await expect(preview.getByRole("img")).toBeVisible();
    await expect(preview.getByText("购买费用")).toBeVisible();
    await preview.getByRole("button", { name: "收起详情" }).click();
    await expect(preview.getByRole("img")).toHaveCount(0);
  });
});
