"""Build, bake and export the hero room + hero window rig (CP08).

    blender -b -P art/scripts/hero_room.py [-- --samples N]

Writes art/blender/hero-room.blend, art/build/hero.raw.glb and the room lightmap
(art/build/lightmaps-hero/). The runtime places it behind the current slot.
"""

import json
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import spec as S  # noqa: E402
from kit.bake import bake_group, encode, flatten_normals, gpu_cycles  # noqa: E402
from kit.geometry import COLORS, Kit, material, register_emissive  # noqa: E402
from kit.hero import FLOOR_Z, ROOM_D, curtain, lamp, leaf, rig, room  # noqa: E402
from kit.lightmap import unwrap_objects  # noqa: E402
from kit.night import kelvin_rgb  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "build", "lightmaps-hero")
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 512
LM_SIZE = 1024

COLORS.update({
    "MAT_HeroWall": (0xA8, 0x9C, 0x88, 0.9), "MAT_HeroRug": (0x6E, 0x3E, 0x34, 1.0),
    "MAT_RoomFloor": (0x5E, 0x46, 0x32, 0.6), "MAT_RoomCeil": (0xE8, 0xE4, 0xDC, 0.9),
    "MAT_RoomTrim": (0xDE, 0xDA, 0xD0, 0.6), "MAT_RoomWood": (0x8A, 0x66, 0x46, 0.55),
    "MAT_RoomDark": (0x33, 0x30, 0x2E, 0.7), "MAT_RoomPicture": (0x6F, 0x7E, 0x86, 0.5),
    "MAT_RoomFabric1": (0x6E, 0x5A, 0x44, 0.95), "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5),
    "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05), "MAT_HeroCurtain": (0xEE, 0xE6, 0xD8, 0.9),
    "MAT_Book0": (0x7A, 0x2E, 0x2A, 0.8), "MAT_Book1": (0x2F, 0x4A, 0x5E, 0.8),
    "MAT_Book2": (0xC9, 0xB9, 0x8E, 0.8), "MAT_Book3": (0x3E, 0x5A, 0x3A, 0.8),
})
register_emissive("MAT_HeroShade", kelvin_rgb(2700), 12.0)
BAKED = ("HERO_Walls", "HERO_Floor", "HERO_Ceil", "HERO_Rug", "HERO_Wood", "HERO_Fabric", "HERO_Dark", "HERO_Books", "HERO_Picture", "HERO_Mug", "HERO_LampBase")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new("HERO", None)
    bpy.context.scene.collection.objects.link(root)
    kit = Kit()
    room(kit)
    lamp_pos = lamp(kit)
    rig(kit)
    kit.emit(root)
    for side in ("L", "R"):
        # An empty at the hinge is the pivot (Meshopt quantization re-centres mesh
        # nodes, never empties): the runtime rotates HERO_Pivot{side} about +Y (three).
        k = Kit()
        hinge = leaf(k, side)
        pivot = bpy.data.objects.new(f"HERO_Pivot{side}", None)
        pivot.location.x = hinge
        pivot.parent = root
        bpy.context.scene.collection.objects.link(pivot)
        k.emit(pivot)  # leaf frame + its glass, modelled around the hinge
    for name, x0, x1, gather in (("HERO_CurtainL", -S.WIN_W / 2 - 0.2, 0.03, -S.WIN_W / 2 - 0.2), ("HERO_CurtainR", -0.03, S.WIN_W / 2 + 0.2, S.WIN_W / 2 + 0.2)):
        obj = curtain(name, x0, x1, gather)
        obj.parent = root
        obj.data.materials.append(material("MAT_HeroCurtain"))
    baked = [o for o in bpy.data.objects if o.type == "MESH" and o.name in BAKED]
    unwrap_objects(baked, "hero", LM_SIZE)
    # Bake: the lamp (warm 2700 K) + a faint cool fill through the window from the sky.
    gpu_cycles(SAMPLES)
    flatten_normals()
    world = bpy.data.worlds.new("Night")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.010, 0.016, 0.034, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 3.0
    bpy.context.scene.world = world
    light = bpy.data.lights.new("LampBulb", type="POINT")
    light.energy, light.color, light.shadow_soft_size = 40, kelvin_rgb(2700), 0.05
    bulb = bpy.data.objects.new("LampBulb", light)
    bulb.location = lamp_pos
    bpy.context.scene.collection.objects.link(bulb)
    # G1 review: one lamp by the window lit the room flat and frontal. A dim second
    # source by the bookcase gives depth (pools of light, the books readable).
    shelf = bpy.data.lights.new("ShelfLamp", type="POINT")
    shelf.energy, shelf.color, shelf.shadow_soft_size = 9, kelvin_rgb(2500), 0.1
    shelf_obj = bpy.data.objects.new("ShelfLamp", shelf)
    shelf_obj.location = (0.25, ROOM_D - 0.7, FLOOR_Z + 1.55)
    bpy.context.scene.collection.objects.link(shelf_obj)
    for o in bpy.data.objects:  # curtains are thin and sheer: do not let them block the bake
        if o.name.startswith("HERO_Curtain"):
            o.hide_render = True
    os.makedirs(OUT, exist_ok=True)
    img, size = bake_group("hero", {"objects": [o.name for o in baked]}, LM_SIZE, SAMPLES)
    scale = encode("hero", img, size, OUT)
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump({"hero": {"size": size, "scale": scale, "samples": SAMPLES}}, f, indent=2)
    for o in bpy.data.objects:
        o.hide_render = False
    bpy.data.objects.remove(bulb, do_unlink=True)
    bpy.data.objects.remove(shelf_obj, do_unlink=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "art", "blender", "hero-room.blend"), compress=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(ROOT, "art", "build", "hero.raw.glb"), export_format="GLB", export_yup=True,
        export_apply=False, export_extras=True, export_morph=True, export_cameras=False, export_lights=False,
        export_vertex_color="ACTIVE",
    )
    print(f"hero_room: wrote hero.raw.glb, lightmap scale {scale:.3f}")


main()
