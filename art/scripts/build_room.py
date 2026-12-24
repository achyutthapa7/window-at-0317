"""Build, bake and export one explorable room (CP39, 07 §4).

    blender -b -P art/scripts/build_room.py -- --room <602|404|811|203|905|307|stairwell|rooftop> [--samples N]

Writes art/blender/room-<id>.blend, art/build/room-<id>.raw.glb and its lightmap
(art/build/lightmaps-room-<id>/). The runtime places a room at its window's locator,
and a shared space (CP43: stairwell, rooftop) at its SPACE_* locator. A space kit sets
WINDOW = False (no hero window rig) and may set SKY, the night world's strength.
"""

import importlib
import json
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit.bake import bake_group, encode, flatten_normals, gpu_cycles  # noqa: E402
from kit.geometry import EMISSIVE, Kit  # noqa: E402
from kit.lightmap import unwrap_objects  # noqa: E402
from kit.roomshell import window  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
ROOM = argv[argv.index("--room") + 1]
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 256
LM_SIZE = 1024
GROUP = f"room-{ROOM}"  # also the lightmap file family (lightmap-room-<id>.*.ktx2)
OUT = os.path.join(ROOT, "art", "build", f"lightmaps-room-{ROOM}")
dressing = importlib.import_module(f"kit.room{ROOM}")


def add_light(name, kind, location, energy, color, size, rotation=(0, 0, 0)):
    light = bpy.data.lights.new(name, type=kind)
    light.energy, light.color = energy, color
    if kind == "AREA":
        light.size = size
    else:
        light.shadow_soft_size = size
    obj = bpy.data.objects.new(f"BAKE_{name}", light)
    obj.location, obj.rotation_euler = location, rotation
    bpy.context.scene.collection.objects.link(obj)
    return obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new(f"ROOM_{ROOM}", None)
    bpy.context.scene.collection.objects.link(root)
    kit = Kit()
    dressing.dress(kit)
    if getattr(dressing, "WINDOW", True):
        window(kit, root, Kit)
    objects = kit.emit(root)
    if hasattr(dressing, "post"):
        dressing.post(objects)  # CP41: parenting and node extras (roomshell.link)
    emissive = set(EMISSIVE)

    def baked_mesh(o):
        if o.type != "MESH":
            return False
        mats = {m.name for m in o.data.materials if m}
        return not (mats & emissive) and "Glass" not in o.name

    baked = [o for o in bpy.data.objects if baked_mesh(o)]
    unwrap_objects(baked, GROUP, LM_SIZE)
    gpu_cycles(SAMPLES)
    flatten_normals()
    world = bpy.data.worlds.new("Night")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.010, 0.016, 0.034, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = getattr(dressing, "SKY", 2.0)
    bpy.context.scene.world = world
    dressing.lights(bpy, add_light)
    os.makedirs(OUT, exist_ok=True)
    img, size = bake_group(GROUP, {"objects": [o.name for o in baked]}, LM_SIZE, SAMPLES)
    scale = encode(GROUP, img, size, OUT)
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump({GROUP: {"size": size, "scale": scale, "samples": SAMPLES}}, f, indent=2)
    for o in [o for o in bpy.data.objects if o.name.startswith("BAKE_")]:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "art", "blender", f"room-{ROOM}.blend"), compress=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(ROOT, "art", "build", f"room-{ROOM}.raw.glb"), export_format="GLB",
        export_yup=True, export_apply=False, export_extras=True, export_cameras=False,
        export_lights=False, export_vertex_color="ACTIVE",
    )
    print(f"build_room: wrote room-{ROOM}.raw.glb ({len(baked)} baked objects), lightmap scale {scale:.3f}")


main()
