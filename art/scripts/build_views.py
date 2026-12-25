"""The view out of a room's window (CP55, docs/08 §10): the near neighbours, which the
distant city (build_city.py) cannot stand in for. Across the courtyard behind facade C,
a long seven-storey block and a taller one beyond it; across the street in front of
facade A, a row of older five-storey houses. Each facade is a window grid drawn at a
real size (3 m cells, 1.5 m windows with frames, sills, curtains part drawn, a few rooms
lit warm, one or two cool with a screen), brick or render under the night sky, with
roof clutter against the sky. Emissive only (the runtime shows them only while the
visitor is inside a room, so they never block the building's own shots).

    blender -b -P art/scripts/build_views.py      (npm run art:views)

Writes art/blender/views.blend and art/build/views.raw.glb. Own work."""

import math
import os
import random
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import spec as S  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CELL, PX = 3.0, 48  # metres and pixels per window cell


def facade_texture(name, cols, rows, seed, brick, lit=0.22):
    """A window grid as an emissive night texture (linear RGB), one cell per window."""
    rng = np.random.default_rng(seed)
    w, h = cols * PX, rows * PX
    img = np.zeros((h, w, 4), dtype=np.float32)
    img[..., 3] = 1
    yy = np.linspace(0, 1, h)[:, None]
    # The wall: brick or render lit from below by the street, darker toward the roof.
    tone = np.array(brick, dtype=np.float32) * (1.0 - 0.55 * (1 - yy))[..., None]
    img[..., :3] = tone
    mortar = (np.arange(h) % 6 == 0)[:, None] & np.ones((1, w), bool)
    img[mortar, :3] *= 0.8
    for r in range(rows):
        for c in range(cols):
            x0, y0 = c * PX + PX // 4, r * PX + PX // 5
            ww, wh = PX // 2, int(PX * 0.55)
            frame = (0.02, 0.021, 0.024)
            img[y0 - 2 : y0 + wh + 2, x0 - 2 : x0 + ww + 2, :3] = frame
            u = rng.random()
            if u < lit:  # a lit room: warm, now and then cool (a screen)
                warm = rng.random() < 0.82
                col = np.array((1.0, 0.68, 0.38) if warm else (0.5, 0.62, 0.95)) * (0.45 + 0.55 * rng.random())
                img[y0 : y0 + wh, x0 : x0 + ww, :3] = col
                # The room's depth: dimmer toward the top of the pane, a ceiling lamp glow.
                img[y0 + wh // 2 : y0 + wh, x0 : x0 + ww, :3] *= 0.75
            else:
                sky = np.array((0.012, 0.016, 0.03)) * (0.6 + 0.8 * rng.random())
                img[y0 : y0 + wh, x0 : x0 + ww, :3] = sky  # dark glass: the sky's reflection
            # Curtains: part drawn on either side, lit from behind when the room is lit.
            k = int(ww * rng.uniform(0.05, 0.35))
            if k:
                shade = img[y0 : y0 + wh, x0 : x0 + k, :3] * 0.35 + 0.004
                img[y0 : y0 + wh, x0 : x0 + k, :3] = shade
                img[y0 : y0 + wh, x0 + ww - k : x0 + ww, :3] = shade
            img[y0 + ww // 2 - 1 : y0 + ww // 2 + 1, x0 : x0 + ww, :3] = frame  # transom
            img[y0 : y0 + wh, x0 + ww // 2 - 1 : x0 + ww // 2 + 1, :3] = frame  # mullion
            img[y0 + wh + 2 : y0 + wh + 5, x0 - 4 : x0 + ww + 4, :3] = np.array(brick) * 1.3  # sill
    rgb = np.clip(img[..., :3], 0, 1)
    img[..., :3] = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
    out = bpy.data.images.new(name, w, h, alpha=False)  # 8-bit sRGB, as the PNG is
    out.pixels.foreach_set(img[::-1].ravel())  # Blender rows go bottom-up
    out.filepath_raw = os.path.join(ROOT, "art", "build", f"{name}.png")
    out.file_format = "PNG"
    out.save()
    return out


def material(name, image, strength=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    if image:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    else:
        bsdf.inputs["Emission Color"].default_value = (0.012, 0.012, 0.015, 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def slab(name, x0, x1, y, z0, z1, mat, facing=1):
    """One facade quad at y, facing +y (facing=1) or -y, UV 0..1 over the window grid."""
    mesh = bpy.data.meshes.new(name)
    vs = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    face = (0, 1, 2, 3) if facing < 0 else (3, 2, 1, 0)
    mesh.from_pydata(vs, [], [face])
    uv = mesh.uv_layers.new(name="UVMap")
    corners = {0: (0, 0), 1: (1, 0), 2: (1, 1), 3: (0, 1)}
    for loop in mesh.loops:
        u, v = corners[loop.vertex_index]
        uv.data[loop.index].uv = (u if facing < 0 else 1 - u, v)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def box(name, x0, x1, y0, y1, z0, z1, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.object
    o.scale = (x1 - x0, y1 - y0, z1 - z0)
    o.name = name
    o.data.materials.append(mat)
    return o


def block(name, x0, x1, y, depth, floors, seed, brick, facing, roofmat, ground=0.0):
    """A block whose facade (toward the building) is at y; its body runs away from it."""
    cols, rows = int((x1 - x0) / CELL), floors
    img = facade_texture(f"view-{name}", cols, rows, seed, brick)
    top = ground + floors * CELL
    face = slab(f"VIEW_{name}", x0, x0 + cols * CELL, y, ground, top, material(f"MAT_View_{name}", img), facing)
    back = y - facing * depth
    body = box(f"VIEW_{name}_Body", x0, x0 + cols * CELL, min(y, back) + 0.05, max(y, back) - 0.05, ground, top, roofmat)
    rng = random.Random(seed)
    clutter = []
    for _ in range(int(cols / 3)):  # roof clutter: tanks, chimneys, a lift housing
        cx = rng.uniform(x0 + 2, x0 + cols * CELL - 2)
        cy = y - facing * rng.uniform(1.5, depth - 1.5)
        w, h = rng.uniform(0.6, 3.0), rng.uniform(0.8, 3.2)
        clutter.append(box(f"VIEW_{name}_Roof", cx - w / 2, cx + w / 2, cy - w / 2, cy + w / 2, top, top + h, roofmat))
    return [face, body] + clutter


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new("VIEWS", None)
    bpy.context.scene.collection.objects.link(root)
    roof = material("MAT_ViewBody", None, 1.0)
    objs = []
    # Across the courtyard (facade C at y = DEPTH): 26 m away, seven storeys; a taller
    # block 60 m away above and beyond it.
    c = S.DEPTH
    objs += block("CourtNear", -12, 48, c + 26, 12, 7, 1703, (0.05, 0.034, 0.03), -1, roof)
    objs += block("CourtFar", -30, 72, c + 62, 14, 12, 1704, (0.035, 0.034, 0.038), -1, roof)
    # Across the street (facade A at y = 0): older five-storey houses 30 m away.
    objs += block("StreetNear", -24, 60, -30, 12, 5, 1705, (0.055, 0.04, 0.032), 1, roof)
    for o in objs:
        o.parent = root
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "art", "blender", "views.blend"), compress=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(ROOT, "art", "build", "views.raw.glb"),
        export_format="GLB", export_yup=True, export_apply=True, export_extras=True,
        export_cameras=False, export_lights=False, export_vertex_color="NONE",
    )
    print(f"build_views: {len(objs)} objects -> art/build/views.raw.glb")


main()
