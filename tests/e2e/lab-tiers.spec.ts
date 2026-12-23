import { expect, test } from "@playwright/test";

/** CP10: tier assets and the step-down guard (lab only; one WebGL run is enough). */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop-chromium", "one WebGL run is enough");
  test.setTimeout(120_000);
});

test("the low tier loads the light building and the 1K lightmaps, never the high ones", async ({
  page,
}) => {
  const models: string[] = [];
  page.on("request", (r) => {
    const m = /\/models\/([^/?]+)$/.exec(r.url());
    if (m) models.push(m[1]!);
  });
  await page.goto("/lab/scene?tier=low");
  await page.waitForFunction(() => (window.__sceneStats?.triangles ?? 0) > 0, null, {
    timeout: 60_000,
  });
  expect(models.some((f) => f.startsWith("building-low."))).toBe(true);
  expect(models.some((f) => /^building\.[0-9a-f]+\.glb$/.test(f))).toBe(false);
  expect(
    models.filter((f) => f.startsWith("lightmap-facade")).every((f) => f.includes("-low.")),
  ).toBe(true);
  // Guide §6 low tier: < 60 draw calls (all passes).
  expect((await page.evaluate(() => window.__sceneStats!)).calls).toBeLessThan(60);
});

test("an unpinned lab detects a tier and only ever steps down", async ({ page }) => {
  await page.goto("/lab/scene");
  await page.waitForFunction(() => window.__sceneTier !== undefined, null, { timeout: 60_000 });
  const order = ["high", "medium", "low"];
  const seen: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    seen.push((await page.evaluate(() => window.__sceneTier))!);
    await page.waitForTimeout(1_000);
  }
  for (let i = 1; i < seen.length; i += 1) {
    expect(order.indexOf(seen[i]!)).toBeGreaterThanOrEqual(order.indexOf(seen[i - 1]!));
  }
});
