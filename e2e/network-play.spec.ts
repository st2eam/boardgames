import { expect, test, type Browser, type Page } from "@playwright/test";

const gameUrl = "/boardgames/en/games/6-nimmt-30th-anniversary/play/?edition=classic";
const hand = (page: Page) => page.getByTestId("nimmt-hand-rail").getByRole("button");
const seats = (page: Page) => page.locator("[data-seat-id]");

async function playerPage(browser: Browser, origin: string, lan: boolean) {
  const page = await browser.newPage({ baseURL: origin, serviceWorkers: "block" });
  if (lan) {
    await page.route("**/*", (route) => new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort());
    await page.routeWebSocket("**/*", (socket) => {
      if (new URL(socket.url()).host === new URL(origin).host) socket.connectToServer();
      else socket.close();
    });
  }
  return page;
}

async function invitation(host: Page) {
  const link = host.getByRole("textbox", { name: "Invite link" });
  await expect(link).toBeEnabled({ timeout: 20_000 });
  return link.inputValue();
}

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
