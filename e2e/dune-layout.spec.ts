import { expect, test, type Page } from "@playwright/test";

type BoundingBox = {x:number; y:number; width:number; height:number};

async function startLocalMatch(page: Page, options: { choam?: boolean; bloodlines?: boolean; technology?: boolean } = {}) {
  const { choam = true, bloodlines = true, technology = true } = options;
  await page.addInitScript(()=>{
    const random=crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto,"getRandomValues",{configurable:true,value:(bytes:Uint8Array)=>
      bytes instanceof Uint8Array && bytes.length===8 ? bytes.fill(2) : random(bytes)});
  });
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  if (choam) await page.locator('input[value="choam"]').check();
  if (bloodlines) await page.locator('input[value="bloodlines"]').check();
  if (technology && bloodlines) await page.locator('input[value="technology"]').check();
  for (let seat = 1; seat < 4; seat++) {
    await page.getByRole("button", { name: "加 AI", exact: true }).click();
  }
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  await page.locator('[data-action="chooseLeader"]').filter({hasNotText:/亚孔|科塔/}).first().click();
  await page.getByTestId("confirm-choice").click();
  await expect(page.getByTestId("dune-map")).toBeVisible({ timeout: 18_000 });
}

function overlaps(first: BoundingBox, second: BoundingBox) {
  return first.x < second.x + second.width && first.x + first.width > second.x &&
    first.y < second.y + second.height && first.y + first.height > second.y;
}

async function assertChildrenInside(page: Page, parent: ReturnType<Page["locator"]>, selector: string) {
  const parentBox = await parent.boundingBox();
  expect(parentBox).toBeTruthy();
  const children = await parent.locator(selector).evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    return { x: box.x, y: box.y, right: box.right, bottom: box.bottom };
  }));
  for (const child of children) {
    expect(child.x).toBeGreaterThanOrEqual(parentBox!.x - 1);
    expect(child.y).toBeGreaterThanOrEqual(parentBox!.y - 1);
    expect(child.right).toBeLessThanOrEqual(parentBox!.x + parentBox!.width + 1);
    expect(child.bottom).toBeLessThanOrEqual(parentBox!.y + parentBox!.height + 1);
  }
}

async function flushViewportResize(page: Page) {
  await page.evaluate(() => new Promise<void>(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
}

async function resizeTable(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  const expected = Math.min(width / 1920, height / 1080);
  await page.waitForFunction(expectedScale => {
    const root = document.querySelector<HTMLElement>('[data-testid="dune-table"]');
    return root && Math.abs(Number(getComputedStyle(root).getPropertyValue('--table-scale')) - expectedScale) < 0.001;
  }, expected, { timeout: 3000 });
  await flushViewportResize(page);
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

  for (const [width, height] of [[1920, 1080], [2560, 1440], [4669, 2176], [5120, 2386]] as const) {
    await resizeTable(page, width, height);
    const [nextField, nextSeats, nextMap, nextPanel, nextMarket, nextDock] = await Promise.all(
      [field, seats, map, panel, market, dock].map(locator => locator.boundingBox()),
    );
    expect([nextField, nextSeats, nextMap, nextPanel, nextMarket, nextDock].every(Boolean)).toBe(true);
    if (!nextField || !nextSeats || !nextMap || !nextPanel || !nextMarket || !nextDock) throw new Error("Missing desktop region");
    const nextBoxes = [nextField, nextSeats, nextMap, nextPanel, nextMarket, nextDock] as BoundingBox[];
    expect(nextSeats.y + nextSeats.height).toBeLessThanOrEqual(nextField!.y + nextField!.height + 1);
    expect(overlaps(nextSeats, nextDock)).toBe(false);
    expect(overlaps(nextMap, nextPanel)).toBe(false);
    expect(overlaps(nextMap, nextMarket)).toBe(false);
    expect(overlaps(nextPanel, nextDock)).toBe(false);
    expect(overlaps(nextMarket,nextPanel)).toBe(false);
    expect(overlaps(nextMap,nextDock)).toBe(false);
    expect(Math.abs(nextBoxes[3].width-nextBoxes[4].width)).toBeLessThan(1);
    expect(nextBoxes[3].width).toBeLessThanOrEqual(nextBoxes[2].width * .28);
    await assertChildrenInside(page, panel, ".public-contracts > button, .expansion-supply-card, .expansion-supply-empty");
    await assertChildrenInside(page, market, "button");
    expect(await panel.evaluate(node => node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1)).toBe(true);
    expect(await market.evaluate(node => node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  }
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
  const [windowBox, mapBox] = await Promise.all([table.locator(".imperium-market").boundingBox(), mapRegion.boundingBox()]);
  expect(windowBox && mapBox).toBeTruthy();
  expect(Math.abs(mapBox!.height-windowBox!.height)).toBeLessThan(1);
  expect(overlaps(mapBox!,windowBox!)).toBe(false);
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
