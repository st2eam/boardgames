import { expect, test, type Page } from "@playwright/test";

test("Uprising gates expansions and external opponents before a local match", async ({ page }) => {
  let modelRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).hostname === "api.deepseek.com") modelRequests++;
  });
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  const seats = page.getByTestId("lobby-seat");
  const addComputer = page.getByRole("button", { name: "加 AI", exact: true });
  const start = page.getByRole("button", { name: "开始游戏", exact: true });
  await expect(seats).toHaveCount(1);
  await expect(page.getByRole("button", { name: "加热座" })).toHaveCount(0);
  const expansions = page.getByRole("group", { name: "扩展内容" });
  const contracts = expansions.locator('input[value="choam"]');
  const bloodlines = expansions.locator('input[value="bloodlines"]');
  const technology = expansions.locator('input[value="technology"]');
  await expect(expansions.getByRole("checkbox", { checked: true })).toHaveCount(0);
  await expect(technology).toBeDisabled();
  await contracts.check();
  await bloodlines.focus();
  await page.keyboard.press("Space");
  await expect(technology).toBeEnabled();
  await technology.check();
  await bloodlines.uncheck();
  await expect(technology).not.toBeChecked();
  await expect(technology).toBeDisabled();
  await expect(contracts).toBeChecked();
  await bloodlines.check();
  await expect(technology).not.toBeChecked();
  await technology.check();

  await addComputer.click();
  await expect(start).toBeDisabled();
  await addComputer.click();
  await expect(seats).toHaveCount(3);
  await expect(page.getByRole("radio", { name: "本地算法", checked: true })).toHaveCount(2);
  await expect(start).toBeEnabled();
  const firstComputer = seats.nth(1);
  await firstComputer.getByRole("radio", { name: "DeepSeek" }).check();
  await expect(seats.nth(2).getByRole("radio", { name: "本地算法" })).toBeChecked();
  await expect(start).toBeDisabled();
  await expect(page.getByTestId("lobby-actions")).toContainText("请先设置 DeepSeek 密钥");
  const settings = page.getByRole("button", { name: "设置 API 密钥" });
  await settings.click();
  const dialog = page.getByRole("dialog", { name: "设置 API Key" });
  await expect(dialog.getByLabel("API Key")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(settings).toBeFocused();
  await firstComputer.getByRole("radio", { name: "本地算法" }).check();
  await expect(settings).toBeHidden();
  await expect(start).toBeEnabled();
  await expect(start).toBeInViewport({ ratio: 1 });
  await start.click();
  const table = page.getByTestId("dune-table");
  await expect(table).toBeVisible();
  const leaderChoices = table.locator('[data-action="chooseLeader"]');
  const abilitySummaries = table.getByTestId("dune-leader-abilities");
  await expect(abilitySummaries).toHaveCount(await leaderChoices.count());
  await expect(abilitySummaries.first()).toBeVisible();
  expect((await abilitySummaries.allTextContents()).every(text => text.trim().length > 0)).toBe(true);
  const leader = table.locator('[data-testid="dune-choice"][data-action="chooseLeader"]').filter({ hasNotText: "亚孔" }).first();
  // The random start order can put both computer seats ahead of the host.
  await expect(leader).toBeEnabled({ timeout: 18_000 });
  await leader.click();
  await page.getByTestId("confirm-choice").click();
  await expect(leader).toBeHidden();
  await expect(table.getByTestId("dune-map")).toBeVisible();
  await expect(table.getByTestId("dune-action-dock")).toBeInViewport();
  const viewport = page.viewportSize()!;
  if (viewport.width > viewport.height && viewport.height <= 500) {
    const settingsButton = table.getByRole("button", { name: "设置", exact: true });
    await settingsButton.click();
    const restore = table.getByRole("button", { name: "收起棋桌" });
    await expect(restore).toBeVisible();
    expect((await table.getByTestId("dune-board").boundingBox())!.height).toBeGreaterThan(150);
    await restore.click();
    await settingsButton.click();
    await table.getByRole("button", { name: "展开棋桌" }).click();
    await expect(table.getByRole("button", { name: "全屏", exact:true })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  expect(modelRequests).toBe(0);
});

async function fixMatchSeed(page: Page, value = 2) {
  await page.addInitScript(seed => {
    const fillRandom = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto, "getRandomValues", {
      configurable: true,
      value: (bytes: Uint8Array) => bytes instanceof Uint8Array && bytes.length === 8
        ? bytes.fill(seed)
        : fillRandom(bytes),
    });
  }, value);
}

