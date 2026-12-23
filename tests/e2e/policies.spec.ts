import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const [path, heading] of [
  ["/guidelines", "Guidelines"],
  ["/privacy", "Privacy"],
  ["/about", "How it works"],
] as const) {
  test(`${path} renders accessibly`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("policy drafts are marked and linked from the consent notice", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("note")).toContainText("Draft");
  await expect(page.getByText("deleted after 30 days")).toBeVisible();
  await page.goto("/leave");
  await page.waitForLoadState("networkidle"); // avoid clicking mid-hydration on slow WebKit
  await page.getByRole("link", { name: "guidelines", exact: true }).click();
  await expect(page).toHaveURL(/\/guidelines$/);
});
