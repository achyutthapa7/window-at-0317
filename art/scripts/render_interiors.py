"""Render the interior atlas (CP06): 8 rooms, 4 x 2 cells, 512 px each.

    blender -b -P art/scripts/render_interiors.py

Each room is rendered from a pinhole camera C = (0, -C_DIST, 0) outside the window,
covering +-EXTENT metres around the window centre. The window shader (interiorMapping.ts)
intersects the real view ray with the room box and re-projects the hit point through
the same camera, which gives correct parallax from one 2D image per room. Writes
art/build/interiors.png and interiors.json (the projection constants).
"""

import json
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit.geometry import COLORS, Kit, register_emissive  # noqa: E402
from kit.rooms import ROOM, WALLS, furnish  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "build")
CELL, COLS, ROWS = 512, 4, 2
C_DIST, EXTENT = 1.2, 1.3

for i, rgb in enumerate(WALLS):
    COLORS[f"MAT_RoomWall{i}"] = (*rgb, 0.9)
for i, rgb in enumerate([(0x5A, 0x4E, 0x6A), (0x6E, 0x5A, 0x44), (0x48, 0x5C, 0x6A), (0x7A, 0x6A, 0x58)]):
    COLORS[f"MAT_RoomFabric{i}"] = (*rgb, 0.95)
COLORS.update({
    "MAT_RoomFloor": (0x7A, 0x5C, 0x40, 0.6), "MAT_RoomCeil": (0xE8, 0xE4, 0xDC, 0.9),
    "MAT_RoomTrim": (0xDE, 0xDA, 0xD0, 0.6), "MAT_RoomWood": (0x8A, 0x66, 0x46, 0.55),
    "MAT_RoomDark": (0x33, 0x30, 0x2E, 0.7), "MAT_RoomPicture": (0x6F, 0x7E, 0x86, 0.5),
})
register_emissive("MAT_LampShade", (1.0, 0.92, 0.8), 25.0)


def render_room(i):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    scene.cycles.device = "GPU"
    scene.cycles.samples = 128
    scene.cycles.use_denoising = True
    scene.cycles.seed = 317 + i
    scene.render.resolution_x = scene.render.resolution_y = CELL
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = 0.0
    world = bpy.data.worlds.new("Black")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0
    scene.world = world
    kit = Kit()
    layout = furnish(kit, i)
    # A lamp: floor lamp (sofa/desk) or bedside lamp; its shade glows.
    lx, ly, lz = {"sofa": (1.0, 3.6, -0.2), "bed": (0.25, 3.75, -0.85), "kitchen": (0.0, 1.8, 0.75), "desk": (-0.4, 3.7, -0.65)}[layout]
    kit.cylinder("R_Lamp|MAT_LampShade", lx, ly, lz, lz + 0.22, 0.14, segments=16)
    kit.emit(None)
    # Neutral (white) light: the shader applies each slot's colour temperature.
    for name, loc, energy, size in (("Ceiling", (0, 2.0, ROOM["zmax"] - 0.05), 60 + 25 * (i % 3), 1.2), ("Lamp", (lx, ly, lz + 0.1), 25, 0.2)):
        light = bpy.data.lights.new(name, type="AREA" if name == "Ceiling" else "POINT")
        light.energy = energy
        if name == "Ceiling":
            light.size = size
        else:
            light.shadow_soft_size = size
        obj = bpy.data.objects.new(name, light)
        obj.location = loc
        if name == "Ceiling":
            obj.rotation_euler = (math.pi, 0, 0)  # area lights emit along -Z
        scene.collection.objects.link(obj)
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.angle = 2 * math.atan(EXTENT / C_DIST)
    cam_data.clip_start = 0.05
    cam = bpy.data.objects.new("Cam", cam_data)
    cam.location = (0, -C_DIST, 0)
    cam.rotation_euler = (math.pi / 2, 0, 0)  # look along +Y
    scene.collection.objects.link(cam)
    scene.camera = cam
    path = os.path.join(OUT, "interiors", f"room{i}.png")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    px = np.empty(CELL * CELL * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    return px.reshape(CELL, CELL, 4)  # rows bottom → top


def main():
    os.makedirs(os.path.join(OUT, "interiors"), exist_ok=True)
    cells = [render_room(i) for i in range(COLS * ROWS)]
    atlas = np.zeros((ROWS * CELL, COLS * CELL, 4), dtype=np.float32)
    for i, cell in enumerate(cells):
        col, row = i % COLS, i // COLS  # row 0 = top of the atlas image
        y0 = (ROWS - 1 - row) * CELL  # Blender pixel rows run bottom → top
        atlas[y0 : y0 + CELL, col * CELL : (col + 1) * CELL] = cell
    out = bpy.data.images.new("Atlas", COLS * CELL, ROWS * CELL, alpha=False)
    out.colorspace_settings.name = "Non-Color"  # pixels are already display sRGB
    out.pixels.foreach_set(atlas.ravel())
    out.filepath_raw = os.path.join(OUT, "interiors.png")
    out.file_format = "PNG"
    out.save()
    meta = {"cols": COLS, "rows": ROWS, "cDist": C_DIST, "extent": EXTENT, "room": ROOM}
    with open(os.path.join(OUT, "interiors.json"), "w") as f:
        json.dump(meta, f, indent=2)
    print(f"render_interiors: wrote {OUT}/interiors.png {json.dumps(meta)}")


main()