test("Y’rkoon can undo a pick and privately inspect the four ordered cards after setup", async ({ page }) => {
  await fixMatchSeed(page);
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="bloodlines"]').check();
  for (let seat = 1; seat < 4; seat++) {
    await page.getByRole("button", { name: "加 AI", exact: true }).click();
  }
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  await page.locator('[data-action="chooseLeader"]').filter({ hasText: "亚孔" }).click();
  await page.getByTestId("confirm-choice").click();
  const plan = page.getByTestId("navigation-plan");
  const candidates = plan.getByTestId("navigation-candidate");
  await expect(candidates).toHaveCount(5);
  await candidates.first().press("Enter");
  await page.locator('[data-action="undoCourse"]').click();
  await expect(candidates.first()).toBeEnabled();
  const order = [2, 1, 0, 4];
  for (const index of order) await candidates.nth(index).click();
  const confirm = page.locator('[data-action="confirmCourse"]');
  await expect(confirm).toBeInViewport({ ratio: 1 });
  const course = await plan.locator("li span").allTextContents();
  await confirm.click();
  await expect(page.locator('[data-action="reveal"]')).toBeVisible({ timeout: 18_000 });
  await page.locator('.dune-seats [data-self="true"]').click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /仅自己可见/ })).toHaveCount(4);
  for (const [index, name] of course.entries()) {
    await expect(dialog.getByRole("button", { name: /仅自己可见/ }).nth(index)).toContainText(name);
  }
});

async function startPiter(page: Page) {
  await fixMatchSeed(page, 20);
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="bloodlines"]').check();
  for (let seat = 1; seat < 4; seat++) {
    await page.getByRole("button", { name: "加 AI", exact: true }).click();
  }
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  await page.locator('[data-action="chooseLeader"]').filter({ hasText: "彼得" }).click();
  await page.getByTestId("confirm-choice").click();
  await expect(page.locator('[data-action="reveal"]')).toBeVisible({ timeout: 18_000 });
  await expect(page.getByTestId("dune-conflict-intro")).toBeHidden();
}

test("A Signet action shows the leader portrait only on the skill item", async ({ page }) => {
  await startPiter(page);
  await page.getByTestId("dune-card-signetRing").click();
  await page.getByTestId("dune-location-assemblyHall").click();
  const bar = page.getByTestId("dune-event-bar");
  await bar.locator('[data-action="sendAgent"]').first().click();
  const skill = bar.locator('[data-action="resolve"][data-source-leader="187"]');
  const portrait = skill.locator(".event-portrait");
  await expect(skill).toHaveAccessibleName(/彼得.*印戒/);
  await expect(bar.locator(".event-portrait")).toHaveCount(1);
  await expect(portrait).toBeInViewport({ ratio: 1 });
  await expect(portrait.locator("image")).toHaveAttribute("href", /187\.webp$/);
  await expect(bar.locator('[data-action="resolve"]')).toHaveCount(2);
  await skill.click();
  await expect(bar.locator(".event-portrait")).toHaveCount(0);
  await expect(bar.locator('[data-action="resolve"]')).toContainText("议事堂");
});

