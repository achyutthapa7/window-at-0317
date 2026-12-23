import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { asNewRequester } from "./requester";

test.describe("reporting", () => {
  test.beforeEach(({ page }) => asNewRequester(page));
  test("reports a moment in three interactions, privately and calmly", async ({ page }) => {
    await page.goto("/m/2026-12-02");
    await page.getByRole("button", { name: "Report this moment" }).click(); // 1
    const dialog = page.getByRole("dialog", { name: "Report this moment" });
    await expect(dialog).toBeVisible();
    expect((await new AxeBuilder({ page }).include("dialog").analyze()).violations).toEqual([]);
    await dialog.getByLabel("It may be illegal").check(); // 2
    await dialog.getByRole("button", { name: "Send report" }).click(); // 3
    await expect(dialog).toBeHidden();
    await expect(
      page.getByText("Your report was received and will be read by a person."),
    ).toBeVisible();
    // Nothing about reports is public.
    await page.reload();
    await expect(page.getByText(/reported/i)).toHaveCount(0);
  });

  test("asks for a reason before sending", async ({ page }) => {
    await page.goto("/m/2026-12-02");
    await page.getByRole("button", { name: "Report this moment" }).click();
    await page.getByRole("button", { name: "Send report" }).click();
    await expect(page.getByText("Please choose a reason.")).toBeVisible();
  });

  test("reports a response with the keyboard only", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is desktop-only");
    await page.goto("/");
    await page.getByRole("link", { name: "Open the window" }).click();
    const trigger = page
      .getByRole("region", { name: "Responses" })
      .getByRole("button", { name: "Report this response" })
      .first();
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Report this response" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Something else").focus();
    await page.keyboard.press("Space");
    await dialog.getByRole("button", { name: "Send report" }).focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Your report was received").first()).toBeVisible();
  });

  test("Escape closes the dialog and returns focus", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is desktop-only");
    await page.goto("/m/2026-12-02");
    const trigger = page.getByRole("button", { name: "Report this moment" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});
