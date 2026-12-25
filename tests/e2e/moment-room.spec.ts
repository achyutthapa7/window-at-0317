import { expect, test } from "@playwright/test";

const LEAK = "UNRELEASED FIXTURE";

/**
 * CP63 (D91): the room behind today's window. Its page on the table is today's moment,
 * in the DOM (the keyboard and no-WebGL route); only the current moment has a room.
 * Runs in the suite's default simple view; one WebGL run opts into the scene.
 */
test("today's moment has a room, and its page is the moment", async ({ page }) => {
  await page.goto("/");
  const href = await page.getByRole("link", { name: "Open the window" }).getAttribute("href");
  await page.goto(href!);
  await page.getByRole("link", { name: "Step inside the room" }).click();
  await expect(page).toHaveURL(new RegExp(`${href}/inside$`));
  await expect(
    page.getByRole("heading", { level: 1, name: "The room behind the window" }),
  ).toBeVisible();
  // Not a story space: no fiction label, and nothing of another moment.
  await expect(page.getByRole("main").getByText(/Fiction/)).toHaveCount(0);
  const toggle = page.getByRole("button", { name: "The page on the table" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const panel = page.getByRole("region", { name: "The page on the table" });
  await expect(panel.getByRole("heading", { name: "Fixture: Tonight's window" })).toBeFocused();
  await expect(panel.getByText("Editorial story")).toBeVisible();
  expect(await page.content()).not.toContain(LEAK);
  await panel.getByRole("link", { name: /Back to the window/ }).click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("an archived moment has no room; an unknown date is not found", async ({ page }) => {
  await page.goto("/m/2026-12-01");
  await expect(page.getByRole("link", { name: "Step inside the room" })).toHaveCount(0);
  await page.goto("/m/2026-12-01/inside");
  await expect(page).toHaveURL(/\/m\/2026-12-01$/);
  // As its own page (it streams): the not-found state, nothing else.
  await page.goto("/m/1999-01-01/inside");
  await expect(page.getByRole("heading", { name: "There is no window here." })).toBeVisible();
});

test.describe("with WebGL", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
    test.setTimeout(180_000);
  });

  test("the moment room loads at today's window and its standpoints work", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    const href = await page.getByRole("link", { name: "Open the window" }).getAttribute("href");
    const loaded = page.waitForResponse(/\/models\/room-moment(?:-low)?\./, { timeout: 120_000 });
    await page.goto(`${href}/inside`);
    expect((await loaded).ok()).toBe(true);
    const stands = page.getByRole("navigation", { name: "Where to stand" });
    await expect(stands).toBeVisible({ timeout: 120_000 });
    await stands.getByRole("button", { name: "The table" }).click();
    await expect(stands.getByRole("button", { name: "The table" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "The page on the table" }).click();
    await expect(
      page.getByRole("region", { name: "The page on the table" }).getByRole("heading"),
    ).toHaveText("Fixture: Tonight's window");
    expect(errors).toEqual([]);
  });
});
