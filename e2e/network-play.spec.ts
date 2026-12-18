import { expect, test, type Browser, type Page } from "@playwright/test";

const gameUrl = "/boardgames/en/games/6-nimmt-30th-anniversary/play/?edition=classic";
const hand = (page: Page) => page.getByTestId("nimmt-hand-rail").getByRole("button");
const seats = (page: Page) => page.locator("[data-seat-id]");

async function playerPage(browser: Browser, origin: string, lan: boolean, onSocket?: () => void) {
  const page = await browser.newPage({ baseURL: origin, serviceWorkers: "block" });
  if (lan) {
    await page.route("**/*", (route) => new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort());
    await page.routeWebSocket("**/*", (socket) => {
      if (new URL(socket.url()).host === new URL(origin).host) {
        onSocket?.();
        socket.connectToServer();
      } else socket.close();
    });
  } else if (onSocket) {
    page.on("websocket", onSocket);
  }
  return page;
}

async function invitation(host: Page) {
  const link = host.getByRole("textbox", { name: "Invite link" });
  await expect(link).toBeEnabled({ timeout: 20_000 });
  return link.inputValue();
}

test("Hold'em keeps themes local and remembers each action's name without reconnecting", async ({ browser, baseURL }, testInfo) => {
  const origin = new URL(baseURL!).origin;
  const lan = testInfo.project.name === "lan";
  let sockets = 0;
  const players = await Promise.all([0, 1].map(() => playerPage(browser, origin, lan, () => { sockets++; })));
  const [host, guest] = players;
  const table = (page: Page) => page.locator("[data-holdem-table]");
  const aiName = (page: Page) => table(page).locator('[data-seat-id="ai-1"] .holdem-name');
  const history = (page: Page, text: string) => page.locator(".holdem-log").getByText(text, { exact: true });
  const selectTheme = async (page: Page, theme: string) => {
    await page.getByTestId("holdem-settings").click();
    await page.getByTestId("theme-" + theme).check();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.locator("[data-holdem-theme]")).toHaveAttribute("data-holdem-theme", theme);
  };
  try {
    // Pin only the eight-byte deal seed. Guest acts first, AI has the big blind.
    await host.addInitScript(() => {
      const random = crypto.getRandomValues.bind(crypto);
      Object.defineProperty(crypto, "getRandomValues", {
        configurable: true,
        value: (bytes: Uint8Array) => bytes instanceof Uint8Array && bytes.length === 8
          ? bytes.fill(1) : random(bytes),
      });
    });
    await host.goto("/boardgames/zh/games/texas-hold-em/play/");
    const invite = host.getByRole("textbox", { name: "邀请链接" });
    await expect(invite).toBeEnabled({ timeout: 20_000 });
    const displayName = host.getByRole("textbox", { name: "显示名称" });
    await displayName.fill("林一");
    await displayName.blur();
    await host.getByRole("button", { name: "加 AI", exact: true }).click();
    const computer = host.locator('[data-lobby-seat-id="ai-1"]');
    await expect(computer).toContainText("折线");
    const link = await invite.inputValue();
    await guest.goto(link);
    await expect(host.getByTestId("lobby-seat")).toHaveCount(3, { timeout: 25_000 });
    await expect(guest.getByText("折线", { exact: true })).toBeVisible();
    const connected = sockets;
    expect(connected).toBeGreaterThanOrEqual(2);
    await selectTheme(guest, "forest");
    await expect(guest.getByText("枫糖", { exact: true })).toBeVisible();
    await expect(guest.getByTestId("holdem-portrait")).toHaveCount(3);
    await expect(guest.getByTestId("holdem-portrait").nth(1)).toHaveCSS("background-image", /forest-players/);
    await expect(computer.getByTestId("holdem-portrait").locator("svg")).toBeVisible();
    await expect(guest.getByText("林一", { exact: true })).toBeVisible();
    await expect(computer).toContainText("折线");
    await expect(invite).toHaveValue(link);
    await host.getByRole("button", { name: "开始游戏", exact: true }).click();
    for (const page of players) {
      await expect(table(page)).toHaveAttribute("data-theme", page === host ? "token" : "forest");
      await expect(aiName(page)).toHaveText(page === host ? "折线" : "枫糖");
      await page.getByRole("button", { name: "牌谱与赔率" }).click();
    }
    const human = table(guest).locator('[data-seat-id="host"] .holdem-name');
    await expect(human).toHaveText("林一");
    await guest.getByRole("button", { name: /^跟注/ }).click();
    await host.getByRole("button", { name: /^跟注/ }).click();
    await expect(history(guest, "② 枫糖 过牌")).toHaveCount(1);
    await expect(history(host, "② 折线 过牌")).toHaveCount(1);
    await selectTheme(guest, "steam");
    await expect(table(guest)).toHaveAttribute("data-theme", "steam");
    await expect(aiName(guest)).toHaveText("夜枭");
    await expect(human).toHaveText("林一");
    await expect(aiName(host)).toHaveText("折线");
    await expect(history(guest, "② 枫糖 过牌")).toHaveCount(1);
    await host.getByRole("button", { name: "过牌", exact: true }).click();
    await expect(history(guest, "② 夜枭 过牌")).toHaveCount(1);
    await expect(history(guest, "② 枫糖 过牌")).toHaveCount(1);
    await expect(history(host, "② 折线 过牌")).toHaveCount(2);
    await guest.getByRole("button", { name: "过牌", exact: true }).click();
    await expect(history(host, "③ 玩家 过牌")).toHaveCount(1);
    expect(sockets).toBe(connected);
  } finally {
    await Promise.all(players.map((page) => page.close()));
  }
});

