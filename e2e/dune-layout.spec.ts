import { expect, test, type BoundingBox, type Page } from "@playwright/test";

async function startLocalMatch(page: Page, technology = true) {
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="choam"]').check();
  await page.locator('input[value="bloodlines"]').check();
  if (technology) await page.locator('input[value="technology"]').check();
  for (let seat = 1; seat < 4; seat++) {
    await page.getByRole("button", { name: "加 AI", exact: true }).click();
  }
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  await page.locator('[data-action="chooseLeader"]').first().click();
  await page.getByTestId("confirm-choice").click();
  await expect(page.getByTestId("dune-map")).toBeVisible({ timeout: 18_000 });
}

function overlaps(first: BoundingBox, second: BoundingBox) {
  return first.x < second.x + second.width && first.x + first.width > second.x &&
    first.y < second.y + second.height && first.y + first.height > second.y;
}

test("desktop keeps the Bloodlines service panel outside the map", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "dune-desktop");
  await startLocalMatch(page, true);

  const table = page.getByTestId("dune-table");
  const map = table.getByTestId("dune-map");
  const panel = table.getByTestId("dune-public-panel");
  const market = table.locator(".imperium-market");
  const dock = table.getByTestId("dune-action-dock");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("dune-expansion-supply")).toContainText("伊克斯技术");
  await expect(panel.locator('[data-expansion-section="bloodlines"]')).toBeVisible();
  await expect(panel.locator('[data-expansion-section="technology"]')).toBeVisible();

  const boxes = await Promise.all([map, panel, market, dock].map(locator => locator.boundingBox()));
  expect(boxes.every(Boolean)).toBe(true);
  const [mapBox, panelBox, marketBox, dockBox] = boxes as BoundingBox[];
  expect(overlaps(mapBox, panelBox)).toBe(false);
  expect(overlaps(mapBox, marketBox)).toBe(false);
  expect(overlaps(panelBox, dockBox)).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("Bloodlines without Ix hides technology and mobile supply uses the modal", async ({ page }, testInfo) => {
  if (testInfo.project.name === "dune-desktop") {
    await startLocalMatch(page, false);
    const panel = page.getByTestId("dune-public-panel");
    await expect(panel.locator('[data-expansion-section="bloodlines"]')).toBeVisible();
    await expect(panel.locator('[data-expansion-section="technology"]')).toHaveCount(0);
    return;
  }

  await startLocalMatch(page, true);
  const panel = page.getByTestId("dune-public-panel");
  const trigger = page.getByTestId("dune-expansion-supply-trigger");
  await expect(trigger).toBeVisible();
  await expect(panel.getByTestId("dune-expansion-supply")).toBeHidden();
  await trigger.click();
  const dialog = page.getByTestId("dune-expansion-supply-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("萨多卡指挥官");
  await expect(dialog).toContainText("伊克斯技术");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
