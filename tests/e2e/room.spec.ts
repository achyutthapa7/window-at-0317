import { expect, test, type Page } from "@playwright/test";
import { floorPicker } from "./floors";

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

  test("sound is off until the visitor turns it on, and the choice is kept (CP54)", async ({
    page,
  }) => {
    await page.goto("/room/905");
    await page.waitForLoadState("networkidle"); // a click before hydration does nothing (WebKit)
    const off = page.getByRole("button", { name: "Sound off" });
    await expect(off).toHaveAttribute("aria-pressed", "false");
    await off.click();
    const on = page.getByRole("button", { name: "Sound on" });
    await expect(on).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: "Sound on" })).toBeVisible();
    await page.getByRole("button", { name: "Sound on" }).click();
    await expect(page.getByRole("button", { name: "Sound off" })).toBeVisible();
  });

  test("a room's recorded bed loads only once sound is on (CP64)", async ({ page }) => {
    const beds: string[] = [];
    page.on("request", (r) => {
      if (/\/sounds\/bed-/.test(r.url())) beds.push(r.url());
    });
    await page.goto("/room/811");
    await page.waitForLoadState("networkidle"); // hydrated, so the click below counts
    await expect(page.getByRole("button", { name: "Sound off" })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(beds).toEqual([]); // off by default: nothing is fetched, nothing plays
    const loaded = page.waitForResponse(/\/sounds\/bed-811\.[0-9a-f]{10}\.m4a$/);
    await page.getByRole("button", { name: "Sound off" }).click();
    expect((await loaded).ok()).toBe(true);
    await page.getByRole("button", { name: "Sound on" }).click();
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

  test("the stairwell and the roof are fiction, joined to the rooms by the stairs (CP43)", async ({
    page,
  }) => {
    await page.goto("/room/stairwell");
    await expect(page.getByRole("heading", { level: 1, name: "The stairwell" })).toBeVisible();
    await expect(
      page.getByText("Fiction — part of the building", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await expect(page).toHaveTitle(/The stairwell · Fiction/);
    await (await floorPicker(page)).getByRole("link", { name: "Floor 4 · Apartment 404" }).click();
    await expect(page).toHaveURL(/\/room\/404$/);
    await page.getByRole("link", { name: "Out to the stairs" }).click();
    await expect(page).toHaveURL(/\/room\/stairwell$/);
    await (await floorPicker(page)).getByRole("link", { name: "Roof · The roof" }).click();
    await expect(page).toHaveURL(/\/room\/rooftop$/);
    await expect(page.getByRole("heading", { level: 1, name: "The roof" })).toBeVisible();
    await expect(
      page.getByText("Fiction — part of the building", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Down the stairs" }).click();
    await expect(page).toHaveURL(/\/room\/stairwell$/);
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

  test("unknown rooms are not found, and 307 is a locked door (never indexed)", async ({
    page,
  }) => {
    // Cache Components streams a request-time notFound() with status 200 plus noindex
    // (Next docs, loading.md "Status codes"); the not-found UI is what users get.
    await page.goto("/room/999");
    await expect(page.getByRole("heading", { name: "There is no window here." })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    // CP44: 307 exists but stays closed until the clue chain opens it on this device.
    await page.goto("/room/307");
    await expect(page.getByRole("heading", { level: 1, name: "A locked door" })).toBeVisible();
    await expect(page.getByText("Fiction — part of the building", { exact: true })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.getByText("Apartment 307")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Things here" })).toHaveCount(0);
    await page.getByRole("link", { name: "Back to the stairs" }).click();
    await expect(page).toHaveURL(/\/room\/stairwell$/);
    // The stairwell's own page has rendered: the link's navigation is over (WebKit
    // could otherwise still be finishing it when the next goto starts).
    await expect(page.getByRole("navigation", { name: "Floors" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expect(
      page.getByRole("navigation", { name: "Floors" }).getByText("Apartment 307"),
    ).toHaveCount(0);
    await page.goto("/");
    await expect(
      page.getByRole("navigation", { name: /Inside the building/ }).getByText("Apartment 307"),
    ).toHaveCount(0);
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

  test("a room loads only its own interior, and + and − zoom the view (CP51, brief §13.16)", async ({
    page,
  }) => {
    const models: string[] = [];
    page.on("request", (r) => {
      const m = /\/models\/(room-[a-z0-9]+)(?:-low)?\./.exec(r.url());
      if (m) models.push(m[1]!);
    });
    await enterFromHome(page);
    expect([...new Set(models)]).toEqual(["room-602"]);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.locator("body").press("+");
    await page.locator("body").press("-");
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

  test("the floor picker goes from landing to landing and into 404 (CP43)", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/room/stairwell");
    await expect(stands(page)).toBeVisible({ timeout: 120_000 });
    const floors = await floorPicker(page);
    const landing = floors.getByRole("button", { name: "Floor 3 · The landing" });
    await landing.click();
    await expect(landing).toHaveAttribute("aria-pressed", "true");
    await floors.getByRole("link", { name: "Floor 4 · Apartment 404" }).click();
    await expect(page).toHaveURL(/\/room\/404$/);
    // Straight from room to room: a fade, never the exterior in between.
    await expect(stands(page).getByRole("button", { name: "His armchair" })).toBeVisible({
      timeout: 90_000,
    });
    await expect(page.getByText("Drag to look around", { exact: false })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("enters with a fade only", async ({ page }) => {
      await enterFromHome(page);
      await expect(stands(page)).toBeVisible();
    });
  });
});

test.describe("on a phone (CP47)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "mobile-chromium", "one touch WebGL run is enough");
    test.setTimeout(240_000);
  });

  test("the room's hint says drag and tap, and the controls stay on screen", async ({ page }) => {
    await page.goto("/room/602");
    const stands = page.getByRole("navigation", { name: "Where to stand" });
    await expect(stands).toBeVisible({ timeout: 120_000 });
    await expect(page.getByText("Drag to look around, tap a thing to notice it")).toBeVisible();
    const box = await page.getByRole("link", { name: "Leave the room" }).boundingBox();
    const view = page.viewportSize()!;
    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(view.width);
    // Tapping a standpoint works by touch.
    await stands.getByRole("button", { name: "The desk" }).tap();
    await expect(stands.getByRole("button", { name: "The desk" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("the floors fold behind a button in portrait (CP48)", async ({ page }) => {
    await page.goto("/room/stairwell");
    const nav = page.getByRole("navigation", { name: "Floors" });
    const toggle = nav.getByRole("button", { name: "Floors", exact: true });
    await expect(toggle).toBeVisible();
    await expect(nav.getByRole("link", { name: "Roof · The roof" })).toBeHidden();
    await floorPicker(page);
    await expect(nav.getByRole("link", { name: "Roof · The roof" })).toBeVisible();
  });
});
