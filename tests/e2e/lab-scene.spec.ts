import { expect, test } from "@playwright/test";

test("the lab scene loads the building and its lightmaps within budget", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop-chromium", "one WebGL run is enough");
  const glb = page.waitForResponse((r) =>
    /\/assets\/models\/building\.[0-9a-f]{10}\.glb$/.test(r.url()),
  );
  const lightmap = page.waitForResponse((r) =>
    /\/assets\/models\/lightmap-facade(-low)?\.[0-9a-f]{10}\.ktx2$/.test(r.url()),
  );
  await page.goto("/lab/scene");
  expect((await glb).status()).toBe(200);
  expect((await lightmap).status()).toBe(200);
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForFunction(() => (window.__sceneStats?.triangles ?? 0) > 0, null, {
    timeout: 30_000,
  });
  const stats = await page.evaluate(() => window.__sceneStats!);
  // All passes of a frame are counted (CP07 post, CP08 hero rig ~26). Guide §6 high tier: < 150.
  expect(stats.calls).toBeLessThanOrEqual(90);
  expect(stats.triangles).toBeLessThan(450_000); // spec §11 high-tier target
  // The stage is decorative: hidden from assistive technology.
  await expect(page.getByTestId("lab-stage")).toHaveAttribute("aria-hidden", "true");
});

test("the look-dev panel exposes labelled controls and a histogram", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop-chromium", "one WebGL run is enough");
  await page.goto("/lab/scene?panel=1");
  const panel = page.getByRole("complementary", { name: "Look development" });
  await expect(panel.getByRole("slider", { name: /Exposure/ })).toBeVisible();
  await expect(panel.getByRole("slider", { name: /Lightmap/ })).toBeVisible();
  await expect(panel.getByRole("slider", { name: /Emissive/ })).toBeVisible();
  await expect(panel.getByText(/crushed black \d/)).toBeVisible({ timeout: 30_000 });
});

test("slot states can be toggled in the lab without errors", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop-chromium", "one WebGL run is enough");
  test.setTimeout(120_000); // each state change re-renders the hero rig; slow under parallel load
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/lab/scene?panel=1");
  await page.waitForFunction(() => (window.__sceneStats?.triangles ?? 0) > 0, null, {
    timeout: 30_000,
  });
  const panel = page.getByRole("group", { name: "Slot state" });
  await panel.getByLabel("Slot").selectOption("WIN_F03_B02_A");
  for (const state of ["current", "archived", "expectant", "dark", "inhabited"]) {
    await panel.getByLabel("State").selectOption(state);
  }
  await panel.getByRole("button", { name: "Reset to ambient" }).click();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  // Interiors + doors + 3 frame variants are instanced: draw calls stay in budget (all passes).
  expect((await page.evaluate(() => window.__sceneStats!)).calls).toBeLessThanOrEqual(90);
});
