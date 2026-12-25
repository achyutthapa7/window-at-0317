/**
 * Optimize a raw Blender export into the runtime GLB (CP04, D6, D54).
 *
 *   node art/scripts/optimize.mjs [in=art/build/building.raw.glb] [name=building]
 *
 * dedupe → prune → weld → KTX2 textures (ETC1S colour/roughness, UASTC+zstd normals,
 * mipmaps) via KTX-Software's `ktx` CLI → Meshopt geometry compression → content-hash
 * file name in public/assets/models/, recorded in src/scene/assets.manifest.json.
 * `ktx` is found on PATH or at $KTX_BIN (see docs/art/PIPELINE.md).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRTextureBasisu } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { encodeInteriors, encodeLightmaps } from "./kit/encode.mjs";

const [input = "art/build/building.raw.glb", name = "building"] = process.argv.slice(2);
/** Low tier (CP10): no normal maps (little gain on phones at street distance), and
 * colour/roughness textures at half resolution. */
const LOW = name.endsWith("-low");
// CP56: room albedo atlases a little smaller (their lightmaps moved to UASTC, D86).
// CP61: one glimpse set per file (art/scripts/split_glimpses.mjs), encoded like a room.
const GLIMPSE = name.startsWith("glimpse-");
const ROOM = name.startsWith("room-") || GLIMPSE;
const OUT_DIR = "public/assets/models";
const MANIFEST = "src/scene/assets.manifest.json";
const KTX = process.env.KTX_BIN ?? "ktx";

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(input);
const before = readFileSync(input).length;

// COLOR_0 carries tint × grime (D54); prune() would drop it as "unused" by default.
// Blender also writes a stray COLOR_1 (its default attribute), which is removed.
for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) prim.getAttribute("COLOR_1")?.dispose();
}
// CP61: KEEP=GLIMPSE_<id> keeps that set only; prune() then drops the others' data.
if (process.env.KEEP) {
  const drop = [];
  for (const n of doc.getRoot().listNodes())
    if (n.getName().startsWith("GLIMPSE_") && n.getName() !== process.env.KEEP)
      n.traverse((d) => drop.push(d));
  for (const n of drop) n.dispose();
}
// Slot locators are empty leaf nodes: prune() would delete them by default.
await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true }), weld());

/** Which slot a texture fills decides its codec. */
function roleOf(texture) {
  const root = doc.getRoot();
  for (const m of root.listMaterials()) {
    if (m.getNormalTexture() === texture) return "normal";
    if (m.getBaseColorTexture() === texture || m.getEmissiveTexture() === texture) return "color";
  }
  return "linear";
}

