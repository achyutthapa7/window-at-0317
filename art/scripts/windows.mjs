import { chromium } from "@playwright/test";

/**
 * CP58 review captures (docs/09 §1, D87): the exterior answering the pointer (a plain
 * dark window, a plain lit one, a glimpse, a room), then a glimpse at the glass and the
 * camera back on the orbit. Draw calls per frame by wrapping WebGL's draw calls.
 * Needs the lab server on :3300 (see CONTINUE_PROMPT). Review only: never a measurement.
 *
 *   node art/scripts/windows.mjs <outDir>
 */
const out = process.argv[2] ?? "art/review";
const BASE = "http://localhost:3300";
const counter = () => {
  const s = { calls: 0, tris: 0, frames: [] };
  for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) {
    const de = C.prototype.drawElements;
    C.prototype.drawElements = function (mode, count, ...rest) {
      s.calls += 1;
      if (mode === this.TRIANGLES) s.tris += count / 3;
      return de.call(this, mode, count, ...rest);
    };
    const dei = C.prototype.drawElementsInstanced;
    if (dei)
      C.prototype.drawElementsInstanced = function (mode, count, type, off, n) {
        s.calls += 1;
        if (mode === this.TRIANGLES) s.tris += (count / 3) * n;
        return dei.call(this, mode, count, type, off, n);
      };
    const da = C.prototype.drawArrays;
    C.prototype.drawArrays = function (mode, first, count) {
      s.calls += 1;
      return da.call(this, mode, first, count);
    };
  }
  const tick = (t) => {
    s.frames.push({ t, calls: s.calls, tris: s.tris });
    if (s.frames.length > 120) s.frames.shift();
    s.calls = 0;
    s.tris = 0;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__drawStats = s;
  window.__w0317Probe = {};
};
const stats = (page) =>
  page.evaluate(() => {
    const f = window.__drawStats.frames.filter((x) => x.calls > 0).slice(-30);
    const dt = (f.at(-1).t - f[0].t) / Math.max(1, f.length - 1);
    const calls = f.map((x) => x.calls);
    return { calls: [Math.min(...calls), Math.max(...calls)], fps: Math.round(1000 / dt) };
  });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await context.addInitScript(counter);
const page = await context.newPage();
await page.goto(BASE + "/");
await page.locator('[data-stage-state="scene"]').waitFor({ timeout: 180_000 });
await page.waitForTimeout(6000);
console.log(
  "overview",
  JSON.stringify(await stats(page)),
  await page.locator("[data-tier]").getAttribute("data-tier"),
);
await page.screenshot({ path: `${out}/overview.jpg`, quality: 85 });
const at = (slot) => page.evaluate((s) => window.__w0317Probe.windows?.[s] ?? null, slot);
for (const [name, slot] of [
  ["plain-dark", "WIN_F05_B05_A"],
  ["plain-lit", "WIN_F02_B04_A"],
  ["glimpse-cat", "WIN_F03_B06_A"],
  ["room-404", "WIN_F04_B03_A"],
]) {
  const p = await at(slot);
  if (!p) {
    console.log(name, "not on screen");
    continue;
  }
  await page.mouse.move(p.x, p.y);
  await page.waitForTimeout(1500);
  const hint = await page
    .locator("p[data-window]")
    .innerText()
    .catch(() => "");
  console.log(name, slot, JSON.stringify(hint));
  await page.screenshot({ path: `${out}/hover-${name}.jpg`, quality: 85 });
  // a close crop to judge the glint
  await page.screenshot({
    path: `${out}/hover-${name}-crop.jpg`,
    clip: { x: Math.max(0, p.x - 120), y: Math.max(0, p.y - 90), width: 240, height: 180 },
  });
}
const cat = await at("WIN_F03_B06_A");
await page.mouse.move(cat.x, cat.y);
await page.mouse.click(cat.x, cat.y);
await page.getByRole("region", { name: "A window with a cat in it" }).waitFor({ timeout: 90_000 });
await page.waitForTimeout(1500);
console.log("glimpse", JSON.stringify(await stats(page)));
await page.screenshot({ path: `${out}/glimpse-cat.jpg`, quality: 85 });
await page.keyboard.press("Escape");
await page.waitForTimeout(4000);
await page.screenshot({ path: `${out}/glimpse-back.jpg`, quality: 85 });
await browser.close();
