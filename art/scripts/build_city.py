"""Distant city + neighbour silhouette (CP07, BUILDING_SPEC §9).

    blender -b -P art/scripts/build_city.py

Three layers of simple blocks at about 300, 600 and 1,200 m from the establishing
camera, spread across its view, plus the lower 5-storey neighbour adjoining facade B's
far end. Black bodies with a sparse emissive window texture (procedural, own work);
the runtime fog supplies haze. Writes art/blender/city.blend and art/build/city.raw.glb.
"""

import math
import os
import random
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import spec as S  # noqa: E402
from kit.geometry import COLORS, Kit  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CAM = (44.0, -58.0)  # establishing camera (Blender x, y); spec §10
LOOK = math.atan2(0 - CAM[1], 16 - CAM[0])  # toward the building
LAYERS = (  # radius, count, width range, height range, emission
    (300, 46, (14, 34), (12, 45), 0.55),
    (600, 60, (22, 50), (15, 70), 0.45),
    (1200, 70, (35, 80), (20, 120), 0.35),
)
TILE = (24.0, 48.0)  # window texture covers 8 bays x 16 floors of 3 m


def window_texture(path, size=256, seed=317):
    """Sparse lit windows on black: about 12% lit, warm and a few cool."""
    rng = np.random.default_rng(seed)
    img = np.zeros((size, size, 4), dtype=np.float32)
    img[..., :3] = (0.010, 0.012, 0.018)  # night fill: walls catch a little sky light
    img[..., 3] = 1
    cw, ch = size // 8, size // 16
    for r in range(16):
        for c in range(8):
            if rng.random() < 0.08:
                warm = rng.random() < 0.85
                col = (1.0, 0.72, 0.42) if warm else (0.75, 0.82, 1.0)
                k = 0.5 + 0.5 * rng.random()
                # A 1.5 x 1.5 m window in a 3 x 3 m cell (real proportions).
                y0, x0 = r * ch + ch // 4, c * cw + cw // 4
                img[y0 : y0 + ch // 2, x0 : x0 + cw // 2, :3] = [v * k for v in col]
    out = bpy.data.images.new("CityWindows", size, size, alpha=False)
    out.pixels.foreach_set(img.ravel())
    out.filepath_raw = path
    out.file_format = "PNG"
    out.save()
    return out


def city_material(name, image, strength):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1 / TILE[0], 1 / TILE[1], 1)  # → KHR_texture_transform
    uv = nt.nodes.new("ShaderNodeUVMap")
    nt.links.new(uv.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def block(kit, key, cx, cy, w, d, h):
    """Axis-aligned block (orientation is irrelevant at 300+ m)."""
    kit.box(key, cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2, -0.2, h)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    os.makedirs(os.path.join(ROOT, "art", "build"), exist_ok=True)
    image = window_texture(os.path.join(ROOT, "art", "build", "city-windows.png"))
    root = bpy.data.objects.new("CITY", None)
    bpy.context.scene.collection.objects.link(root)
    rng = random.Random(317)
    for i, (radius, count, wr, hr, strength) in enumerate(LAYERS):
        COLORS[f"MAT_City{i}"] = (0, 0, 0, 1)
        kit = Kit()
        key = f"CITY_L{i}|MAT_City{i}"
        for _ in range(count):
            a = LOOK + rng.uniform(-0.95, 0.95)
            r = radius * rng.uniform(0.9, 1.1)
            cx, cy = CAM[0] + r * math.cos(a), CAM[1] + r * math.sin(a)
            w = rng.uniform(*wr)
            h = rng.uniform(*hr) * (1.6 if rng.random() < 0.06 else 1.0)  # rare towers
            block(kit, key, cx, cy, w, rng.uniform(*wr), h)
        for obj in kit.emit(root):
            obj.data.materials[0] = city_material(f"MAT_City{i}", image, strength)
    # The neighbour: 5 storeys adjoining facade B's far end, silhouette only.
    COLORS["MAT_Neighbour"] = (0, 0, 0, 1)
    kit = Kit()
    kit.box("CITY_Neighbour|MAT_Neighbour", S.WIDTH, S.WIDTH + 16, S.DEPTH - 1.0, S.DEPTH + 22, -0.2, 16.5)
    for obj in kit.emit(root):
        obj.data.materials[0] = city_material("MAT_Neighbour", image, 0.45)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "art", "blender", "city.blend"), compress=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(ROOT, "art", "build", "city.raw.glb"),
        export_format="GLB", export_yup=True, export_apply=True, export_extras=True,
        export_cameras=False, export_lights=False, export_vertex_color="NONE",
    )
    print("build_city: wrote art/blender/city.blend and art/build/city.raw.glb")


main()
