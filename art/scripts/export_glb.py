"""Export art/blender/building.blend to a raw GLB (CP03).

    blender -b art/blender/building.blend -P art/scripts/export_glb.py

Writes art/build/building.raw.glb (git-ignored). art/scripts/optimize.mjs
then writes the hashed, compressed runtime file.
"""

import os

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# Raw, unoptimized export. art/scripts/optimize.mjs turns it into the runtime file.
OUT = os.path.join(ROOT, "art", "build", "building.raw.glb")

# Bake-only stand-ins (glass placeholder, lit panes) are not runtime geometry: the
# instanced windows (CP06) replace them. The .blend on disk is not modified.
for obj in [o for o in bpy.data.objects if o.get("bake_only")]:
    bpy.data.objects.remove(obj, do_unlink=True)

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
    export_vertex_color="ACTIVE",  # COLOR_0: tint x grime
    export_image_format="AUTO",
)
print(f"export_glb: wrote {OUT} ({os.path.getsize(OUT) / 1024:.0f} KB)")
