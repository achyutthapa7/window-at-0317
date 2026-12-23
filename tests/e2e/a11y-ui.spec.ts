import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("design system accessibility", () => {
  test("lab UI page has no axe violations", async ({ page }) => {
    await page.goto("/lab/ui");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("home page has no axe violations", async ({ page }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("dialog: keyboard open, Escape closes, focus returns", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow checked on desktop");
    await page.goto("/lab/ui");
    const trigger = page.getByRole("button", { name: "Report this moment" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Report this moment" });
    await expect(dialog).toBeVisible();
    // Centred in the viewport (guards against reset CSS removing UA centering).
    const box = await dialog.boundingBox();
    const viewport = page.viewportSize();
    expect(box && viewport).toBeTruthy();
    expect(Math.abs(box!.x + box!.width / 2 - viewport!.width / 2)).toBeLessThan(2);
    expect((await new AxeBuilder({ page }).include("dialog").analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("dialog confirmation is announced via the live region", async ({ page }) => {
    await page.goto("/lab/ui");
    await page.getByRole("button", { name: "Report this moment" }).click();
    await page.getByRole("button", { name: "Send report" }).click();
    await expect(page.getByRole("status")).toHaveText("Thank you. Your report was received.");
  });
});
