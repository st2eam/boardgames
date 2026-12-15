import { expect, test } from "@playwright/test";

const rankings = "/boardgames/zh/games/dune-imperium/rankings/";

test("each Dune list keeps its video tiers, source links and search", async ({ page }) => {
  await page.goto(rankings + "#leaders");
  const table = page.getByRole("table");
  const search = page.getByRole("searchbox");
  const nav = page.getByRole("navigation", { name: "卡牌与领袖强度榜" });
  await expect(nav.locator('[href="#leaders"]')).toHaveAttribute("aria-current", "true");

  for (const [category, part, counts] of [
    ["leaders", 1, [4, 2, 7, 3, 3]],
    ["cards", 2, [16, 29, 16, 14, 5, 2]],
    ["tech", 3, [4, 5, 3, 5, 1]],
    ["contracts", 4, [5, 10, 11, 6, 4]],
    ["intrigues", 5, [16, 16, 13, 11, 1]],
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
    await expect(page.getByRole("link", { name: `B 站原片 P${part}` })).toHaveAttribute("href", `https://www.bilibili.com/video/BV1mypG6gEzx/?p=${part}`);
    await search.fill("no matching card");
    await expect(table.getByText("没有匹配的条目。")).toBeVisible();
  }

  await search.fill("Ripples in the Sand");
  const card = table.getByRole("button", { name: "沙中涟漪" });
  await card.press("Enter");
  const preview = page.getByRole("complementary", { name: /沙中涟漪/ });
  await expect(preview.getByRole("link", { name: /P5 · 00:00/ })).toHaveAttribute("href", /\?p=5&t=0$/);
  await preview.getByRole("button", { name: "查看详情" }).click();
  await expect(preview.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();

  await nav.locator('[href="#cards"]').click();
  await table.getByRole("button", { name: "香料永流传" }).click();
  const reserve = page.getByRole("complementary", { name: /香料永流传/ });
  await expect(reserve.getByText("未评 · 储备牌")).toBeVisible();
  await expect(reserve.getByRole("link")).toHaveCount(1);
});
