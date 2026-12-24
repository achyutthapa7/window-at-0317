import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** CP31 (scene part): accessibility with the live 3D building, not simple view. */
test.use({ storageState: { cookies: [], origins: [] } });

test("the live scene adds no axe violations and stays out of the a11y tree", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-stage] [data-tier]")).toHaveCount(1);
  await expect(page.locator("[data-stage]")).toHaveAttribute("aria-hidden", "true");
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
  // Nothing inside the stage is focusable: the DOM links are the keyboard path.
  const focusable = await page
    .locator("[data-stage] a, [data-stage] button, [data-stage] [tabindex]")
    .count();
  expect(focusable).toBe(0);
});

test("keyboard alone reaches today's window with the scene running", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "keyboard walkthroughs are desktop-only");
  await page.goto("/");
  const link = page.getByRole("link", { name: "Open the window" });
  for (let i = 0; i < 30 && !(await link.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/m\/\d{4}-\d{2}-\d{2}$/);
  await expect(page.locator("[data-stage] [data-tier]")).toHaveCount(1);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the scene still loads and the reader opens without a long flight", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Open the window" }).click();
    await expect(page.getByRole("main").first()).toBeVisible();
  });
});
