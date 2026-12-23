import { expect, test } from "@playwright/test";

test("the lab scene loads the building GLB within the draw-call budget", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop-chromium", "one WebGL run is enough");
  const glb = page.waitForResponse((r) =>
    /\/assets\/models\/building\.[0-9a-f]{10}\.glb$/.test(r.url()),
  );
  await page.goto("/lab/scene");
  expect((await glb).status()).toBe(200);
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForFunction(() => (window.__sceneStats?.triangles ?? 0) > 0, null, {
    timeout: 30_000,
  });
  const stats = await page.evaluate(() => window.__sceneStats!);
  expect(stats.calls).toBeLessThanOrEqual(20);
  expect(stats.triangles).toBeLessThan(450_000); // spec §11 high-tier target
  // The stage is decorative: hidden from assistive technology.
  await expect(page.getByTestId("lab-stage")).toHaveAttribute("aria-hidden", "true");
});