test("three players start a match, sync actions and restore a guest seat", async ({ browser, baseURL }, testInfo) => {
  const origin = new URL(baseURL!).origin;
  const lan = testInfo.project.name === "lan";
  const [host, first, second] = await Promise.all(
    Array.from({ length: 3 }, () => playerPage(browser, origin, lan)),
  );

  await host.goto(gameUrl);
  const invite = await invitation(host);
  expect(new URL(invite).origin).toBe(origin);
  expect(new URL(invite).searchParams.get("network")).toBe(lan ? "lan" : null);
  if (lan) {
    expect(await host.evaluate(() => isSecureContext)).toBe(false);
    await host.getByRole("button", { name: "Copy", exact: true }).click();
    await expect(host.getByRole("status").filter({ hasText: "Link selected" })).toBeVisible();
  }
  await Promise.all([first.goto(invite), second.goto(invite)]);

  await expect(host.getByTestId("lobby-seat")).toHaveCount(3, { timeout: 25_000 });
  for (const guest of [first, second]) {
    await expect(guest.getByText("In lobby · waiting for host to start…")).toBeVisible();
    await expect(guest.getByText("Seats 3")).toBeVisible();
  }
  await host.getByRole("button", { name: "Start match" }).click();
  for (const page of [host, first, second]) {
    await expect(hand(page)).toHaveCount(10);
    await expect(seats(page)).toHaveCount(3);
  }

  const hands = await Promise.all([host, first, second].map((page) =>
    hand(page).evaluateAll((cards) => cards.map((card) => card.firstElementChild?.textContent)),
  ));
  expect(new Set(hands.flat()).size).toBe(30);

  const firstSeat = await seats(first)
    .filter({ has: first.getByText("You", { exact: true }) }).getAttribute("data-seat-id");
  expect(firstSeat).toBeTruthy();
  await hand(first).last().click();
  await first.getByRole("button", { name: "Lock card" }).click();
  await expect(host.locator(`[data-seat-id="${firstSeat}"]`)).toContainText("locked");
  await expect(second.locator(`[data-seat-id="${firstSeat}"]`)).toContainText("locked");

  await first.reload();
  await expect(seats(first)).toHaveCount(3);
  await expect(first.locator(`[data-seat-id="${firstSeat}"]`)).toContainText("You");
  await expect(first.locator(`[data-seat-id="${firstSeat}"]`)).toContainText("locked");
  await expect(first.getByRole("button", { name: "Lock card" })).toBeDisabled();

  const secondSeat = await seats(second).filter({ has: second.getByText("You", { exact: true }) }).getAttribute("data-seat-id");
  await hand(second).last().click();
  await second.getByRole("button", { name: "Lock card" }).click();
  for (const page of [host, first]) {
    await expect(page.locator(`[data-seat-id="${secondSeat}"]`)).toContainText("locked");
  }

  await host.close();
  for (const guest of [first, second]) {
    await expect(guest.getByRole("button", { name: "Reconnect", exact: true })).toBeVisible({ timeout: 40_000 });
  }
});

