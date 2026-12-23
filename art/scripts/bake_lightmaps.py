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

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit.bake import bake_group, encode, flatten_normals, gpu_cycles  # noqa: E402
from kit.lightmap import GROUPS  # noqa: E402
from kit.night import LAMP_H, LAMPS, kelvin_rgb  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "build", "lightmaps")
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 256
SIZE_SCALE = float(argv[argv.index("--scale") + 1]) if "--scale" in argv else 1.0


def setup_scene():
    scene = bpy.context.scene
    gpu_cycles(SAMPLES)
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


def main():
    os.makedirs(OUT, exist_ok=True)
    setup_scene()
    flatten_normals()
    meta = {}
    for name, spec in GROUPS.items():
        size = int(spec["size"] * SIZE_SCALE)
        img, size = bake_group(name, spec, size, SAMPLES)
        meta[name] = {"size": size, "scale": encode(name, img, size, OUT), "samples": SAMPLES}
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    print(f"bake: wrote {OUT} {json.dumps(meta)}")


main()
