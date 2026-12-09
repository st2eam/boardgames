import { expect, test } from "@playwright/test";

test("localized pages declare their language without JavaScript and provide a skip link", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:3000/boardgames/");
    await expect(page.getByRole("link", { name: "简体中文" })).toBeVisible();
    await page.getByRole("link", { name: "简体中文" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "zh");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "跳到正文" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    await expect(page.getByRole("heading", { level: 1, name: "全部游戏" })).toBeAttached();

    await page.goto("http://127.0.0.1:3000/boardgames/en/games/dune-imperium/tutorial/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("article")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("only the top chat dialog closes on Escape and key composition leaves the API form open", async ({ page }) => {
  await page.goto("/boardgames/zh/");
  const trigger = page.getByRole("button", { name: "打开规则助手" });
  await trigger.click();

  const chat = page.getByRole("dialog", { name: "询问任意游戏" });
  const settings = page.getByRole("dialog", { name: "设置 API Key" });
  const input = settings.getByLabel("API Key");
  await expect(input).toBeFocused();
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true, bubbles: true });
  await expect(settings).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
  await expect(chat).toBeVisible();
  await expect(chat.getByRole("button", { name: "关闭", exact: true })).toBeFocused();

  await chat.getByRole("button", { name: "设置 API Key" }).click();
  await expect(input).toBeFocused();
  await input.press("Enter");
  await expect(settings).toBeHidden();
  await expect(chat.getByRole("button", { name: "设置 API Key" })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(chat).toBeHidden();
  await expect(trigger).toBeFocused();
});
