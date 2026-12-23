/**
 * Posters from the exact establishing shot (CP11, D61):
 *
 *   ENABLE_LAB=1 npm run build && ENABLE_LAB=1 npx next start --port 3300 &
 *   npm run art:posters            (POSTER_URL overrides http://localhost:3300)
 *
 * Captures `/lab/scene?poster=1` with the real renderer on the GPU, so the poster is
 * pixel-aligned with the canvas it fades into. It records each story slot's rectangle
 * in poster space (for the static tier's hotspot), and encodes AVIF + WebP at several
 * widths with content-hashed names in public/assets/posters/.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.POSTER_URL ?? "http://localhost:3300";
const OUT = "public/assets/posters";
const MANIFEST = "src/experience/posters.manifest.json";
const FRAMES = {
  desktop: { viewport: { width: 1280, height: 720 }, widths: [1280, 1920, 2560] },
  portrait: { viewport: { width: 414, height: 896 }, widths: [414, 828] },
};

mkdirSync(OUT, { recursive: true });
for (const old of readdirSync(OUT)) rmSync(join(OUT, old));
const browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const manifest = {};
for (const [name, frame] of Object.entries(FRAMES)) {
  const page = await browser.newPage({ viewport: frame.viewport, deviceScaleFactor: 2 });
  await page.goto(`${BASE}/lab/scene?poster=1`);
  await page.waitForFunction(() => window.__posterReady === true, null, { timeout: 120_000 });
  const png = await page.screenshot({ type: "png" });
  const slots = await page.evaluate(() => window.__posterSlots?.() ?? {});
  await page.close();
  const sources = { avif: [], webp: [] };
  for (const w of frame.widths) {
    const resized = sharp(png).resize({ width: w });
    const avif = await resized.clone().avif({ quality: 52, effort: 6 }).toBuffer();
    const webp = await resized.clone().webp({ quality: 80 }).toBuffer();
    for (const [fmt, buf] of [
      ["avif", avif],
      ["webp", webp],
    ]) {
      const hash = createHash("sha256").update(buf).digest("hex").slice(0, 10);
      const file = `poster-${name}-${w}.${hash}.${fmt}`;
      writeFileSync(join(OUT, file), buf);
      sources[fmt].push({ width: w, url: `posters/${file}` });
      console.log(`  ${file}: ${(buf.length / 1024).toFixed(0)} KB`);
    }
  }
  const { width, height } = frame.viewport;
  manifest[name] = { width: width * 2, height: height * 2, sources, slots };
  console.log(`posters: ${name} (${Object.keys(slots).length} slot rectangles)`);
}
await browser.close();
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
