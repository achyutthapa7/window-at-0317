import { expect, test } from "@playwright/test";

/**
 * CP58 (D87): the building's other lit windows have a keyboard and no-WebGL route (DOM
 * twins, CLAUDE.md): the home directory lists them by what is in them, never by number.
 * Runs in the suite's default simple view.
 */
test("a glimpse opens from the directory by keyboard, is fiction, and steps back", async ({
  page,
}) => {
  await page.goto("/");
  const item = page.getByRole("button", { name: "A chessboard on the fourth floor" });
  await item.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("region", { name: "A chessboard on the fourth floor" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Fiction — part of the building")).toBeVisible();
  await expect(panel.getByText(/plays both sides/)).toBeVisible();
  await expect(
    panel.getByRole("heading", { name: "A chessboard on the fourth floor" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);

  await page.getByRole("button", { name: "A radio on a windowsill" }).click();
  await page.getByRole("button", { name: "Step back" }).click();
  await expect(page.getByRole("region", { name: "A radio on a windowsill" })).toHaveCount(0);
});

test("the directory names windows by what is in them, not by apartment number", async ({
  page,
}) => {
  await page.goto("/");
  const list = page.getByRole("heading", { name: /Through other windows/ });
  await expect(list).toBeVisible();
  const names = await page.locator("nav").filter({ has: list }).getByRole("button").allInnerTexts();
  expect(names.length).toBe(12);
  for (const n of names) expect(n).not.toMatch(/\b\d{3}\b/);
});

test.describe("with WebGL", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
    test.setTimeout(180_000);
  });

  test("opening a glimpse loads its own set behind the glass, and only that one (CP61)", async ({
    page,
  }) => {
    const sets: string[] = [];
    page.on("request", (r) => {
      const m = /\/models\/glimpse-([a-z]+)(?:-low)?\./.exec(r.url());
      if (m?.[1]) sets.push(m[1]);
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await expect(page.locator('[data-stage-state="scene"]')).toBeVisible({ timeout: 120_000 });
    const loaded = page.waitForResponse(/\/models\/glimpse-cat(?:-low)?\./, { timeout: 90_000 });
    await page.getByRole("button", { name: "A window with a cat in it" }).click();
    await expect(page.getByRole("region", { name: "A window with a cat in it" })).toBeVisible();
    expect((await loaded).ok()).toBe(true);
    expect([...new Set(sets)]).toEqual(["cat"]);
    expect(errors).toEqual([]);
  });
});
