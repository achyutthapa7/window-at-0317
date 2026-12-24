import { expect, test } from "@playwright/test";

/** CP14: one persistent stage across experience routes, with the live scene. */
test.use({ storageState: { cookies: [], origins: [] } });

test("navigating between routes never remounts the stage", async ({ page }) => {
  await page.goto("/");
  const shell = page.locator("[data-stage] [data-tier]");
  await expect(shell).toHaveCount(1);
  await shell.evaluate((el) => el.setAttribute("data-mark", "first"));
  for (const [name, url] of [
    [/archive/i, /\/archive$/],
    [/about|how it works/i, /\/about$/],
  ] as const) {
    await page.getByRole("navigation").getByRole("link", { name }).first().click();
    // Wait for the commit: a second click before it would replace, not push, history.
    await expect(page).toHaveURL(url);
    await expect(page.locator("[data-stage] [data-mark=first]")).toHaveCount(1);
  }
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("[data-stage] [data-mark=first]")).toHaveCount(1);
  expect(await page.locator("[data-stage] canvas").count()).toBeLessThanOrEqual(1);
});

test("simple view keeps the static building and is remembered", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Simple view" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-stage] [data-tier=static]")).toHaveCount(1);
  await page.reload();
  await expect(page.locator("[data-stage] [data-tier=static]")).toHaveCount(1);
  await expect(page.locator("[data-stage] canvas")).toHaveCount(0);
});

test("focusing an archive entry highlights its window in the building", async ({ page }) => {
  await page.goto("/archive");
  const first = page.getByRole("main").getByRole("link").first();
  await first.focus();
  await expect(page.locator("[data-stage] [data-highlight]")).toHaveAttribute(
    "data-highlight",
    /^WIN_F\d{2}_B\d{2}_[A-Z]$/,
  );
  await first.blur();
  await expect(page.locator("[data-stage] [data-highlight]")).toHaveCount(0);
});
