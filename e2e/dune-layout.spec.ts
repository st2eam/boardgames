import { expect, test, type BoundingBox, type Page } from "@playwright/test";

async function startLocalMatch(page: Page, options: { choam?: boolean; bloodlines?: boolean; technology?: boolean } = {}) {
  const { choam = true, bloodlines = true, technology = true } = options;
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  if (choam) await page.locator('input[value="choam"]').check();
  if (bloodlines) await page.locator('input[value="bloodlines"]').check();
  if (technology && bloodlines) await page.locator('input[value="technology"]').check();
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
  await startLocalMatch(page, { technology: true });

  const table = page.getByTestId("dune-table");
  const field = table.getByTestId("dune-board");
  const seats = table.locator(".dune-seats");
  const map = table.getByTestId("dune-map");
  const panel = table.getByTestId("dune-public-panel");
  const market = table.locator(".imperium-market");
  const dock = table.getByTestId("dune-action-dock");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("dune-expansion-supply")).toContainText("伊克斯技术");
  await expect(panel.locator('[data-expansion-section="bloodlines"]')).toBeVisible();
  await expect(panel.locator('[data-expansion-section="technology"]')).toBeVisible();
  await expect(table.getByTestId("dune-public-panel-mobile")).toBeHidden();
  await expect(panel.locator(".dune-contract-face > span")).toHaveCount(await panel.locator(".public-contracts > button:not(.contract-count)").count());
  expect(await panel.locator(".dune-contract-face > span").evaluateAll(nodes => nodes.every(node => {
    const style = getComputedStyle(node);
    return style.whiteSpace === "normal" && node.scrollWidth <= node.clientWidth + 1;
  }))).toBe(true);

  const boxes = await Promise.all([field, seats, map, panel, market, dock].map(locator => locator.boundingBox()));
  expect(boxes.every(Boolean)).toBe(true);
  const [fieldBox, seatsBox, mapBox, panelBox, marketBox, dockBox] = boxes as BoundingBox[];
  expect(seatsBox.y + seatsBox.height).toBeLessThanOrEqual(fieldBox.y + fieldBox.height + 1);
  expect(overlaps(seatsBox, dockBox)).toBe(false);
  expect(overlaps(mapBox, panelBox)).toBe(false);
  expect(overlaps(mapBox, marketBox)).toBe(false);
  expect(overlaps(panelBox, dockBox)).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("Bloodlines without Ix hides technology and mobile supply uses the modal", async ({ page }, testInfo) => {
  if (testInfo.project.name === "dune-desktop") {
    await startLocalMatch(page, { technology: false });
    const panel = page.getByTestId("dune-public-panel");
    await expect(panel.locator('[data-expansion-section="bloodlines"]')).toBeVisible();
    await expect(panel.locator('[data-expansion-section="technology"]')).toHaveCount(0);
    return;
  }

  await startLocalMatch(page, { technology: true });
  const panel = page.getByTestId("dune-public-panel-mobile");
  const desktopPanel = page.getByTestId("dune-public-panel");
  const trigger = page.getByTestId("dune-expansion-supply-mobile-trigger");
  const map = page.getByTestId("dune-map");
  await expect(trigger).toBeVisible();
  await expect(desktopPanel).toBeHidden();
  await expect(panel.getByTestId("dune-expansion-supply-mobile")).toBeHidden();
  const [stripBox, mapBox, triggerBox] = await Promise.all([panel.boundingBox(), map.boundingBox(), trigger.boundingBox()]);
  expect(stripBox && mapBox && triggerBox).toBeTruthy();
  expect(mapBox!.y).toBeGreaterThanOrEqual(stripBox!.y + stripBox!.height - 1);
  expect(triggerBox!.x + triggerBox!.width).toBeLessThanOrEqual(stripBox!.x + stripBox!.width + 1);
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

test("desktop reclaims the service rail when no expansion is enabled", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "dune-desktop");
  await startLocalMatch(page, { choam: false, bloodlines: false, technology: false });

  const table = page.getByTestId("dune-table");
  const window = table.locator(".arrakis-window");
  const mapRegion = table.locator(".arrakis-map-region");
  await expect(table.getByTestId("dune-public-panel")).toHaveCount(0);
  await expect(window).toHaveAttribute("data-service", "false");
  const [windowBox, mapBox] = await Promise.all([window.boundingBox(), mapRegion.boundingBox()]);
  expect(windowBox && mapBox).toBeTruthy();
  expect(mapBox!.width).toBeGreaterThan(windowBox!.width * .8);
});

test("CHOAM alone keeps only the contract rail", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "dune-desktop");
  await startLocalMatch(page, { choam: true, bloodlines: false, technology: false });

  const panel = page.getByTestId("dune-public-panel");
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute("data-expansion", "false");
  await expect(panel.locator("[data-expansion-section]")).toHaveCount(0);
  await expect(panel.locator(".public-contracts")).toBeVisible();
});
