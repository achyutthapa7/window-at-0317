# Art pipeline (CP03–CP04)

One command regenerates the runtime building from the spec:

```sh
KTX_BIN=~/.local/ktx-4.4.2/bin/ktx npm run art:build   # build → bake (~3 min on M1) → export → check → optimize
```

| Step | Script | Output |
|---|---|---|
| 1. Build | `art/scripts/build_building.py` (bpy) | `art/blender/building.blend` (Git LFS) |
| 2. Export | `art/scripts/export_glb.py` | `art/build/building.raw.glb` (git-ignored) |
| 3. Check | `art/scripts/check_nodes.ts` | fails on any node-name / extras / eligibility mismatch |
| 4. Optimize | `art/scripts/optimize.mjs` | `public/assets/models/building.<hash>.glb` + `src/scene/assets.manifest.json` |

The output is deterministic: the same inputs give the same hash.

## Tools

- **Blender 5.3.x**: `/opt/homebrew/bin/blender` (Homebrew cask).
- **KTX-Software 4.4.2** (`ktx create`): there is no Homebrew formula. Download the signed and notarized `KTX-Software-4.4.2-Darwin-arm64.pkg` from the Khronos GitHub releases, then unpack it without a system install:
  `pkgutil --expand-full KTX-Software-4.4.2-Darwin-arm64.pkg x` and copy `x/*-tools.pkg/Payload/usr/local/*` and `x/*-library.pkg/Payload/usr/local/*` to `~/.local/ktx-4.4.2/`. Point `KTX_BIN` at `bin/ktx`, or put it on `PATH`.
- **Node deps** (dev): `@gltf-transform/{core,extensions,functions}`, `meshoptimizer`.

## Encoding

| Texture role | Codec | Settings |
|---|---|---|
| Base colour | ETC1S (BasisLZ) | sRGB, `--clevel 2 --qlevel 160`, mipmaps |
| Roughness / metal-rough | ETC1S | linear, same levels |
| Normal maps | UASTC + Zstd 18 | `--uastc-quality 2 --normal-mode`, mipmaps |

- Geometry is compressed with Meshopt (`EXT_meshopt_compression`, medium).
- `COLOR_0` carries the tint and grime. It is kept on purpose (`prune({ keepAttributes: true })`).
- At runtime the page uses `three-stdlib`'s `KTX2Loader`, with its transcoder at `${NEXT_PUBLIC_ASSET_BASE_URL}/basis/`, and Meshopt (`src/scene/loaders.ts`).

## Materials (CP04)

- Tiling CC0 sets (see `art/textures/LICENSES.md`):
  - Bricks051 (1.25 m tile);
  - Concrete034 (2.2 × 1.1 m on the frame, 1.1 × 0.55 m board marks on the ground floor).
- UVs are world-space planar, in metres divided by the tile size.
- Spec albedo is matched by a **grey** luminance multiplier in `COLOR_0`, which keeps the map's hue. Grime is in the same channel:
  - darker toward the ground;
  - rain streaks under each sill;
  - ±6% panel variation;
  - occasional lighter concrete patches;
  - dirty parapet tops.
- The steel, dark and roofing materials are flat-coloured. Window frames (steel, uPVC and wood variants) and real glass arrive with CP06.
