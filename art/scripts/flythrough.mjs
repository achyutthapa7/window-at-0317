import { chromium } from "@playwright/test";

/**
 * Fly-through review frames (CP50): opens the home page on the lab server (:3300),
 * enters a room from the directory and saves a frame every few hundred steps of a
 * steady 60 FPS clock (one step per real frame, as in rooms.mjs), then leaves.
 *
 *   node art/scripts/flythrough.mjs <outDir> <space> [--portrait]
 */
const args = process.argv.slice(2);
const portrait = args.includes("--portrait");
const [out = "art/review", space = "602"] = args.filter((a) => !a.startsWith("--"));
const steadyClock = () => {
  let now = 0;
  let last = -1;
  const raf = window.requestAnimationFrame.bind(window);
  performance.now = () => now;
  const epoch = Date.now();
  Date.now = () => epoch + now; // GSAP's ticker reads it too
  window.requestAnimationFrame = (cb) =>
    raf((real) => {
      if (real !== last) {
        last = real;
        now += 1000 / 60;
      }
      cb(now);
    });
  window.__clock = () => now;
};
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const viewport = portrait ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const context = await browser.newContext({ viewport });
await context.addInitScript(steadyClock);
const page = await context.newPage();
await page.goto("http://localhost:3300/");
await page.locator('[data-stage-state="scene"]').waitFor({ state: "attached", timeout: 180_000 });
await page.waitForTimeout(3000);
const name = portrait ? `${space}-portrait` : space;
const frames = async (label, n, gapMs) => {
  for (let i = 0; i < n; i += 1) {
    const t = await page.evaluate(() => window.__clock());
    await page.screenshot({ path: `${out}/${name}-${label}-${String(i).padStart(2, "0")}.png` });
    console.log(label, i, `${(t / 1000).toFixed(2)} s`);
    // Wait for the steady clock to move on by gapMs of scene time.
    await page.waitForFunction((until) => window.__clock() >= until, t + gapMs, {
      timeout: 120_000,
    });
  }
};
await page
  .getByRole("navigation", { name: /Inside the building/ })
  .getByRole("link")
  .first()
  .hover();
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/${name}-pointed.png` });
await page.locator(`a[href="/room/${space}"]`).first().click();
await frames("enter", 16, 300);
await page.getByRole("navigation", { name: "Where to stand" }).waitFor({ timeout: 120_000 });
await page.screenshot({ path: `${out}/${name}-inside.png` });
await page.getByRole("link", { name: "Leave the room" }).click();
await frames("leave", 10, 450);
await browser.close();
