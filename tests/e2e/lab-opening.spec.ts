import { expect, test, type Page } from "@playwright/test";

/**
 * CP09: the opening sequence on mock data (lab only). The hit proxy is in the canvas,
 * so tests go through the DOM control (the keyboard route) or the `__selectWindow` hook.
 * Phases are recorded inside the page on every frame, so a slow software-GL frame
 * clock (GSAP lag smoothing stretches the timeline) cannot hide a short phase.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
  test.setTimeout(180_000);
});

type W = Window & { __phases?: string[] };

async function ready(page: Page) {
  await page.goto("/lab/scene");
  await page.waitForFunction(() => (window.__sceneStats?.triangles ?? 0) > 0, null, {
    timeout: 60_000,
  });
  await page.waitForFunction(() => window.__scenePhase === "idle");
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as W).__phases = seen;
    const tick = () => {
      const p = window.__scenePhase ?? "";
      if (seen[seen.length - 1] !== p) seen.push(p);
      requestAnimationFrame(tick);
    };
    tick();
  });
}

const phases = (page: Page) => page.evaluate(() => [...((window as W).__phases ?? [])]);
const until = (page: Page, phase: string) =>
  page.waitForFunction((p) => window.__scenePhase === p, phase, { timeout: 60_000 });

test("select → approach → reader hand-off → back → idle", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page);
  const open = page.getByRole("button", { name: "Open tonight’s window" });
  await open.focus();
  await page.keyboard.press("Enter");
  await until(page, "reading");
  const reader = page.getByTestId("reader-stub");
  await expect(reader.getByRole("heading", { name: "Reader stub" })).toBeVisible();
  await page.keyboard.press("Escape");
  await until(page, "idle");
  expect(await phases(page)).toEqual(["idle", "approaching", "reading", "returning", "idle"]);
  await expect(open).toBeVisible();
  expect(errors).toEqual([]);
});

test("a fast back mid-approach reverses cleanly", async ({ page }) => {
  await ready(page);
  await page.evaluate(() => window.__selectWindow?.());
  await until(page, "approaching");
  await page.keyboard.press("Escape");
  await until(page, "idle");
  // Never reached the reader: it retraced straight back.
  expect(await phases(page)).toEqual(["idle", "approaching", "returning", "idle"]);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("cross-fades to the reader without a camera flight", async ({ page }) => {
    await ready(page);
    await page.evaluate(() => window.__selectWindow?.());
    await until(page, "reading");
    expect(await phases(page)).toEqual(["idle", "reading"]);
  });
});
