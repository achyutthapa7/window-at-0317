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

const [input = "art/build/building.raw.glb", name = "building"] = process.argv.slice(2);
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
  for (const [i, texture] of doc.getRoot().listTextures().entries()) {
    const role = roleOf(texture);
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
              "2",
              "--qlevel",
              "160",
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
    execFileSync(KTX, ["create", ...args, "--generate-mipmap", src, dst], { stdio: "inherit" });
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
writeFileSync(join(OUT_DIR, file), bytes);
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
manifest[name] = `models/${file}`;
if (name === "building") {
  // Lightmaps and the interior atlas belong to the building (CP05, CP06).
  manifest.lightmaps = encodeLightmaps("art/build/lightmaps");
  manifest.interiors = encodeInteriors();
} else if (name === "hero") {
  manifest.heroLightmap = encodeLightmaps("art/build/lightmaps-hero").hero; // CP08
}
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);

/**
 * Baked lightmaps (bake_lightmaps.py) → KTX2 ETC1S sRGB with mipmaps, hashed names.
 * `intensity` restores the bake's normalisation scale at runtime.
 */
function encodeLightmaps(dir) {
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const out = {};
  for (const [group, { scale }] of Object.entries(meta)) {
    const dst = join(tmpdir(), `w0317-lm-${group}.ktx2`);
    const args = [
      "create",
      "--format",
      "R8G8B8_SRGB",
      "--encode",
      "basis-lz",
      "--clevel",
      "2",
      "--qlevel",
      "255",
    ];
    execFileSync(KTX, [...args, "--generate-mipmap", join(dir, `${group}.png`), dst], {
      stdio: "inherit",
    });
    const data = readFileSync(dst);
    rmSync(dst);
    const lmFile = `lightmap-${group}.${createHash("sha256").update(data).digest("hex").slice(0, 10)}.ktx2`;
    for (const old of readdirSync(OUT_DIR))
      if (old.startsWith(`lightmap-${group}.`)) rmSync(join(OUT_DIR, old));
    writeFileSync(join(OUT_DIR, lmFile), data);
    out[group] = { url: `models/${lmFile}`, intensity: scale };
    report.push(
      `  lightmap ${group}: ${(data.length / 1024).toFixed(0)} KB (scale ${scale.toFixed(3)})`,
    );
  }
  return out;
}

/** Interior atlas (render_interiors.py) → KTX2 ETC1S sRGB + its projection constants. */
function encodeInteriors() {
  const meta = JSON.parse(readFileSync("art/build/interiors.json", "utf8"));
  const dst = join(tmpdir(), "w0317-interiors.ktx2");
  const args = [
    "create",
    "--format",
    "R8G8B8_SRGB",
    "--encode",
    "basis-lz",
    "--clevel",
    "2",
    "--qlevel",
    "200",
  ];
  execFileSync(KTX, [...args, "--generate-mipmap", "art/build/interiors.png", dst], {
    stdio: "inherit",
  });
  const data = readFileSync(dst);
  rmSync(dst);
  const dir = "public/assets/textures";
  const file = `interiors.${createHash("sha256").update(data).digest("hex").slice(0, 10)}.ktx2`;
  for (const old of readdirSync(dir)) if (old.startsWith("interiors.")) rmSync(join(dir, old));
  writeFileSync(join(dir, file), data);
  report.push(`  interiors atlas: ${(data.length / 1024).toFixed(0)} KB`);
  return { url: `textures/${file}`, ...meta };
}

console.log(report.join("\n"));
console.log(
  `optimize: ${input} ${(before / 1024).toFixed(0)} KB → ${OUT_DIR}/${file} ${(bytes.length / 1024).toFixed(0)} KB`,
);