test("Only playable intrigues light up and the event bar stays separate", async ({ page }) => {
  await startPiter(page);
  await page.getByTestId("dune-location-secrets").click();
  const event = page.getByTestId("dune-event-bar");
  await expect(event.getByRole("checkbox")).toHaveCount(0);
  await event.locator('[data-action="sendAgent"]').first().click();
  await event.locator('[data-action="resolve"]').filter({ hasText: "地点" }).click();

  const rack = page.getByTestId("dune-intrigues");
  const ready = rack.locator('[data-playable="true"]');
  const waiting = rack.locator('[data-playable="false"]');
  await expect(rack.locator(".intrigue-card")).toHaveCount(2);
  await expect(event).toBeVisible();
  await expect(event.locator('[data-action="playIntrigue"]')).toHaveCount(0);
  await expect(ready).toBeInViewport({ ratio: 1 });
  await expect(waiting).toBeInViewport({ ratio: 1 });
  await expect(ready).toHaveAccessibleName(/诡计 · 可打出/);
  await expect(waiting).toHaveAccessibleName(/收网 · 当前不可打出/);
  expect(await rack.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await waiting.click();
  const details = page.getByRole("dialog", { name: "收网" });
  await expect(details).toBeVisible();
  await expect(details.locator('[data-action="playIntrigue"]')).toHaveCount(0);
});

test("Piter can inspect Devious with the keyboard and choose deployment over trashing", async ({ page }) => {
  await startPiter(page);
  const hand = page.getByTestId("dune-hand");
  const rack = page.getByTestId("dune-intrigues");
  const intrigue = rack.getByRole("button", { name: "扭曲阴谋 · 诡计" });
  await expect(intrigue).toHaveAttribute("data-playable", "true");
  await expect(intrigue).toBeInViewport({ ratio: 1 });
  await expect(hand.getByRole("button")).toHaveCount(5);
  await expect(hand.getByRole("button", { name: /扭曲阴谋/ })).toHaveCount(0);
  await rack.getByRole("button", { name: /查看全部密牌/ }).click();
  await expect(page.getByTestId("dune-intrigue-gallery").getByRole("button", { name: /诡计/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await intrigue.press("Enter");
  const dialog = page.getByRole("dialog", { name: "诡计" });
  await expect(dialog).toContainText("扭曲阴谋 · 谋略");
  await expect(dialog.getByRole("button", { name: /销毁匕首/ })).toBeEnabled();
  await dialog.getByRole("button", { name: /从军营部署/ }).click();
  await expect(rack).toHaveCount(0);
  await page.getByTestId("dune-battle").click();
  await page.getByRole("button", { name: "全派" }).click();
  await page.locator('[data-action="deploy"]').click();
  await expect(hand.getByRole("button")).toHaveCount(5);
  await expect(page.locator('[data-action="reveal"]')).toBeVisible();
});

test("Esmar adds a usable Sietch beside the conflict on a four-seat board", async ({ page }) => {
  await fixMatchSeed(page);
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="bloodlines"]').check();
  for (let seat = 1; seat < 4; seat++) {
    await page.getByRole("button", { name: "加 AI", exact: true }).click();
  }
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  await page.locator('[data-action="chooseLeader"]').filter({ hasText: "埃斯马" }).click();
  await page.getByTestId("confirm-choice").click();
  const sietch = page.getByTestId("dune-location-tueksSietch");
  await expect(sietch).toHaveAttribute("data-open", "true", { timeout: 18_000 });
  await expect(sietch).toBeInViewport({ ratio: 1 });
  const space = (await sietch.boundingBox())!;
  const conflict = (await page.locator(".conflict-arena").boundingBox())!;
  expect(space.x + space.width).toBeLessThanOrEqual(conflict.x);
  await expect(page.getByTestId("dune-conflict-intro")).toBeHidden();
  await sietch.press("Enter");
  await page.getByRole("button", { name: "查看版图" }).click();
  const dialog = page.getByRole("dialog", { name: "图克的穴地" });
  const image = dialog.getByRole("img", { name: "图克的穴地" });
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(dialog.getByRole("button", { name: /获得1香料/ })).toBeEnabled();
  await dialog.getByRole("button", { name: /摸1张牌/ }).click();
  await page.getByTestId("dune-battle").click();
  await expect(page.locator(".deployment")).toBeVisible();
});

test("Uprising falls back for just one failed DeepSeek decision in a mixed game", async ({ page }) => {
  test.setTimeout(45_000);
  // AI 1 drafts last and makes the first agent move, so its next model
  // request must be a different decision from the first.
  await fixMatchSeed(page);

  const requests: { seat: string; phase: string }[] = [];
  let firstDestination: string | undefined;
  await page.route("https://api.deepseek.com/**", async (route) => {
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type, x-api-key, anthropic-version",
    };
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers });
    }
    const body = route.request().postDataJSON();
    const context: {
      self: string;
      phase: string;
      legal: { index: number; location?: string }[];
    } = JSON.parse(body.messages[0].content.split("\n")[0]);
    requests.push({ seat: context.self, phase: context.phase });
    if (requests.length === 1) return route.fulfill({ status: 503, headers, body: "Unavailable" });

    const choice = context.legal.filter((option) => option.location).at(-1) ?? context.legal[0];
    if (requests.length === 2) firstDestination = choice.location;
    const stream = [
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: JSON.stringify({ index: choice.index }) } },
      { type: "content_block_stop", index: 0 },
      { type: "message_stop" },
    ].map((event) => `data: ${JSON.stringify(event)}\n\n`).join("");
    await route.fulfill({ status: 200, headers, contentType: "text/event-stream", body: stream });
  });

  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  const seats = page.getByTestId("lobby-seat");
  await expect(seats).toHaveCount(1);
  const add = page.getByRole("button", { name: "加 AI", exact: true });
  await add.click();
  await add.click();
  await seats.nth(1).getByRole("radio", { name: "DeepSeek" }).check();
  await page.getByRole("button", { name: "设置 API 密钥" }).click();
  const dialog = page.getByRole("dialog", { name: "设置 API Key" });
  await dialog.getByLabel("API Key").fill("playwright-only-placeholder");
  await dialog.getByRole("button", { name: "保存" }).click();
  await expect(seats.nth(2).getByRole("radio", { name: "本地算法" })).toBeChecked();
  await page.getByRole("button", { name: "开始游戏" }).click();
  await page.locator('[data-action="chooseLeader"]').first().click();
  await page.getByTestId("confirm-choice").click();
  await expect.poll(() => requests.length, { timeout: 25_000 }).toBeGreaterThanOrEqual(2);
  expect(requests.slice(0, 2)).toEqual([
    { seat: "ai-1", phase: "leaders" },
    { seat: "ai-1", phase: "actions" },
  ]);
  expect(firstDestination).toBeTruthy();
  await expect(page.getByTestId(`dune-location-${firstDestination}`)).toContainText("驻留 AI 1", { timeout: 10_000 });
  await page.getByRole("button", { name: "战报", exact: true }).click();
  const log = page.getByRole("dialog", { name: "战报 / 聊天" });
  await expect(log.getByText(/暂用本地决策/)).toHaveCount(1);
  expect(requests.every(({ seat }) => seat === "ai-1")).toBe(true);
});

