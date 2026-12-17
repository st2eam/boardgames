import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const brass = "/boardgames/en/games/brass-birmingham/";

test("Brass tabs keep keyboard focus and quick reference is text-only", async ({ page }) => {
  await page.goto(brass);
  const turn = page.getByRole("tab", { name: "Your turn", exact: true });
  const round = page.getByRole("tab", { name: "End of round", exact: true });
  await turn.focus();
  await page.keyboard.press("End");
  await expect(round).toBeFocused();
  await expect(round).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "End of round" })).toBeVisible();
  await expect(page).toHaveURL(/#rule-end-of-round$/);

  await page.getByRole("link", { name: "Jump to quick reference" }).click();
  await expect(page).toHaveURL(/#rule-topic-guide$/);
  const reference = page.locator("#rule-sidebar-topic-guide");
  await expect(reference.getByRole("heading")).toHaveText("Game at a glance");
  await expect(reference.getByRole("link", { name: "Learn a turn and all six actions" })).toBeVisible();
  await expect(page.locator('img[src*="quickstart-guide"]')).toHaveCount(0);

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
    await expect(rules.locator('img[src$="/turn-flow.svg"]').first()).toBeVisible();
    await expect(rules.locator('img[src*="quickstart-guide"]')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("card exports point to the correct release ZIP, including both Love Letter editions", async ({ page }) => {
  const release = "https://github.com/st2eam/boardgames/releases/download/card-packs-v1";
  for (const slug of ["trio", "cabo", "texas-hold-em", "love-letter", "love-letter-premium"]) {
    await page.goto(`/boardgames/en/games/${slug}/`);
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const pack = slug === "love-letter-premium" ? "love-letter" : slug;
    await expect(page.getByRole("link", { name: "Download Assets" })).toHaveAttribute(
      "href", `${release}/${pack}-cards.zip`
    );
  }
});

test("Markdown and print exports include full rules and the rule diagrams", async ({ page }) => {
  await page.goto(brass);
  const exportButton = page.getByRole("button", { name: "Export", exact: true });
  await exportButton.click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download Markdown" }).click(),
  ]);
  const markdown = await readFile((await download.path())!, "utf8");
  expect(markdown).toContain("## End of Era");
  expect(markdown).toContain("/boardgames/images/rules/brass-birmingham/turn-flow.svg");
  expect(markdown).not.toContain("quickstart-guide");

  await exportButton.click();
  const [printPage] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("button", { name: "Export as PDF" }).click(),
  ]);
  await expect(printPage.getByRole("heading", { name: "End of Era", exact: true })).toBeVisible();
  await printPage.emulateMedia({ media: "print" });
  await expect(printPage.locator('img[src$="/turn-flow.svg"]').first()).toBeVisible();
  await expect(printPage.locator('img[src*="quickstart-guide"]')).toHaveCount(0);
  await printPage.close();
});

test("long unlabelled code diagrams scroll inside a narrow rule page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/boardgames/en/games/legends-of-the-three-kingdoms/");
  const diagram = page.locator(".rules-guide-experience pre").first();
  await expect(diagram).toBeVisible();
  await expect(diagram).toHaveCSS("overflow-x", "auto");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
