import { chromium, devices } from "@playwright/test";

/**
 * Payload measurement (CP48, 07 §10): bytes on the wire for the 3D scene, per tier.
 * Opens the home page and every room on the lab server (:3300, see CONTINUE_PROMPT)
 * and sums what the browser received for files under /assets/ (Chrome DevTools
 * Protocol, encoded length: after any HTTP compression the server applied).
 *
 *   node art/scripts/payload.mjs [<space> …]
 *
 * High: a desktop GPU reported to the tier detection. Low: a phone profile (touch,
 * which the detection treats as low). The exterior counts everything under /assets/ on
 * the home page; a room counts its own model and lightmap, fetched when it is entered.
 * Next's own server compresses with gzip; a CDN in production may do better (brotli).
 */
const spaces = process.argv.slice(2);
const SPACES = spaces.length
  ? spaces
  : ["602", "404", "811", "203", "905", "stairwell", "rooftop", "307"];
const BASE = "http://localhost:3300";
// CP59 (D87, D89): a room rebuilt with CC0 texture sets may reach 4 MB on the high tier
// and 1.6 MB on the low one (half-size textures, no normal maps); was 1.5 / 0.8 MB.
const BUDGET = {
  high: { exterior: 5_000_000, room: 4_000_000 },
  low: { exterior: 2_500_000, room: 1_600_000 },
};
const OPEN_307 =
  '{"v":1,"found":[{"id":"905-dial","at":1},{"id":"905-voice","at":2},{"id":"404-calendar","at":3},{"id":"404-drawer","at":4},{"id":"404-keytag","at":5}]}';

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
const steadyClock = () => {
  let now = 0;
  let last = -1;
  const raf = window.requestAnimationFrame.bind(window);
  performance.now = () => now;
  window.requestAnimationFrame = (cb) =>
    raf((real) => {
      if (real !== last) {
        last = real;
        now += 1000 / 60;
      }
      cb(now);
    });
};

async function measure(context, url, ready) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  const urls = new Map();
  const files = new Map();
  cdp.on("Network.responseReceived", (e) => urls.set(e.requestId, e.response.url));
  cdp.on("Network.loadingFinished", (e) => {
    const u = urls.get(e.requestId);
    if (u && new URL(u).pathname.startsWith("/assets/")) {
      files.set(new URL(u).pathname, e.encodedDataLength);
    }
  });
  await page.goto(`${BASE}${url}`);
  await ready(page);
  await page.waitForTimeout(8000); // let late fetches (lightmaps, transcoder) finish
  const tier = await page.locator("[data-tier]").first().getAttribute("data-tier");
  await page.close();
  return { tier, files };
}

const sum = (files, pick = () => true) =>
  [...files].filter(([p]) => pick(p)).reduce((n, [, b]) => n + b, 0);
const mb = (b) => `${(b / 1e6).toFixed(2)} MB`;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const rows = [];
let over = 0;
for (const tier of ["high", "low"]) {
  const options =
    tier === "high" ? { viewport: { width: 1280, height: 720 } } : { ...devices["Pixel 7"] };
  const context = await browser.newContext(options);
  if (tier === "high") {
    await context.addInitScript(spoofGpu);
    await context.addInitScript(steadyClock);
  }
  await context.addInitScript((p) => window.localStorage.setItem("w0317.found", p), OPEN_307);

  const home = await measure(context, "/", (page) =>
    page.locator("[data-tier]").first().waitFor({ state: "attached", timeout: 180_000 }),
  );
  const ext = sum(home.files);
  const okExt = ext <= BUDGET[tier].exterior;
  over += okExt ? 0 : 1;
  rows.push([tier, "exterior", home.tier, mb(ext), mb(BUDGET[tier].exterior), okExt]);
  for (const [p, b] of [...home.files].sort((a, b) => b[1] - a[1]).slice(0, 6)) {
    console.log(`  ${tier} exterior  ${(b / 1e3).toFixed(0).padStart(6)} KB  ${p}`);
  }
  for (const space of SPACES) {
    const visit = await measure(context, `/room/${space}`, (page) =>
      page.getByRole("navigation", { name: "Where to stand" }).waitFor({ timeout: 180_000 }),
    );
    const room = sum(visit.files, (p) => p.includes(`room-${space}`));
    const ok = room > 0 && room <= BUDGET[tier].room;
    over += ok ? 0 : 1;
    rows.push([tier, space, visit.tier, mb(room), mb(BUDGET[tier].room), ok]);
  }
  await context.close();
}
await browser.close();
console.log("\n| Tier | Space | Tier seen | Wire | Budget | Within |");
console.log("|---|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.slice(0, 5).join(" | ")} | ${r[5] ? "✅" : "❌"} |`);
process.exit(over ? 1 : 0);
