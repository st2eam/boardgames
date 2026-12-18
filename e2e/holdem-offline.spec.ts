import { expect, test, type Page } from "@playwright/test";

async function openLobby(page: Page, seedByte = 2) {
  // Fix the deal without replacing room IDs. The default gives the host the button heads-up.
  await page.addInitScript((seed) => {
    const random = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto, "getRandomValues", {
      configurable: true,
      value: (bytes: Uint8Array) => bytes instanceof Uint8Array && bytes.length === 8
        ? bytes.fill(seed)
        : random(bytes),
    });
  }, seedByte);
  // The delayed-artwork test deliberately holds an image until after play
  // begins. Waiting for window.load here can deadlock that test in WebKit.
  await page.goto("/boardgames/zh/games/texas-hold-em/play/", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("lobby-seat")).toHaveCount(1);
}

test("Hold'em plays through showdown and deals again offline without a model key", async ({ page, context }) => {
  let modelRequests = 0;
  await page.route("https://api.deepseek.com/**", (route) => {
    modelRequests++;
    return route.abort();
  });
  await openLobby(page);
  const seats = page.getByTestId("lobby-seat");
  const start = page.getByRole("button", { name: "开始游戏", exact: true });
  await expect(start).toBeDisabled();
  await page.getByRole("button", { name: "加 AI", exact: true }).click();
  await expect(seats).toHaveCount(2);
  const local = seats.nth(1).getByRole("radio", { name: "本地算法" });
  await expect(local).toBeChecked();
  await expect(start).toBeEnabled();
  await seats.nth(1).getByRole("radio", { name: "DeepSeek" }).check();
  await expect(start).toBeDisabled();
  await expect(page.getByTestId("lobby-actions")).toContainText("请先设置 DeepSeek 密钥");
  await local.check();
  await expect(page.getByRole("button", { name: "设置 API 密钥" })).toBeHidden();
  await expect(start).toBeEnabled();

  await context.setOffline(true);
  await start.press("Enter");
  const opponent = page.getByTestId("holdem-seat-rail");
  await expect(opponent.getByTitle("大盲")).toBeAttached();
  const amount = page.getByRole("slider", { name: "加注至" });
  await expect(amount).toBeEnabled();
  await amount.press("ArrowRight");
  await expect(page.getByRole("spinbutton", { name: "加至" })).toHaveValue("5");

  // Checking/calling lets the local opponent act on every street without
  // depending on its precise bet sizes or how often it raises preflop.
  const continueHand = page.getByRole("button", { name: /^(跟注|过牌)/, disabled: false });
  const next = page.getByRole("button", { name: "下一手", exact: true });
  for (let action = 0; action < 5; action++) {
    await expect(continueHand.or(next)).toBeVisible();
    if (await next.isVisible()) break;
    await continueHand.click();
  }
  await expect(page.getByRole("status").filter({ hasText: "本手结束" })).toBeVisible();
  await expect(opponent).toContainText("两对");
  await next.click();
  await expect(next).toBeHidden();
  await expect(opponent.getByTitle("庄家 / 按钮")).toBeAttached();
  await expect(continueHand).toBeEnabled();
  expect(modelRequests).toBe(0);
});

