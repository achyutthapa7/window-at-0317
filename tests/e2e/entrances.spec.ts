import { expect, test, type Page } from "@playwright/test";

/**
 * CP50 (the real-rooms brief §2): rooms are entered from the building itself. A room's
 * window can be pointed at (it warms, the hint names it) and clicked; the directory on
 * the home page warms the same window; an apartment is entered through its window with
 * no fade, and left the same way.
 */
test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
  test.setTimeout(300_000);
});

type Probe = { entrances?: Record<string, { x: number; y: number }> };

async function scene(page: Page) {
  // The test hook (D82): entrances publish their screen positions on this object.
  await page.addInitScript(() => {
    (window as unknown as { __w0317Probe: Probe }).__w0317Probe = {};
  });
  await page.goto("/");
  const shell = page.locator("[data-stage-state]");
  await expect(shell).toHaveAttribute("data-stage-state", "scene", { timeout: 120_000 });
  return shell;
}

const entranceAt = (page: Page, id: string) =>
  page.evaluate(
    (room) => (window as unknown as { __w0317Probe: Probe }).__w0317Probe.entrances?.[room] ?? null,
    id,
  );

test("the directory warms a room's window in the building", async ({ page }) => {
  const shell = await scene(page);
  const directory = page.getByRole("navigation", { name: /Inside the building/ });
  await directory.getByRole("link", { name: "Apartment 404" }).hover();
  await expect(shell).toHaveAttribute("data-entrance", "404");
  await directory.getByRole("link", { name: "Apartment 602" }).focus();
  await expect(shell).toHaveAttribute("data-entrance", "602");
  await page.mouse.move(5, 5);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(shell).not.toHaveAttribute("data-entrance", /.+/);
});

test("pointing at a window names it; clicking it flies in through the window", async ({ page }) => {
  const shell = await scene(page);
  // Facade A faces the opening shot: 404 is the tea living room's window there.
  await expect.poll(() => entranceAt(page, "404"), { timeout: 60_000 }).not.toBeNull();
  await page.evaluate(() => {
    const w = window as unknown as { __darkSeen: boolean };
    w.__darkSeen = false;
    new MutationObserver(() => {
      if (document.querySelector("[data-dark]")) w.__darkSeen = true;
    }).observe(document.body, { subtree: true, attributes: true });
  });
  const at = (await entranceAt(page, "404"))!;
  await page.mouse.move(at.x, at.y);
  await expect(shell).toHaveAttribute("data-entrance", "404", { timeout: 30_000 });
  await expect(page.locator('p[data-entrance="404"]')).toHaveText(
    "Apartment 404 · The tea living room",
  );
  await page.mouse.click(at.x, at.y);
  await expect(page).toHaveURL(/\/room\/404$/);
  const stands = page.getByRole("navigation", { name: "Where to stand" });
  await expect(stands).toBeVisible({ timeout: 120_000 });
  await expect(stands.getByRole("button", { name: "Inside the window" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // The room keeps the frame: the list and the description fold behind buttons (CP50).
  await expect(page.getByRole("button", { name: "The two cups", exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "About this room" })).toBeVisible();
  // Through the window, not a cut to black.
  expect(await page.evaluate(() => (window as unknown as { __darkSeen: boolean }).__darkSeen)).toBe(
    false,
  );
  await page.getByRole("link", { name: "Leave the room" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("[data-stage] canvas")).toHaveCount(1);
  await expect(stands).toHaveCount(0);
});

test("a drag across a window orbits and does not enter", async ({ page }) => {
  await scene(page);
  await expect.poll(() => entranceAt(page, "404"), { timeout: 60_000 }).not.toBeNull();
  const at = (await entranceAt(page, "404"))!;
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (let i = 1; i <= 3; i++) await page.mouse.move(at.x + i * 60, at.y);
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Back to the building" })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

const windowAt = (page: Page, slot: string) =>
  page.evaluate(
    (s) =>
      (
        window as unknown as {
          __w0317Probe: { windows?: Record<string, { x: number; y: number }> };
        }
      ).__w0317Probe.windows?.[s] ?? null,
    slot,
  );

test("CP58: every window answers; a glimpse comes up to the glass and steps back", async ({
  page,
}) => {
  const shell = await scene(page);
  // A plain window on the facade of the opening shot names itself and is not a link.
  await expect.poll(() => windowAt(page, "WIN_F05_B05_A"), { timeout: 60_000 }).not.toBeNull();
  const plain = (await windowAt(page, "WIN_F05_B05_A"))!;
  await page.mouse.move(plain.x, plain.y);
  const hint = page.locator('p[data-window="WIN_F05_B05_A"]');
  await expect(hint).toHaveAttribute("data-role", "plain", { timeout: 30_000 });
  await expect(hint).not.toHaveText("");
  await page.mouse.click(plain.x, plain.y);
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("region", { name: /./ }).filter({ hasText: "Step back" }),
  ).toHaveCount(0);

  // The cat's window (a glimpse): its title in the hint, then the camera at the glass.
  const cat = (await windowAt(page, "WIN_F03_B06_A"))!;
  await page.mouse.move(cat.x, cat.y);
  await expect(page.locator('p[data-window="WIN_F03_B06_A"]')).toHaveText(
    "A window with a cat in it",
  );
  await page.mouse.click(cat.x, cat.y);
  const panel = page.getByRole("region", { name: "A window with a cat in it" });
  await expect(panel).toBeVisible({ timeout: 60_000 });
  await expect(panel.getByText("Fiction — part of the building")).toBeVisible();
  await expect(page).toHaveURL(/\/$/); // a glimpse is not a room
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  // Back where it was: the orbit and its hint return, still on the building.
  await expect(page.getByRole("button", { name: "Back to the building" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(shell).toHaveAttribute("data-stage-state", "scene");
});