test("LAN rejects unavailable rooms and excess players", async ({ browser, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "lan");
  const origin = new URL(baseURL!).origin;
  const [host, guest] = await Promise.all([
    playerPage(browser, origin, true),
    playerPage(browser, origin, true),
  ]);
  await host.goto("/boardgames/en/games/go/play/");
  const invite = await invitation(host);
  await host.getByRole("button", { name: "Hotseat" }).click();
  await guest.goto(invite);
  await expect(guest.getByText(/Cannot join: The room is full/)).toBeVisible();
  await host.close();
  await guest.reload();
  await expect(guest.getByText(/Join failed: Room unavailable/)).toBeVisible();
});

test("Uprising syncs host options, restores a private hand and broadcasts an agent placement", async ({ browser, baseURL }, testInfo) => {
  const lan = testInfo.project.name === "lan";
  const origin = new URL(baseURL!).origin;
  const [host, guest] = await Promise.all([playerPage(browser, origin, lan), playerPage(browser, origin, lan)]);
  try {
    await host.goto("/boardgames/en/games/dune-imperium-uprising/play/");
    await guest.goto(await invitation(host));
    await expect(guest.getByText("Seats 2")).toBeVisible();

    const expansion = (page: Page, id: string) => page.locator(`input[name="expansions"][value="${id}"]`);
    await expect(expansion(guest, "bloodlines")).toBeDisabled();
    await expansion(host, "bloodlines").check();
    await expansion(host, "technology").check();
    await expect(expansion(guest, "bloodlines")).toBeChecked();
    await expect(expansion(guest, "technology")).toBeChecked();
    await expect(expansion(guest, "technology")).toBeDisabled();
    await expansion(host, "bloodlines").uncheck();
    await expect(expansion(guest, "technology")).not.toBeChecked();
    await expect(expansion(guest, "bloodlines")).not.toBeChecked();

    await host.getByRole("button", { name: "Add AI" }).click();
    await expect(guest.getByText("Seats 3")).toBeVisible();
    await host.getByRole("radio", { name: "DeepSeek" }).check();
    await expect(guest.getByText("DeepSeek", { exact: true })).toBeVisible();
    await expect(guest.getByRole("radio")).toHaveCount(0);
    await host.getByRole("radio", { name: "Local" }).check();
    await expect(guest.getByText("Local", { exact: true })).toBeVisible();
    await host.getByRole("button", { name: "Start match" }).click();

    // The leader draft starts at a random seat. Count only the regular hand.
    const handCards = (page: Page) => page.getByTestId("dune-hand").getByRole("button");
    await Promise.all([host, guest].map(async (page) => {
      await expect(seats(page)).toHaveCount(3);
      await page.locator('[data-action="chooseLeader"]').filter({ hasNotText: "Princess Irulan" })
        .first().click({ timeout: 25_000 });
      await page.getByTestId("confirm-choice").click();
      await expect(handCards(page)).toHaveCount(5, { timeout: 25_000 });
    }));

    const guestSeat = await seats(guest).filter({ hasText: "You · " }).getAttribute("data-seat-id");
    expect(guestSeat).toBeTruthy();
    const privateHand = () => handCards(guest).evaluateAll((cards) => cards.map((card) => card.getAttribute("data-testid")));
    const before = await privateHand();
    await guest.reload();
    await expect(guest.locator(`[data-seat-id="${guestSeat}"]`)).toContainText("You · ");
    await expect.poll(privateHand).toEqual(before);

    const destination = (page: Page) => page.getByTestId("dune-map").getByRole("button")
      .filter({ has: page.getByText("Open", { exact: true }) }).first();
    // If the computer leads, wait for it to finish its optional follow-up actions.
    await expect.poll(async () => await destination(host).isVisible() || await destination(guest).isVisible(),
      { timeout: 40_000 }).toBe(true);
    const actor = await destination(host).isVisible() ? host : guest;
    // A keyboard preview is local until the player commits an order.
    const firstPlayable = actor.getByTestId("dune-hand").locator('[draggable="true"]').first();
    const originalHand = await handCards(actor).allTextContents();
    await expect(actor.getByTestId("dune-conflict-intro")).toBeHidden();
    await firstPlayable.focus();
    await actor.keyboard.press("Enter");
    await expect(firstPlayable).toHaveAttribute("aria-pressed", "true");
    const lit = actor.getByTestId("dune-map").locator('.destination[data-open="true"]').first();
    await lit.click();
    await expect(actor.getByTestId("dune-event-bar").locator('[data-action="sendAgent"]').first()).toBeVisible();
    await actor.keyboard.press("Escape");
    await expect(actor.getByTestId("dune-event-bar")).toHaveCount(0);
    expect(await handCards(actor).allTextContents()).toEqual(originalHand);
    const location = await destination(actor).getAttribute("data-testid");
    await destination(actor).click();
    await expect(actor.getByRole("checkbox", { name: "Choose effect order" })).toHaveCount(0);
    await actor.getByTestId("dune-event-bar").locator('[data-action="sendAgent"]').first().click();
    await expect(actor.locator('[data-action="resolve"]').first()).toBeVisible();
    await expect((actor === host ? guest : host).locator('[data-action="resolve"]')).toHaveCount(0);
    for (const page of [host, guest]) {
      await expect(page.getByTestId(location!)).toContainText(actor === host ? "Agents Host" : "Agents Player");
    }
  } finally {
    await Promise.all([host.close(), guest.close()]);
  }
});

