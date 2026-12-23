"""Bake night lightmaps in Cycles (CP05, spec §7, guide §3-4).

    blender -b art/blender/building.blend -P art/scripts/bake_lightmaps.py [-- --samples N --scale S]

Bakes diffuse DIRECT + INDIRECT lighting without albedo (three.js multiplies it back)
for each group in kit/lightmap.py: sky fill, warm spill from the lived-in panes,
stair landings, two street lamps, AO. Writes art/build/lightmaps/<group>.png
(sRGB-encoded, normalised by a recorded scale) and meta.json; optimize.mjs encodes
them as KTX2. The .blend is not modified.
"""

import json
import os
import sys
import time

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit.lightmap import GROUPS, UV2  # noqa: E402
from kit.night import LAMP_H, LAMPS, kelvin_rgb  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "build", "lightmaps")
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 256
SIZE_SCALE = float(argv[argv.index("--scale") + 1]) if "--scale" in argv else 1.0


def setup_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "METAL"  # GPU only: CPU+GPU mixing was slower
        scene.cycles.device = "GPU"
    except TypeError:
        scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 6
    scene.cycles.seed = 317  # deterministic noise pattern
    # Night sky fill (spec §7): cool, very dim; no sun or moon key.
    world = bpy.data.worlds.new("Night")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.010, 0.016, 0.034, 1)
    bg.inputs["Strength"].default_value = 3.0
    scene.world = world
    # Street lamps: warm white 3000 K, shadow-free pools on the pavement.
    for i, (x, y) in enumerate(LAMPS):
        light = bpy.data.lights.new(f"Lamp{i}", type="SPOT")
        light.energy = 2500
        light.color = kelvin_rgb(3000)
        light.spot_size = 2.2
        light.spot_blend = 0.8
        light.shadow_soft_size = 0.25
        obj = bpy.data.objects.new(f"Lamp{i}", light)
        obj.location = (x, y + 0.8, LAMP_H - 0.25)
        scene.collection.objects.link(obj)


def flatten_normals():
    """Normal-map detail must not be baked: three.js does not apply normal maps to
    lightmap irradiance, so baked detail would only add blur and aliasing."""
    for mat in bpy.data.materials:
        if mat.use_nodes:
            for node in mat.node_tree.nodes:
                if node.type == "NORMAL_MAP":
                    node.inputs["Strength"].default_value = 0.0


def bake_group(name, spec):
    size = int(spec["size"] * SIZE_SCALE)
    img = bpy.data.images.new(f"LM_{name}", size, size, float_buffer=True, alpha=False)
    objs = [bpy.data.objects[n] for n in spec["objects"] if n in bpy.data.objects]
    for o in bpy.data.objects:
        o.select_set(False)
    nodes_added = []
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers[UV2]
        o.select_set(True)
        for slot in o.material_slots:
            nt = slot.material.node_tree
            node = nt.nodes.new("ShaderNodeTexImage")
            node.image = img
            nt.nodes.active = node
            nodes_added.append((nt, node))
    bpy.context.view_layer.objects.active = objs[0]
    t0 = time.time()
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=6, margin_type="EXTEND", use_clear=True)
    for nt, node in nodes_added:
        nt.nodes.remove(node)
    print(f"bake: {name} {size}px {SAMPLES} spp in {time.time() - t0:.0f}s")
    return img, size


def encode(name, img, size):
    """Normalise by the 99.7th-percentile luminance, sRGB-encode, save 8-bit PNG."""
    px = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    rgb = px.reshape(-1, 4)[:, :3]
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    scale = float(np.percentile(lum[lum > 1e-6], 99.7)) if np.any(lum > 1e-6) else 1.0
    v = np.clip(rgb / scale, 0, 1)
    v = np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(v, 1 / 2.4) - 0.055)
    out = bpy.data.images.new(f"LM_{name}_8bit", size, size, alpha=False)
    out.colorspace_settings.name = "Non-Color"  # values are already sRGB-encoded
    packed = np.ones((size * size, 4), dtype=np.float32)
    packed[:, :3] = v
    out.pixels.foreach_set(packed.ravel())
    out.filepath_raw = os.path.join(OUT, f"{name}.png")
    out.file_format = "PNG"
    out.save()
    return scale


def main():
    os.makedirs(OUT, exist_ok=True)
    setup_scene()
    flatten_normals()
    meta = {}
    for name, spec in GROUPS.items():
        img, size = bake_group(name, spec)
        meta[name] = {"size": size, "scale": encode(name, img, size), "samples": SAMPLES}
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    print(f"bake: wrote {OUT} {json.dumps(meta)}")


main()
