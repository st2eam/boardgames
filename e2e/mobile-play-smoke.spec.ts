import { expect, test } from "@playwright/test";

type PlayRoute = {
  slug: string;
  edition?: string;
};

const routes: PlayRoute[] = [
  { slug: "love-letter", edition: "classic" },
  { slug: "love-letter", edition: "full" },
  { slug: "love-letter", edition: "expansion" },
  { slug: "love-letter-premium" },
  { slug: "texas-hold-em" },
  { slug: "6-nimmt-30th-anniversary" },
  { slug: "dune-imperium-uprising" },
  { slug: "go", edition: "9x9" },
  { slug: "go", edition: "13x13" },
  { slug: "go", edition: "19x19" },
  { slug: "cabo" },
  { slug: "uno", edition: "classic" },
  { slug: "uno", edition: "flip" },
  { slug: "uno", edition: "no-mercy" },
  { slug: "uno-flip" },
  { slug: "uno-show-em-no-mercy" },
  { slug: "trio", edition: "simple" },
  { slug: "trio", edition: "spicy" },
  { slug: "rummikub" },
  { slug: "super-mega-lucky-box" },
];

function routePath({ slug, edition }: PlayRoute) {
  const query = edition ? `?edition=${edition}` : "";
  return `/boardgames/zh/games/${slug}/play/${query}`;
}

for (const route of routes) {
  test(`${route.slug}${route.edition ? ` · ${route.edition}` : ""} mobile shell`, async ({ page }) => {
    await page.goto(routePath(route));
    await expect(page.getByTestId("play-lobby")).toBeVisible();
    await expect(page.getByTestId("lobby-actions")).toBeVisible();
    const addAi = page.getByRole("button", { name: /加 AI|Add AI/ });
    await expect(addAi).toBeVisible();

    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      )
      .toBe(true);
  });
}

test("mobile lobby keeps the primary controls stable while adding AI", async ({ page }) => {
  await page.goto(routePath({ slug: "uno", edition: "no-mercy" }));
  const actions = page.getByTestId("lobby-actions");
  const addAi = page.getByRole("button", { name: /加 AI|Add AI/ });
  await expect(page.getByTestId("lobby-seat")).toHaveCount(1);
  await expect(addAi).toBeInViewport({ ratio: 1 });
  const before = await actions.boundingBox();
  await addAi.click();
  await expect(page.getByTestId("lobby-seat")).toHaveCount(2);
  await expect(addAi).toBeFocused();
  await expect(actions).toBeVisible();
  const after = await actions.boundingBox();

  expect(before).not.toBeNull();
  expect(after).not.toBeNull();
  // A small font/layout settle is allowed on landscape Safari/Chrome; controls
  // must remain in the same action dock rather than being pushed out of view.
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(16);
});

test("Go lobby shows player limits and keeps the selected edition", async ({ page }) => {
  await page.goto(routePath({ slug: "go", edition: "9x9" }));
  const start = page.getByRole("button", { name: "开始游戏" });
  await expect(start).toBeDisabled();
  await expect(page.getByText("围棋需要恰好 2 人")).toBeVisible();

  const edition = page.getByRole("button", { name: /19×19/ });
  await edition.click();
  await expect(edition).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "加热座" }).click();
  await expect(page.getByTestId("lobby-seat")).toHaveCount(2);
  await expect(start).toBeEnabled();
  await expect(page.getByRole("button", { name: "加 AI" })).toBeDisabled();
  await expect(page.getByText("座位已满")).toBeVisible();
});

test("Go tutor can be dismissed without saving a model key", async ({ page }) => {
  await page.goto(routePath({ slug: "go" }));
  await expect(page.getByTestId("lobby-seat")).toHaveCount(1);
  await page.getByRole("button", { name: "加 AI" }).click();
  await page.getByRole("button", { name: "开始游戏" }).click();
  const dock = page.getByTestId("go-action-dock");
  await dock.getByRole("button", { name: /^聊天/ }).click();
  await page.getByRole("button", { name: "围棋老师", exact: true }).click();

  const settings = page.getByRole("dialog", { name: "设置 API Key" });
  await expect(settings).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
  const reopen = page.getByRole("button", { name: "API", exact: true });
  await reopen.click();
  await settings.getByRole("button", { name: "取消" }).click();
  await expect(settings).toBeHidden();
  await expect(reopen).toBeFocused();
  await page.getByRole("button", { name: "收起", exact: true }).click();
  await expect(reopen).toBeHidden();
  await expect(dock).toBeVisible();
});

for (const slug of ["uno", "rummikub", "go"]) {
  test(`${slug} keeps the play controls in the landscape viewport`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "phone-landscape");
    await page.goto(routePath({ slug, edition: slug === "go" ? "19x19" : undefined }));
    await expect(page.getByTestId("lobby-seat")).toHaveCount(1);
    await page.getByRole("button", { name: "加 AI" }).click();
    await page.getByRole("button", { name: "开始游戏" }).click();

    if (slug === "go") {
      const board = page.getByTestId("go-board-frame");
      await expect(board).toBeInViewport({ ratio: 0.99 });
      expect((await board.boundingBox())?.width).toBeGreaterThanOrEqual(220);
      await page.getByRole("button", { name: "认输", exact: true }).click();
      await page.getByRole("button", { name: "取消", exact: true }).click();
      await expect(page.getByRole("button", { name: /^停棋/ })).toBeInViewport();
      return;
    }

    const draw = page.getByRole("button", { name: "抽牌", exact: true });
    await expect(draw).toBeInViewport({ ratio: 0.99 });
    const hand = page.getByTestId(slug === "uno" ? "uno-hand" : "rummikub-rack");
    const cards = slug === "uno" ? hand.getByRole("button") : hand.locator('[data-rk-drop="rack"]').getByRole("button");
    await expect(cards.first()).toBeInViewport({ ratio: 0.99 });
    if (slug === "rummikub") {
      await expect(page.getByRole("button", { name: "结束回合" })).toBeInViewport({ ratio: 0.99 });
    }

    const log = page.getByRole("button", { name: "战报", exact: true });
    await log.click();
    const dialog = page.getByRole("dialog", { name: "战报 / 聊天" });
    const close = dialog.getByRole("button", { name: "关闭", exact: true });
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(log).not.toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(log).toBeFocused();

    await log.click();
    await page.mouse.click(4, 4);
    await expect(dialog).toBeHidden();
    await expect(draw).toBeInViewport({ ratio: 0.99 });
  });
}
