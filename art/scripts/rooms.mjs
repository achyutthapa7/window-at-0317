import { chromium } from "@playwright/test";

/**
 * Room review captures (CP44): every standpoint of the given spaces, desktop and
 * portrait, with draw calls and triangles counted per frame by wrapping WebGL's draw
 * calls (no probe in the app). Needs the lab server on :3300 (see CONTINUE_PROMPT).
 *
 *   node art/scripts/rooms.mjs <outDir> <space> [<space> …] [--progress <json>]
 *
 * `--progress` seeds device progress (`w0317.found`), e.g. to open 307. `--high`
 * reports a desktop GPU to the tier detection (review of high-tier features such as
 * rain on glass) and runs a steady 60 FPS clock, so the runtime guard does not step
 * down on a slow software renderer. Review captures only: never a measurement.
 */
const args = process.argv.slice(2);
const at = args.indexOf("--progress");
const progress = at >= 0 ? args.splice(at, 2)[1] : null;
const hi = args.indexOf("--high");
const high = hi >= 0 && args.splice(hi, 1).length > 0;
const steadyClock = () => {
  let now = 0;
  let last = -1;
  const raf = window.requestAnimationFrame.bind(window);
  performance.now = () => now;
  // One step per real frame, however many loops ask for it.
  window.requestAnimationFrame = (cb) =>
    raf((real) => {
      if (real !== last) {
        last = real;
        now += 1000 / 60;
      }
      cb(now);
    });
};
const spoofGpu = () => {
  const RENDERER = 0x9246; // UNMASKED_RENDERER_WEBGL
  for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) {
    const get = C.prototype.getParameter;
    C.prototype.getParameter = function (p) {
      if (p === RENDERER)
        return "ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 Direct3D11 vs_5_0 ps_5_0, D3D11)";
      return get.call(this, p);
    };
  }
};
const [out = "art/review", ...spaces] = args;
const BASE = process.env.REVIEW_BASE ?? "http://localhost:3300";
const VIEWS = { desktop: { width: 1280, height: 720 }, portrait: { width: 390, height: 844 } };

const counter = () => {
  const s = { calls: 0, tris: 0, frames: [] };
  for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) {
    const de = C.prototype.drawElements;
    C.prototype.drawElements = function (mode, count, ...rest) {
      s.calls += 1;
      if (mode === this.TRIANGLES) s.tris += count / 3;
      return de.call(this, mode, count, ...rest);
    };
    const da = C.prototype.drawArrays;
    C.prototype.drawArrays = function (mode, first, count) {
      s.calls += 1;
      if (mode === this.TRIANGLES) s.tris += count / 3;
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
};

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
for (const [view, viewport] of Object.entries(VIEWS)) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(counter);
  if (high) await context.addInitScript(spoofGpu);
  if (high) await context.addInitScript(steadyClock);
  if (progress) {
    await context.addInitScript((p) => window.localStorage.setItem("w0317.found", p), progress);
  }
  const page = await context.newPage();
  for (const space of spaces) {
    // CP63: the moment room is inside today's window (the home page links to it).
    if (space === "moment") {
      await page.goto(BASE + "/");
      const href = await page.getByRole("link", { name: "Open the window" }).getAttribute("href");
      await page.goto(`${BASE}${href}/inside`);
    } else await page.goto(`${BASE}/room/${space}`);
    const stands = page.getByRole("navigation", { name: "Where to stand" });
    await stands.waitFor({ timeout: 180_000 });
    const buttons = stands.getByRole("button");
    for (let i = 0; i < (await buttons.count()); i += 1) {
      const button = buttons.nth(i);
      const label = (await button.innerText()).trim();
      await button.click();
      await page.waitForTimeout(high ? 15_000 : 4500);
      const stats = await page.evaluate(() => {
        const f = window.__drawStats.frames.filter((x) => x.calls > 0).slice(-30);
        const dt = (f.at(-1).t - f[0].t) / Math.max(1, f.length - 1);
        const calls = f.map((x) => x.calls);
        const tris = f.map((x) => Math.round(x.tris));
        return {
          calls: [Math.min(...calls), Math.max(...calls)],
          triangles: [Math.min(...tris), Math.max(...tris)],
          fps: Math.round(1000 / dt),
        };
      });
      const tier = await page.locator("[data-tier]").getAttribute("data-tier");
      console.log(space, view, label, tier, JSON.stringify(stats));
      await page.screenshot({ path: `${out}/${space}-${view}-${slug(label)}.png` });
    }
  }
  await context.close();
}
await browser.close();
