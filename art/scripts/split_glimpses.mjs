import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { encodeLightmaps } from "./kit/encode.mjs";

/**
 * CP61: the 12 glimpse sets are baked together (art/scripts/kit/roomglimpses.py, one
 * lightmap atlas) but shipped one set per GLB, since only one shows at a time: each set
 * is cut out of the raw GLB (optimize.mjs KEEP=GLIMPSE_<id>), high and low. The shared
 * lightmap goes to manifest.glimpses.
 *
 *   node art/scripts/split_glimpses.mjs      (after build_room.py --room glimpses)
 */
const RAW = "art/build/room-glimpses.raw.glb";
const MANIFEST = "src/scene/assets.manifest.json";
const OUT_DIR = "public/assets/models";
const raw = readFileSync(RAW);
const json = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)).toString("utf8"));
const ids = json.nodes
  .map((n) => n.name ?? "")
  .filter((n) => n.startsWith("GLIMPSE_"))
  .map((n) => n.slice("GLIMPSE_".length));
for (const id of ids)
  for (const name of [`glimpse-${id}`, `glimpse-${id}-low`])
    execFileSync("node", ["art/scripts/optimize.mjs", RAW, name], {
      stdio: ["ignore", "ignore", "inherit"],
      env: { ...process.env, KEEP: `GLIMPSE_${id}` },
    });
const report = [];
const dir = "art/build/lightmaps-room-glimpses";
const lightmap = encodeLightmaps(dir, report, { uastc: true })["room-glimpses"];
const lightmapLow = encodeLightmaps(dir, report, { suffix: "-low", scaleDown: 2 })["room-glimpses"];
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
manifest.glimpses = { ...manifest.glimpses, lightmap, lightmapLow };
// The sets used to ship as one room (rooms.glimpses): that file is gone.
delete manifest.rooms.glimpses;
for (const f of readdirSync(OUT_DIR)) if (f.startsWith("room-glimpses")) rmSync(join(OUT_DIR, f));
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(report.join("\n"));
for (const [id, s] of Object.entries(manifest.glimpses.sets)) {
  const kb = (u) => Math.round(readFileSync(join("public/assets", u)).length / 1024);
  console.log(`glimpse ${id}: ${kb(s.model)} KB, low ${kb(s.modelLow)} KB`);
}
