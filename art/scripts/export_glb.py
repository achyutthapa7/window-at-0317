"""Export art/blender/building.blend to a raw GLB (CP03).

    blender -b art/blender/building.blend -P art/scripts/export_glb.py

Writes public/assets/models/building.glb. CP04 adds the optimize step
(art/scripts/optimize.mjs: KTX2 + Meshopt, hashed names).
"""

import os

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "models", "building.glb")

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_yup=True,  # glTF Y-up: facade A faces +Z (spec §2)
    export_apply=True,
    export_extras=True,  # slot custom properties → node extras
    export_cameras=False,
    export_lights=False,
    export_materials="EXPORT",
)
print(f"export_glb: wrote {OUT} ({os.path.getsize(OUT) / 1024:.0f} KB)")
