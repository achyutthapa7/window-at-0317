import { chromium } from "@playwright/test";
// Building centre: facade A at z=0 facing +Z, 32 m wide (x 0..32), 13.6 m deep.
const cx = 16,
  cz = -6.8,
  ty = 18,
  r = 88,
  h = 18;
// Usage: node art/scripts/angles.mjs <outDir> (needs the lab server on :3300).
const out = process.argv[2] ?? "art/review";
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
for (const deg of [0, 45, 90, 135, 180, 225, 270, 315]) {
  const a = (deg * Math.PI) / 180;
  const px = (cx + r * Math.sin(a)).toFixed(2),
    pz = (cz + r * Math.cos(a)).toFixed(2);
  await page.goto(`http://localhost:3300/lab/scene?cam=${px},${h},${pz},${cx},${ty},${cz},44`);
  await page.waitForFunction(() => (window.__sceneStats?.triangles ?? 0) > 0, null, {
    timeout: 90_000,
  });
  await page.waitForTimeout(2500);
  const s = await page.evaluate(() => window.__sceneStats);
  console.log(deg, JSON.stringify(s));
  await page
    .locator("canvas")
    .first()
    .screenshot({ path: `${out}/angle-${deg}.png` });
}
await browser.close();
