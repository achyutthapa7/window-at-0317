import { expect, test, type Page } from "@playwright/test";

/** CP39: rooms (07 §2, §4): the DOM twin everywhere; enter, look and leave with WebGL. */
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("room page (DOM twin)", () => {
  test("Apartment 602 is labelled fiction and leads back to the building", async ({ page }) => {
    await page.goto("/room/602");
    await expect(page.getByRole("heading", { level: 1, name: "Apartment 602" })).toBeVisible();
    await expect(page.getByText("Fiction — part of the building", { exact: true })).toBeVisible();
    await expect(page).toHaveTitle(/Apartment 602 · Fiction/);
    await page.getByRole("link", { name: "Leave the room" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("rooms 404, 811, 203 and 905 are fiction too (CP41–CP42)", async ({ page }) => {
    const rooms: [string, string][] = [
      ["404", "The tea living room"],
      ["811", "The study with letters"],
      ["203", "The photograph room"],
      ["905", "The radio room"],
    ];
    for (const [slug, kind] of rooms) {
      await page.goto(`/room/${slug}`);
      await expect(
        page.getByRole("heading", { level: 1, name: `Apartment ${slug}` }),
      ).toBeVisible();
      await expect(page.getByText(kind, { exact: true })).toBeVisible();
      await expect(page.getByText("Fiction — part of the building", { exact: true })).toBeVisible();
      await expect(page).toHaveTitle(new RegExp(`Apartment ${slug} · Fiction`));
    }
  });

  test("the home page lists the room, also in simple view", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Simple view" }).click();
    const nav = page.getByRole("navigation", { name: /Inside the building/ });
    await nav.getByRole("link", { name: "Apartment 602" }).click();
    await expect(page).toHaveURL(/\/room\/602$/);
    await expect(page.locator("[data-stage] canvas")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Apartment 602" })).toBeVisible();
  });

  test("unknown and hidden rooms are not found (and never indexed)", async ({ page }) => {
    // Cache Components streams a request-time notFound() with status 200 plus noindex
    // (Next docs, loading.md "Status codes"); the not-found UI is what users get.
    for (const slug of ["999", "307"]) {
      await page.goto(`/room/${slug}`);
      await expect(page.getByRole("heading", { name: "There is no window here." })).toBeVisible();
      await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
      await expect(page.getByText("Apartment 307")).toHaveCount(0);
    }
  });
});

test.describe("with WebGL", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
    test.setTimeout(240_000);
  });

  const stands = (page: Page) => page.getByRole("navigation", { name: "Where to stand" });

  async function enterFromHome(page: Page) {
    await page.goto("/");
    const shell = page.locator("[data-stage-state]");
    await expect(shell).toHaveAttribute("data-stage-state", "scene", { timeout: 90_000 });
    await page
      .getByRole("navigation", { name: /Inside the building/ })
      .getByRole("link", { name: "Apartment 602" })
      .click();
    await expect(page).toHaveURL(/\/room\/602$/);
    await expect(stands(page)).toBeVisible({ timeout: 90_000 }); // inside the 3D room
  }

  test("enter, move between standpoints, Escape leaves", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await enterFromHome(page);
    const desk = stands(page).getByRole("button", { name: "The desk" });
    await desk.click();
    await expect(desk).toHaveAttribute("aria-pressed", "true");
    await page.locator("body").press("ArrowLeft");
    await page.locator("body").press("Escape");
    await expect(page).toHaveURL(/\/$/);
    await expect(stands(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("browser back leaves the room", async ({ page }) => {
    await enterFromHome(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Drag to look around", { exact: false })).toBeVisible({
      timeout: 60_000,
    });
  });

  test("a direct link enters the room once the building has loaded", async ({ page }) => {
    await page.goto("/room/602");
    await expect(stands(page)).toBeVisible({ timeout: 120_000 });
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("enters with a fade only", async ({ page }) => {
      await enterFromHome(page);
      await expect(stands(page)).toBeVisible();
    });
  });
});