test("Uprising keeps Piter's intrigue and Y’rkoon's course private across guest reconnects", async ({ browser, baseURL }, testInfo) => {
  const origin = new URL(baseURL!).origin;
  const pages = await Promise.all(["host", "piter", "rival"].map(() =>
    playerPage(browser, origin, testInfo.project.name === "lan")));
  const [host, piter, rival] = pages;
  try {
    await host.goto("/boardgames/en/games/dune-imperium-uprising/play/");
    const invite = await invitation(host);
    await piter.goto(invite);
    await expect(host.getByTestId("lobby-seat")).toHaveCount(2);
    await rival.goto(invite);
    await expect(host.getByTestId("lobby-seat")).toHaveCount(3);
    await host.locator('input[value="bloodlines"]').check();
    await expect(piter.locator('input[value="bloodlines"]')).toBeChecked();
    await host.getByRole("button", { name: "Start match" }).click();
    const leaders = ["Gurney Halleck", "Piter De Vries", "Steersman"];
    await Promise.all(pages.map(async (page, index) => {
      await page.locator('[data-action="chooseLeader"]').filter({ hasText: leaders[index] }).click();
      await page.getByTestId("confirm-choice").click();
      if (page !== rival) return;
      const plan = page.getByTestId("navigation-plan");
      const cards = plan.getByTestId("navigation-candidate");
      await cards.first().click();
      await expect(cards.first()).toBeDisabled();
      const first = await plan.locator("li span").first().innerText();
      await expect(host.getByTestId("navigation-plan")).toHaveCount(0);
      await expect(piter.getByTestId("navigation-plan")).toHaveCount(0);
      await page.reload();
      await expect(plan.locator("li span").first()).toHaveText(first, { timeout: 20_000 });
      for (const slot of [1, 2, 3]) await cards.nth(slot).click();
      await page.locator('[data-action="confirmCourse"]').click();
    }));
    const intrigue = (page: Page) => page.getByTestId("dune-intrigues").locator('[data-testid^="dune-card-twisted"]');
    await expect(intrigue(piter)).toHaveCount(1);
    const card = await intrigue(piter).getAttribute("data-testid");
    await piter.reload();
    await expect(intrigue(piter)).toHaveAttribute("data-testid", card!, { timeout: 20_000 });
    for (const page of [host, rival]) {
      await expect(page.getByTestId("dune-hand")).toBeVisible();
      await expect(intrigue(page)).toHaveCount(0);
    }
    const seat = await seats(rival).filter({ hasText: "You · " }).getAttribute("data-seat-id");
    for (const page of pages) {
      await page.locator('[data-seat-id="' + seat + '"]').click();
      const details = page.getByRole("dialog");
      await expect(details).toContainText("Revealed Navigation cards");
      await expect(details.getByRole("button", { name: /Private/ })).toHaveCount(page === rival ? 4 : 0);
    }
  } finally {
    await Promise.all(pages.map(page => page.close()));
  }
});