// Both seeds put the host first to act, so the layout stays still during inspection.
for (const [players, seed] of [[6, 4], [9, 20]]) {
  test(`Hold'em keeps cards and all ${players - 1} opponents reachable`, async ({ page }) => {
    await openLobby(page, seed);
    const add = page.getByRole("button", { name: "加 AI", exact: true });
    for (let i = 1; i < players; i++) await add.click();
    await expect(page.getByRole("radio", { name: "本地算法", checked: true })).toHaveCount(players - 1);
    await page.getByRole("button", { name: "开始游戏", exact: true }).click();

    const table = page.locator("[data-holdem-table]");
    const rail = table.getByTestId("holdem-seat-rail");
    const opponents = rail.locator("[data-seat-id]");
    await expect(opponents).toHaveCount(players - 1);
    await expect(rail.getByTestId("holdem-card-face")).toHaveCount(0);
    const cards = table.getByTestId("holdem-card-face");
    await expect(cards).toHaveCount(2);
    for (const card of await cards.all()) await expect(card).toBeInViewport({ ratio: 0.9 });
    for (const opponent of await opponents.all()) {
      const portrait = opponent.getByTestId("holdem-portrait");
      await portrait.scrollIntoViewIfNeeded();
      await expect(portrait).toBeInViewport({ ratio: 0.9 });
    }
    await expect(table.getByRole("button", { name: /跟注/ })).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
}

test("Hold'em history and odds can be hidden, and typing in chat never bets", async ({ page }) => {
  await openLobby(page);
  await page.getByRole("button", { name: "加 AI", exact: true }).click();
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  const toggle = page.getByRole("button", { name: "牌谱与赔率", exact: true });
  const odds = page.getByText("所需胜率", { exact: true });
  await expect(toggle).toBeInViewport();
  await toggle.click();
  const close = page.getByRole("button", { name: "关闭", exact: true });
  if (page.viewportSize()!.width < 1024) {
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(close).toBeFocused();
  } else {
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await expect(page.getByText("跟注额", { exact: true })).toBeVisible();
  await expect(odds).toBeVisible();
  // The host has posted 1 and needs 1 more for a total pot of 4.
  await expect(page.getByText(/25(?:\.0+)?\s*%/)).toBeVisible();
  const chat = page.getByRole("textbox");
  await chat.pressSequentially("fcr");
  await expect(chat).toHaveValue("fcr");
  await chat.press("Enter");
  await expect(chat).toHaveValue("");
  await close.click();
  await expect(odds).toBeHidden();
  await expect(page.getByRole("button", { name: /跟注/ })).toBeEnabled();
});

test("Hold'em sizes raises from the pot after calling and requires an explicit all-in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openLobby(page);
  await page.getByRole("button", { name: "加 AI", exact: true }).click();
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  const table = page.locator("[data-holdem-table]");
  const amount = table.getByRole("spinbutton", { name: "加至" });
  const compact = table.getByRole("combobox", { name: "快捷加注" });
  async function preset(label: string) {
    if (await compact.isVisible()) await compact.selectOption({ label });
    else await table.getByRole("button", { name: label, exact: true }).click();
  }
  await expect(amount).toHaveValue("4");
  // The site's global reduced-motion rule sets transitions to 0.01ms.
  // Only count effects that could still visibly move a card or a wager.
  expect(await table.evaluate((node) => node.getAnimations({ subtree: true })
    .filter((a) => a.effect instanceof KeyframeEffect &&
      a.effect.target?.matches(".holdem-card, .holdem-flight") &&
      Number(a.effect.getComputedTiming().activeDuration) > 1).length)).toBe(0);
  await preset("满池");
  await expect(amount).toHaveValue("6");
  await amount.fill("3");
  await amount.press("Tab");
  await expect(amount).toHaveValue("4");
  await preset("全下");
  await expect(amount).toHaveValue("200");
  const raise = table.locator('[aria-keyshortcuts="R"]');
  await expect(raise).toHaveText(/全下 200/);
  await expect(raise).toBeEnabled();
  await raise.click();
  await expect(table.getByRole("status")).toContainText("本手结束");
});

test("Hold'em can start with the second local seat acting first", async ({ page }) => {
  await openLobby(page, 1);
  await page.getByRole("button", { name: "加热座", exact: true }).click();
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  const handoff = page.getByTestId("hotseat-handoff");
  await expect(handoff).toContainText("玩家 1");
  await expect(page.getByTestId("holdem-card-face")).toHaveCount(0);
  await handoff.getByRole("button", { name: "准备好了，继续" }).click();
  await expect(page.getByRole("button", { name: /跟注/ })).toBeEnabled();
  await expect(page.getByTestId("holdem-card-face")).toHaveCount(2);
});

test("Hold'em hotseat conceals cards at both handoffs and accepts C, R and F", async ({ page }) => {
  await openLobby(page);
  await page.getByRole("button", { name: "加热座", exact: true }).click();
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();
  const table = page.locator("[data-holdem-table]");
  const faces = page.getByTestId("holdem-card-face");
  const opponent = page.getByTestId("holdem-seat-rail");
  const handoff = page.getByTestId("hotseat-handoff");
  async function passDevice() {
    await expect(handoff).toBeVisible();
    await expect(table).toHaveCount(0);
    await expect(faces).toHaveCount(0);
    await handoff.getByRole("button", { name: "准备好了，继续" }).click();
    await expect(faces).toHaveCount(2);
    await expect(opponent.getByTestId("holdem-card-face")).toHaveCount(0);
  }

  await expect(table.getByRole("button", { name: /跟注/ })).toBeEnabled();
  const sound = page.getByRole("button", { name: "音效" });
  await sound.click();
  await page.keyboard.press("c");
  await passDevice();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "牌谱与赔率" }).click();
  await page.getByRole("textbox").fill("轮到我了");
  await page.getByRole("textbox").press("Enter");
  await expect(page.getByText(/玩家 1.*轮到我了/)).toBeVisible();
  await page.getByRole("button", { name: "关闭", exact: true }).click();
  await expect(table.getByRole("button", { name: /过牌/ })).toBeEnabled();
  await page.keyboard.press("r");
  await passDevice();
  await expect(table.getByRole("button", { name: /跟注/ })).toBeEnabled();
  await page.keyboard.press("f");
  await expect(page.getByRole("button", { name: "下一手", exact: true })).toBeVisible();
  await expect(opponent.getByTestId("holdem-card-face")).toHaveCount(0);
});

