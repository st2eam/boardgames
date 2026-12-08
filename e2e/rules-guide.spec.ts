import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const brass = "/boardgames/en/games/brass-birmingham/";

test("Brass tabs keep keyboard focus and the localized poster opens at readable width", async ({ page }) => {
  await page.goto(brass);
  const turn = page.getByRole("tab", { name: "Your turn", exact: true });
  const round = page.getByRole("tab", { name: "End of round", exact: true });
  await turn.focus();
  await page.keyboard.press("End");
  await expect(round).toBeFocused();
  await expect(round).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "End of round" })).toBeVisible();
  await expect(page).toHaveURL(/#rule-end-of-round$/);

  await page.getByRole("link", { name: "View the one-page guide" }).click();
  await expect(page).toHaveURL(/#rule-topic-guide$/);
  const reference = page.locator("#rule-sidebar-topic-guide");
  const figure = reference.getByRole("button", { name: /detailed one-page guide/i });
  await figure.click();
  const lightbox = page.getByRole("dialog");
  const poster = lightbox.getByRole("img");
  await expect(poster).toHaveAttribute("src", /quickstart-guide-en\.png$/);
  const scroller = lightbox.getByTestId("image-lightbox-backdrop");
  await expect(scroller).toHaveClass(/overflow-auto/);
  const height = await poster.evaluate((element) => element.getBoundingClientRect().height);
  await lightbox.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(() => poster.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(height);
  await scroller.evaluate((element) => { element.scrollTop = 400; });
  await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
  await expect(figure).toBeFocused();

  await page.goto(brass + "#rule-flow-setup");
  await expect(page.locator("#rule-flow-setup")).toHaveAttribute("aria-current", "location");
  await expect(reference.getByRole("heading")).toContainText(/setup/i);
  await page.getByRole("button", { name: "Full rules", exact: true }).click();
  await expect(page.locator("#rules-full")).toContainText("Canal Era");
});

test("ordered setup and branching choices keep their navigation", async ({ page }) => {
  await page.goto("/boardgames/en/games/harmonies/#rule-setup-item-1");
  const steps = page.locator("#rule-sidebar-setup");
  await expect(steps.getByText("Step 1 of 6")).toBeVisible();
  await expect(steps.getByRole("button", { name: "Previous" })).toBeDisabled();
  await steps.getByRole("button", { name: "Next" }).click();
  await expect(steps.getByText("Step 2 of 6")).toBeVisible();
  await expect(page).toHaveURL(/#rule-setup-item-2$/);

  await page.goto("/boardgames/en/games/blackjack/#rule-flow-hand-type");
  await page.getByRole("button", { name: "Hard Hand (no Ace as 11)" }).click();
  await expect(page.getByRole("heading", { name: /Hard Hand.*Your Total/ })).toBeVisible();
  await page.getByRole("button", { name: "Hard 8 or less" }).click();
  await expect(page.getByText("Always Hit.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Hard Hand.*Your Total/ })).toBeVisible();
  await page.getByRole("button", { name: "Start over", exact: true }).click();
  await expect(page.getByRole("heading", { name: "What type of hand do you have?" })).toBeVisible();
});

test("the full rules remain readable without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto(brass);
    const rules = page.locator("noscript article");
    await expect(rules.getByRole("heading", { name: "End of Era", exact: true })).toBeVisible();
    await expect(rules.getByAltText(/detailed one-page guide/i)).toHaveAttribute("src", /quickstart-guide-en\.png$/);
  } finally {
    await context.close();
  }
});

test("Markdown and print exports include full rules and the localized poster", async ({ page }) => {
  await page.goto(brass);
  const exportButton = page.getByRole("button", { name: "Export", exact: true });
  await exportButton.click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download Markdown" }).click(),
  ]);
  const markdown = await readFile((await download.path())!, "utf8");
  expect(markdown).toContain("## End of Era");
  expect(markdown).toContain("/boardgames/images/rules/brass-birmingham/quickstart-guide-en.png");

  await exportButton.click();
  const [printPage] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("button", { name: "Export as PDF" }).click(),
  ]);
  await expect(printPage.getByRole("heading", { name: "End of Era", exact: true })).toBeVisible();
  await printPage.emulateMedia({ media: "print" });
  const poster = printPage.locator('img[src$="/quickstart-guide-en.png"]');
  await expect(poster).toBeVisible();
  await expect.poll(() => poster.evaluate((image) => image.getBoundingClientRect().height)).toBeLessThan(780);
  await printPage.close();
});
