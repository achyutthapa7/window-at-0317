import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Flow G: archive", () => {
  test("lists past windows newest first, without today's or tomorrow's", async ({ page }) => {
    await page.goto("/archive");
    const items = page.getByRole("listitem");
    await expect(items.first()).toBeVisible();
    const dates = await page
      .locator("li time")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("datetime")));
    expect(dates.length).toBeGreaterThanOrEqual(3);
    expect([...dates].sort().reverse()).toEqual(dates);
    await expect(page.getByText("Fixture: Tonight's window")).toHaveCount(0);
    expect(await page.content()).not.toContain("UNRELEASED FIXTURE");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test("keyboard: open an archived window and come back", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow checked on desktop");
    await page.goto("/archive");
    await page.getByRole("link", { name: "Fixture: The kitchen lamp" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/m\/2026-12-01$/);
    await page.getByRole("link", { name: "Back to the archive" }).click();
    await expect(page).toHaveURL(/\/archive$/);
  });
});