const tmp = mkdtempSync(join(tmpdir(), "w0317-ktx-"));
const report = [];
try {
  doc.createExtension(KHRTextureBasisu).setRequired(true);
  if (LOW) {
    for (const m of doc.getRoot().listMaterials()) m.setNormalTexture(null);
    await doc.transform(prune({ keepAttributes: true, keepLeaves: true }));
  }
  for (const [i, texture] of doc.getRoot().listTextures().entries()) {
    const role = roleOf(texture);
    const [w, h] = texture.getSize() ?? [0, 0];
    const resize = LOW && w > 0 ? ["--width", `${w / 2}`, "--height", `${h / 2}`] : [];
    const src = join(tmp, `${i}.png`);
    const dst = join(tmp, `${i}.ktx2`);
    // sips (macOS) re-encodes any source format to PNG for `ktx create`.
    const ext = texture.getMimeType() === "image/png" ? "png" : "jpg";
    writeFileSync(join(tmp, `${i}.${ext}`), texture.getImage());
    if (ext !== "png")
      execFileSync("sips", ["-s", "format", "png", join(tmp, `${i}.${ext}`), "--out", src], {
        stdio: "ignore",
      });
    const args =
      role === "normal"
        ? [
            "--format",
            "R8G8B8_UNORM",
            "--encode",
            "uastc",
            "--uastc-quality",
            "2",
            "--zstd",
            "18",
            "--normal-mode",
          ]
        : role === "color"
          ? [
              "--format",
              "R8G8B8_SRGB",
              "--assign-tf",
              "srgb",
              "--encode",
              "basis-lz",
              "--clevel",
              ROOM ? "4" : "2",
              "--qlevel",
              ROOM ? "128" : "160",
            ]
          : [
              "--format",
              "R8G8B8_UNORM",
              "--assign-tf",
              "linear",
              "--encode",
              "basis-lz",
              "--clevel",
              "2",
              "--qlevel",
              "160",
            ];
    execFileSync(KTX, ["create", ...args, ...resize, "--generate-mipmap", src, dst], {
      stdio: "inherit",
    });
    const before_ = texture.getImage().length;
    texture.setImage(readFileSync(dst)).setMimeType("image/ktx2");
    report.push(
      `  texture ${i} (${role}): ${(before_ / 1024).toFixed(0)} KB → ${(texture.getImage().length / 1024).toFixed(0)} KB`,
    );
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

await doc.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
const bytes = await io.writeBinary(doc);
const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
const file = `${name}.${hash}.glb`;

for (const old of readdirSync(OUT_DIR))
  if (old.startsWith(`${name}.`) && old.endsWith(".glb")) rmSync(join(OUT_DIR, old));
// The low variant keeps the building's file family but its own hash.
writeFileSync(join(OUT_DIR, file), bytes);
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
manifest[name] = `models/${file}`;
if (name === "building") {
  // Lightmaps and the interior atlas belong to the building (CP05, CP06).
  manifest.lightmaps = encodeLightmaps("art/build/lightmaps", report);
  manifest.interiors = encodeInteriors(report);
} else if (name === "building-low") {
  // Low tier (CP10, guide §6): half-resolution lightmaps; interiors are shared.
  manifest.buildingLow = manifest[name];
  delete manifest[name];
  manifest.lightmapsLow = encodeLightmaps("art/build/lightmaps", report, {
    suffix: "-low",
    scaleDown: 2,
  });
} else if (name === "hero") {
  manifest.heroLightmap = encodeLightmaps("art/build/lightmaps-hero", report).hero; // CP08
} else if (GLIMPSE) {
  // CP61: a glimpse set's model joins manifest.glimpses (its lightmap is shared).
  const id = name.slice("glimpse-".length).replace(/-low$/, "");
  const sets = manifest.glimpses?.sets ?? {};
  sets[id] = { ...sets[id], [LOW ? "modelLow" : "model"]: manifest[name] };
  manifest.glimpses = { ...manifest.glimpses, sets };
  delete manifest[name];
} else if (ROOM && LOW) {
  // CP59 (D89): a room with its own PBR texture sets has a low-tier model too: half-size
  // textures, no normal maps (the LOW rules above). It joins its room's entry.
  const id = name.slice("room-".length, -"-low".length);
  manifest.rooms[id] = { ...manifest.rooms[id], modelLow: manifest[name] };
  delete manifest[name];
} else if (name.startsWith("room-")) {
  // CP39: explorable rooms, one entry per room id (model + its baked lightmap).
  const id = name.slice("room-".length);
  // CP56: the high tier's room lightmap in UASTC: ETC1S turned its soft gradients into
  // pink and green blocks on the walls (D86).
  const lightmap = encodeLightmaps(`art/build/lightmaps-${name}`, report, { uastc: true })[name];
  // CP47 (07 §9): the low tier's room lightmap, the same bake at half resolution.
  const lightmapLow = encodeLightmaps(`art/build/lightmaps-${name}`, report, {
    suffix: "-low",
    scaleDown: 2,
  })[name];
  // The entry is rewritten: a room with PBR sets adds its low model next (art:room).
  manifest.rooms = { ...manifest.rooms, [id]: { model: manifest[name], lightmap, lightmapLow } };
  delete manifest[name];
}
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(report.join("\n"));
console.log(
  `optimize: ${input} ${(before / 1024).toFixed(0)} KB → ${OUT_DIR}/${file} ${(bytes.length / 1024).toFixed(0)} KB`,
);