test("Hold'em switches theme locally with a pending raise and restores the preference", async ({ page }) => {
  await openLobby(page);
  const settings = page.getByTestId("holdem-settings");
  const holder = page.locator("[data-holdem-theme]");
  await expect(holder).toHaveAttribute("data-holdem-theme", "token");
  await page.getByRole("button", { name: "加 AI", exact: true }).click();
  await expect(page.getByTestId("lobby-seat").last()).toContainText("折线");
  const portrait = page.getByTestId("lobby-seat").last().getByTestId("holdem-portrait");
  await expect(portrait.locator("svg")).toBeVisible();
  await settings.click();
  await expect(page.getByTestId("theme-token")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("theme-forest")).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("lobby-seat").last()).toContainText("枫糖");
  await expect(portrait).toHaveCSS("background-image", /forest-players/);
  await page.getByRole("button", { name: "开始游戏", exact: true }).click();

  const table = page.locator("[data-holdem-table]");
  const amount = table.getByRole("spinbutton", { name: "加至" });
  const faces = table.getByTestId("holdem-card-face");
  await amount.fill("60");
  const before = await faces.evaluateAll((cards) => cards.map((c) => c.getAttribute("aria-label")));
  const pot = await table.locator("[data-pot]").textContent();
  const desktop = page.viewportSize()!.width >= 1024;
  if (desktop) await page.getByRole("button", { name: "牌谱与赔率" }).click();
  await settings.focus();
  await settings.press("Enter");
  await page.getByTestId("theme-steam").check();
  await expect(table).toHaveAttribute("data-theme", "steam");
  await expect(holder).toHaveAttribute("data-art-ready", "true");
  for (const key of ["f", "c", "r"]) await page.keyboard.press(key);
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  if (desktop) await expect(page.getByText("所需胜率", { exact: true })).toBeVisible();
  await expect(table.getByTestId("holdem-seat-rail")).toContainText("夜枭");
  await expect(amount).toHaveValue("60");
  await expect(amount).toBeEnabled();
  await expect(table.locator("[data-pot]")).toHaveText(pot!);
  expect(await faces.evaluateAll((cards) => cards.map((c) => c.getAttribute("aria-label")))).toEqual(before);
  await page.reload();
  await expect(holder).toHaveAttribute("data-holdem-theme", "steam");
  await settings.click();
  await expect(page.getByTestId("theme-steam")).toBeChecked();
});

test.describe("Hold'em image loading", () => {
  // A service worker can serve an image before the page-level route sees it.
  // Give this test exclusive control of response order.
  test.use({ serviceWorkers: "block" });

  test("Hold'em starts before artwork arrives and ignores stale images", async ({ page }) => {
    let release!: () => void;
    const waiting = new Promise<void>((resolve) => { release = resolve; });
    const requests = new Set<string>();
    await page.route("**/images/game-engine/texas-holdem/*", async (route) => {
      const file = new URL(route.request().url()).pathname.split("/").pop()!;
      requests.add(file);
      if (file === "gear-table.webp") await waiting;
      await route.continue();
    });
    try {
      await openLobby(page);
      await expect.poll(() => requests.has("gear-table.webp") && requests.has("grove.webp")).toBe(true);
      await page.getByRole("button", { name: "加 AI", exact: true }).click();
      await page.getByRole("button", { name: "开始游戏", exact: true }).click();
      const holder = page.locator("[data-holdem-theme]");
      await page.getByTestId("holdem-settings").click();
      await page.getByTestId("theme-steam").check();
      await expect(holder).toHaveAttribute("data-art-ready", "false");
      await expect(page.locator(".holdem-seat .holdem-portrait svg")).toBeVisible();
      await page.getByTestId("theme-forest").check();
      await expect(holder).toHaveAttribute("data-art-ready", "true");
      release();
      await expect(page.locator('[data-holdem-choice="steam"]')).toHaveAttribute("style", /gear-table/);
      await page.keyboard.press("Escape");
      await expect(holder).toHaveAttribute("data-holdem-theme", "forest");
      await expect(page.getByRole("button", { name: /跟注/ })).toBeEnabled();
    } finally {
      release();
    }
  });
});
