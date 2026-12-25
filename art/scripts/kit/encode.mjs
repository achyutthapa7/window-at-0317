/** KTX2 encoders for the baked lightmaps and the interior atlas (used by optimize.mjs). */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const KTX = process.env.KTX_BIN ?? "ktx";
const OUT_DIR = "public/assets/models";

/**
 * Baked lightmaps (bake_lightmaps.py) → KTX2 ETC1S sRGB with mipmaps, hashed names.
 * `intensity` restores the bake's normalisation scale at runtime.
 */
export function encodeLightmaps(dir, report, { suffix = "", scaleDown = 1, uastc = false } = {}) {
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const out = {};
  for (const [group, { scale, size }] of Object.entries(meta)) {
    // Low tier (CP10): the same bake, resampled down (guide §6: 1K facade lightmap).
    const resize =
      scaleDown > 1 ? ["--width", `${size / scaleDown}`, "--height", `${size / scaleDown}`] : [];
    const dst = join(tmpdir(), `w0317-lm-${group}.ktx2`);
    const codec = uastc
      ? ["uastc", "--uastc-quality", "1", "--uastc-rdo", "--uastc-rdo-l", "4.0", "--zstd", "22"]
      : ["basis-lz", "--clevel", "2", "--qlevel", "255"];
    const args = ["create", "--format", "R8G8B8_SRGB", "--encode", ...codec];
    execFileSync(KTX, [...args, ...resize, "--generate-mipmap", join(dir, `${group}.png`), dst], {
      stdio: "inherit",
    });
    const data = readFileSync(dst);
    rmSync(dst);
    const lmFile = `lightmap-${group}${suffix}.${createHash("sha256").update(data).digest("hex").slice(0, 10)}.ktx2`;
    for (const old of readdirSync(OUT_DIR))
      if (old.startsWith(`lightmap-${group}${suffix}.`)) rmSync(join(OUT_DIR, old));
    writeFileSync(join(OUT_DIR, lmFile), data);
    out[group] = { url: `models/${lmFile}`, intensity: scale };
    report.push(
      `  lightmap ${group}: ${(data.length / 1024).toFixed(0)} KB (scale ${scale.toFixed(3)})`,
    );
  }
  return out;
}

/** Interior atlas (render_interiors.py) → KTX2 ETC1S sRGB + its projection constants. */
export function encodeInteriors(report) {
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
