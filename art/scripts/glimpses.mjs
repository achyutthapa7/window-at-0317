import { chromium } from "@playwright/test";

/**
 * CP61 review captures: each of the 12 glimpse windows opened from the home page's
 * "Through other windows" list, the camera at the glass looking at its set
 * (art/scripts/kit/roomglimpses.py), then stepped back. Draw calls per frame by
 * wrapping WebGL's draw calls. Needs the lab server on :3300 (see CONTINUE_PROMPT).
 * Review only: never a measurement.
 *
 *   node art/scripts/glimpses.mjs <outDir>
 */
const out = process.argv[2] ?? "art/review";
const BASE = "http://localhost:3300";
const counter = () => {
  const s = { calls: 0, frames: [] };
  for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) {
    for (const fn of ["drawElements", "drawArrays", "drawElementsInstanced"]) {
      const orig = C.prototype[fn];
      if (!orig) continue;
      C.prototype[fn] = function (...args) {
        s.calls += 1;
        return orig.apply(this, args);
      };
    }
  }
  const tick = () => {
    s.frames.push(s.calls);
    if (s.frames.length > 60) s.frames.shift();
    s.calls = 0;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__drawStats = s;
};
const calls = (page) =>
  page.evaluate(() => {
    const f = window.__drawStats.frames.filter((x) => x > 0).slice(-20);
    return [Math.min(...f), Math.max(...f)];
  });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await context.addInitScript(counter);
const page = await context.newPage();
await page.goto(BASE + "/");
await page.locator('[data-stage-state="scene"]').waitFor({ timeout: 180_000 });
await page.waitForTimeout(5000);
const list = page.getByRole("heading", { name: /Through other windows/ }).locator("xpath=..");
const names = await list.getByRole("button").allInnerTexts();
for (const [k, name] of names.entries()) {
  await list.getByRole("button", { name, exact: true }).evaluate((b) => b.click());
  const panel = page.getByRole("region", { name });
  await panel.waitFor({ timeout: 90_000 });
  await page.waitForTimeout(4000); // the flight, and the set's GLB on the first open
  console.log(k, name, JSON.stringify(await calls(page)));
  await page.screenshot({ path: `${out}/glimpse-${String(k).padStart(2, "0")}.jpg`, quality: 82 });
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached", timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(2500);
}
await browser.close();