async function resolveStartingHand(page: Page) {
  const market = page.getByTestId("dune-market");
  const effects = market.locator('[data-action="resolve"]');
  const persuasion = market.locator("header [data-resource=persuasion] strong");
  // Seek Allies has no reveal icon. The other four cards each wait for a click.
  await expect(effects).toHaveCount(4);
  const options = market.locator(".event-options");
  expect(await options.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(persuasion).toHaveText("0");
  await expect(market.locator('[data-action="pass"]')).toHaveCount(0);
  await effects.filter({ hasText: "有说服力的论点" }).click();
  await expect(persuasion).toHaveText("2");
  for (const remaining of [3, 2, 1]) {
    await expect(effects).toHaveCount(remaining);
    await effects.first().click();
  }
  await expect(effects).toHaveCount(0);
  await expect(persuasion).toHaveText("3");
}

test("Uprising keeps the hand private until confirmation and resumes pending purchases", async ({page}) => {
  await fixMatchSeed(page);
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="choam"]').check();
  for (let seat=1;seat<3;seat++) await page.getByRole("button",{name:"加 AI",exact:true}).click();
  await page.getByRole("button",{name:"开始游戏",exact:true}).click();
  await page.locator('[data-action="chooseLeader"]').filter({hasText:"杰西卡"}).first().click();
  await page.getByTestId("confirm-choice").click();
  const reveal = page.locator('[data-action="reveal"]');
  await expect(reveal).toBeVisible({timeout:18_000});
  const wall = page.getByTestId("shield-wall");
  await expect(wall).toHaveAccessibleName("盾墙完好");
  await expect(page.getByTestId("dune-conflict-intro")).toBeHidden();
  await wall.click();
  await expect(page.getByRole("dialog")).toContainText("香料精炼厂、厄拉奇恩和帝国盆地");
  await page.keyboard.press("Escape");
  await expect(wall).toBeFocused();
  const faces = page.getByTestId("dune-hand").locator('button img[src*="starter-cards/"]');
  await expect(faces).toHaveCount(5);
  await expect.poll(()=>faces.evaluateAll(images=>images.every(image=>(image as HTMLImageElement).naturalWidth>500))).toBe(true);
  await expect(reveal).toBeEnabled();
  await reveal.focus();
  await reveal.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("剩余手牌");
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(reveal).toBeFocused();
  await expect(faces).toHaveCount(5);
  await reveal.click();
  await page.getByTestId("confirm-choice").click();
  await resolveStartingHand(page);
  const offer = dialog.locator('[data-action="buyCard"]').first();
  await expect(offer).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"继续结算"}).click();
  await offer.click();
  await expect(dialog).toContainText("确认购买");
  await page.keyboard.press("Escape");
  await expect(offer).toBeVisible();
  await offer.click();
  await page.getByTestId("confirm-choice").click();
  await expect(page.getByTestId("confirm-choice")).toHaveCount(0);
});

