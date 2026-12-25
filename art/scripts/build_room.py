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
from kit import materials as MATS  # noqa: E402
from kit.albedo import bake_albedo, rewrite_materials  # noqa: E402
from kit.furniture import Builder  # noqa: E402
from kit.preview import render as preview  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
ROOM = argv[argv.index("--room") + 1]
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 256
# --preview <dir>: Blender reference renders from every standpoint (brief §15 J).
PREVIEW = argv[argv.index("--preview") + 1] if "--preview" in argv else None
# --preview-only: render and stop (no bake, no export): quick look while modelling.
PREVIEW_ONLY = "--preview-only" in argv
LM_SIZE = 1024
GROUP = f"room-{ROOM}"  # also the lightmap file family (lightmap-room-<id>.*.ktx2)
OUT = os.path.join(ROOT, "art", "build", f"lightmaps-room-{ROOM}")
dressing = importlib.import_module(f"kit.room{ROOM}")
LM_SIZE = getattr(dressing, "LM_SIZE", LM_SIZE)  # CP61: the glimpse sets share one bigger bake
MATS.CC0 = os.path.join(ROOT, "art", "textures", "cc0")
# CP51 (brief §15): a real room builds with the furniture kit (kit/furniture.py) and
# bakes a colour atlas beside its lightmap; older rooms keep the box kit.
REAL = hasattr(dressing, "build")
# CP55: a box-kit space (the stairwell, the roof) can take real materials by name; it
# then bakes a colour atlas and is lit at the bake's scale like a real room.
SWAP = getattr(dressing, "REAL_MATERIALS", None)
ATLAS = REAL or SWAP is not None
ALBEDO_SIZE = getattr(dressing, "ALBEDO_SIZE", 2048)


def imported(o):
    """CP59: a CC0 model's object (kit/assets.py marks its materials)."""
    return any(m is not None and m.get("imported") for m in o.data.materials)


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
    if ATLAS:
        root["real"] = True  # the runtime lights it at the bake's scale (roomSetup.ts)
    if REAL:
        builder = Builder(ROOM, root)
        dressing.build(builder)
    else:
        dressing.dress(kit)
    if getattr(dressing, "WINDOW", True):
        window(kit, root, Kit)
    objects = kit.emit(root)
    if SWAP:
        made = {}
        for o in objects:
            for slot in o.material_slots:
                name = slot.material.name if slot.material else ""
                if name in SWAP:
                    slot.material = made.setdefault(name, SWAP[name]())
    if REAL:
        dressing.post(builder)
    elif hasattr(dressing, "post"):
        dressing.post(objects)  # CP41: parenting and node extras (roomshell.link)
    emissive = set(EMISSIVE)

    def baked_mesh(o):
        if o.type != "MESH":
            return False
        mats = {m.name for m in o.data.materials if m}
        if any(MATS.is_emissive(m) for m in o.data.materials if m):
            return False
        return not (mats & emissive) and "Glass" not in o.name

    baked = [o for o in bpy.data.objects if baked_mesh(o)]
    unwrap_objects(baked, GROUP, LM_SIZE)
    gpu_cycles(SAMPLES)
    restore_normals = flatten_normals()
    world = bpy.data.worlds.new("Night")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.010, 0.016, 0.034, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = getattr(dressing, "SKY", 2.0)
    bpy.context.scene.world = world
    dressing.lights(bpy, add_light)
    if PREVIEW:
        preview(ROOT, ROOM, os.path.join(ROOT, PREVIEW))
        if PREVIEW_ONLY:
            return
    os.makedirs(OUT, exist_ok=True)
    img, size = bake_group(GROUP, {"objects": [o.name for o in baked]}, LM_SIZE, SAMPLES)
    # CP51: a real room may brighten its bake for the browser (the bake is linear light;
    # three.js tone-maps it darker than Blender's view): EXPOSURE multiplies its scale.
    scale = encode(GROUP, img, size, OUT, smooth=ATLAS) * getattr(dressing, "EXPOSURE", 1.0)
    # CP59 (D89): imported CC0 models keep their own PBR sets; the rest share the atlas.
    own = [o for o in baked if not imported(o)]
    if ATLAS and own:
        albedo = bake_albedo(own, ALBEDO_SIZE, os.path.join(OUT, "albedo.png"))
        rewrite_materials(own, albedo)
    restore_normals()
    pbr = os.path.join(ROOT, "art", "build", f"room-{ROOM}.pbr")
    if len(own) < len(baked):
        open(pbr, "w").close()  # art:room then writes a low-tier model too
    elif os.path.exists(pbr):
        os.remove(pbr)
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump({GROUP: {"size": size, "scale": scale, "samples": SAMPLES}}, f, indent=2)
    for o in [o for o in bpy.data.objects if o.name.startswith("BAKE_")]:
        bpy.data.objects.remove(o, do_unlink=True)
    blend = getattr(dressing, "BLEND", f"room-{ROOM}")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "art", "blender", f"{blend}.blend"), compress=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(ROOT, "art", "build", f"room-{ROOM}.raw.glb"), export_format="GLB",
        export_yup=True, export_apply=False, export_extras=True, export_cameras=False,
        export_lights=False, export_vertex_color="ACTIVE",
    )
    print(f"build_room: wrote room-{ROOM}.raw.glb ({len(baked)} baked objects), lightmap scale {scale:.3f}")


main()
