import { readFileSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

/**
 * Texture memory estimate (CP48, 07 §10 "≤ 64 MB textures on low"): reads every
 * texture the scene loads per tier (KTX2 headers, standalone and inside the GLBs) and
 * estimates GPU memory from the sizes. KTX2 transcodes on the device to a compressed
 * format (BC7/ASTC: 1 byte per pixel; ETC1S to BC1/ETC2: 0.5) and only falls back to
 * RGBA8 (4 bytes) where the GPU supports none; mips add a third. PNG/JPEG: 4 bytes.
 *
 *   node art/scripts/texmem.mjs
 */
const dir = "public/assets";
const manifest = JSON.parse(readFileSync("src/scene/assets.manifest.json", "utf8"));
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });

/** KTX2 header: pixelWidth @20, pixelHeight @24, levelCount @40, supercompression @44. */
function ktx2(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const w = v.getUint32(20, true);
  const h = v.getUint32(24, true);
  const levels = v.getUint32(40, true);
  const etc1s = v.getUint32(44, true) === 1; // BasisLZ
  return { w, h, mips: levels > 1, bpp: etc1s ? 0.5 : 1 };
}
const est = ({ w, h, mips, bpp }) => {
  const k = mips ? 4 / 3 : 1;
  return { gpu: w * h * bpp * k, worst: w * h * 4 * k };
};
async function glb(file) {
  const doc = await io.read(`${dir}/${file}`);
  return doc
    .getRoot()
    .listTextures()
    .map((t) => {
      const img = t.getImage();
      if (t.getMimeType() === "image/ktx2") return est(ktx2(img));
      const size = t.getSize() ?? [0, 0];
      return est({ w: size[0], h: size[1], mips: true, bpp: 4 });
    });
}
const file = (f) => [est(ktx2(readFileSync(`${dir}/${f}`)))];
const add = (list) =>
  list.reduce((a, b) => ({ gpu: a.gpu + b.gpu, worst: a.worst + b.worst }), {
    gpu: 0,
    worst: 0,
  });
const MB = (b) => `${(b / 2 ** 20).toFixed(1)} MB`;

const shared = [
  ...file(manifest.interiors.url),
  ...(await glb(manifest.city)),
  ...(await glb(manifest.hero)),
  ...file(manifest.heroLightmap.url),
];
const tiers = {
  high: [
    ...(await glb(manifest.building)),
    ...Object.values(manifest.lightmaps).flatMap((l) => file(l.url)),
  ],
  low: [
    ...(await glb(manifest.buildingLow)),
    ...Object.values(manifest.lightmapsLow).flatMap((l) => file(l.url)),
  ],
};
console.log("| Scene | Tier | GPU (compressed) | Worst case (RGBA8) |");
console.log("|---|---|---|---|");
for (const [tier, list] of Object.entries(tiers)) {
  const t = add([...shared, ...list]);
  console.log(`| exterior | ${tier} | ${MB(t.gpu)} | ${MB(t.worst)} |`);
}
let biggest = { gpu: 0, worst: 0, id: "" };
for (const [id, r] of Object.entries(manifest.rooms)) {
  for (const tier of ["high", "low"]) {
    const lm = tier === "low" && r.lightmapLow ? r.lightmapLow : r.lightmap;
    // CP65: a room with PBR sets (CP59) has its own low model; count that on low.
    const model = tier === "low" && r.modelLow ? r.modelLow : r.model;
    const t = add([...(await glb(model)), ...file(lm.url)]);
    console.log(`| room ${id} | ${tier} | ${MB(t.gpu)} | ${MB(t.worst)} |`);
    if (tier === "low" && t.worst > biggest.worst) biggest = { ...t, id };
  }
}
// CP65 (D90): the exterior shows at most one glimpse set (with the shared lightmap).
let glimpse = { gpu: 0, worst: 0, id: "" };
const g = manifest.glimpses;
for (const [id, set] of Object.entries(g?.sets ?? {})) {
  const t = add([...(await glb(set.modelLow)), ...file(g.lightmapLow.url)]);
  console.log(`| glimpse ${id} | low | ${MB(t.gpu)} | ${MB(t.worst)} |`);
  if (t.worst > glimpse.worst) glimpse = { ...t, id };
}
const low = add([...shared, ...tiers.low]);
const top = glimpse.worst > biggest.worst ? glimpse : biggest;
console.log(
  `\nLow, exterior + the largest room (${biggest.id}) together: ${MB(low.gpu + biggest.gpu)} compressed, ${MB(low.worst + biggest.worst)} worst case (budget 64 MB).`,
);
console.log(
  `Low, exterior + the largest of rooms and glimpse sets (${top.id}): ${MB(low.gpu + top.gpu)} compressed, ${MB(low.worst + top.worst)} worst case.`,
);