test("contract selection can be reopened and an exposed replacement prevents undo", async ({page}) => {
  await fixMatchSeed(page);
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="choam"]').check();
  const add = page.getByRole("button",{name:"加 AI",exact:true});
  await add.click();
  await add.click();
  await page.getByRole("button",{name:"开始游戏",exact:true}).click();
  await page.locator('[data-action="chooseLeader"]').filter({hasText:"杰西卡"}).first().click();
  await page.getByTestId("confirm-choice").click();
  await expect(page.locator('[data-action="reveal"]')).toBeEnabled({timeout:18_000});
  await page.getByTestId("dune-location-dutifulService").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await dialog.getByRole("button", { name: "查看版图" }).press("Enter");
  const tile = dialog.getByRole("img", { name: "恪尽职守" });
  await expect(tile).toHaveAttribute("src", /locations\/dutiful-service\.webp$/);
  await expect.poll(() => tile.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBe(1332);
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await dialog.locator('[data-action="sendAgent"]').first().click();
  const benefit = dialog.locator('[data-action="resolve"]').filter({hasText:"地点"});
  await benefit.click();
  const offers = dialog.locator('[data-action="contract"]');
  await expect(offers.first()).toBeVisible();
  const undo = dialog.getByRole("button",{name:"撤销上一步"});
  await undo.click();
  await expect(benefit).toBeVisible();
  await expect(offers).toHaveCount(0);
  await expect(undo).toHaveCount(0);
  await benefit.click();
  await offers.first().click();
  await expect(dialog).toHaveAccessibleName("确认接受契约");
  await dialog.getByRole("button",{name:"查看棋桌"}).click();
  await page.getByRole("button",{name:"继续结算"}).click();
  await expect(offers.first()).toHaveAttribute("aria-pressed","true");
  await page.keyboard.press("Escape");
  await expect(offers.first()).toBeVisible();
  await offers.first().click();
  await page.getByTestId("confirm-choice").click();
  await expect(offers).toHaveCount(0);
  await expect(page.getByRole("button",{name:"撤销上一步"})).toHaveCount(0);
});

async function startContractGame(page: Page) {
  await fixMatchSeed(page);
  await page.goto("/boardgames/zh/games/dune-imperium-uprising/play/");
  await page.locator('input[value="choam"]').check();
  const add = page.getByRole("button",{name:"加 AI",exact:true});
  await add.click();
  await add.click();
  await page.getByRole("button",{name:"开始游戏",exact:true}).click();
  await page.locator('[data-action="chooseLeader"]').filter({hasText:"杰西卡"}).first().click();
  await page.getByTestId("confirm-choice").click();
  await expect(page.locator('[data-action="reveal"]')).toBeEnabled({timeout:18_000});
}

test("A double-click buys once before the conflict result and next reveal", async ({page})=>{
  test.setTimeout(45000);
  await startContractGame(page);
  await page.locator('[data-action="reveal"]').click();
  await page.getByTestId("confirm-choice").click();
  const market = page.getByTestId("dune-market");
  const revealed = market.locator(".market-piles section:last-of-type .reveal-row");
  await expect(revealed.locator("button")).toHaveCount(5);
  await expect(revealed.locator("button").first()).toBeInViewport({ratio:0.98});
  await expect(revealed.locator("button").last()).toBeInViewport({ratio:0.98});
  await resolveStartingHand(page);
  const offer = market.locator('[data-action="buyCard"]').first();
  await offer.hover();
  await expect(market.locator(".reveal-preview")).toBeVisible();
  await offer.dblclick({delay:200});
  await expect(market.getByTestId("dune-acquired").locator("button")).toHaveCount(1);
  await expect(market.locator("header [data-resource=persuasion] strong")).toHaveText("1");
  await expect(page.getByTestId("confirm-choice")).toHaveCount(0);
  await market.locator('[data-action="pass"]').click();
  const result = page.getByTestId("dune-result");
  await expect(result).toBeVisible({timeout:22000});
  await expect(result.locator("li")).toHaveCount(2);
  await result.getByRole("button",{name:"继续游戏"}).click();
  const intro = page.getByTestId("dune-conflict-intro");
  await expect(intro.locator(".conflict-card > span")).toHaveCount(3);
  await intro.getByRole("button").press("Enter");
  await expect(intro).toHaveCount(0);
});

test("Hagga Basin keeps the board still and previews troops before committing", async ({page})=>{
  await startContractGame(page);
  const space = page.getByTestId("dune-location-haggaBasin");
  const power = page.getByTestId("dune-persuasion").locator("strong");
  await expect(power).toHaveText("3");
  await expect(page.getByTestId("dune-conflict-intro")).toHaveCount(0);
  const card = page.getByTestId("dune-card-duneTheDesertPlanet").first();
  await card.hover();
  await expect(page.locator(".hover-card")).toBeInViewport({ratio:0.98});
  await card.click();
  const bounds = await space.boundingBox();
  await space.click();
  const bar = page.getByTestId("dune-event-bar");
  await expect(bar).toBeVisible();
  expect(await space.boundingBox()).toEqual(bounds);
  await expect(space.locator('[data-token="preview"]')).toHaveCount(1);
  await expect(bar.locator(".power-change")).toContainText("3 → 2");
  await expect(bar.locator(".blocked-worm")).toContainText("缺少制造者钩");
  await page.keyboard.press("Escape");
  await expect(space.locator('[data-token="preview"]')).toHaveCount(0);
  await expect(power).toHaveText("3");
  await expect(page.getByTestId("dune-hand").locator('[aria-pressed=true]')).toHaveCount(1);
  await space.click();
  await bar.locator('[data-action="sendAgent"]').first().click();
  await expect(power).toHaveText("2");
  await expect(space.locator(".agent-token")).toHaveCount(1);
  await bar.locator('[data-action="resolve"]').filter({ hasText: "地点" }).click();
  await page.getByTestId("dune-battle").press("Enter");
  const troops = page.locator(".deploy-controls [data-resource=troops] strong");
  const addTroop = page.getByRole("button",{name:"增加部队"});
  await addTroop.click();
  await expect(troops).toHaveText("1");
  await page.getByRole("button",{name:"减少部队"}).click();
  await expect(troops).toHaveText("0");
  await addTroop.click();
  await addTroop.click();
  await expect(addTroop).toBeDisabled();
  await page.locator('[data-action="deploy"]').click();
  await expect(page.locator(".deployment")).toHaveCount(0);
});
