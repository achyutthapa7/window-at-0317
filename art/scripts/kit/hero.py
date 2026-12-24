"""Hero room + hero window rig (CP08, guide §3). Window-local Blender space: opening
centre at the origin, frame plane y = 0, interior +Y, outward -Y, z up (exported Y-up:
outward = +Z, matching the slot locators). Fits any bay (inner width 3.25 m)."""

import math

import bmesh
import bpy

from . import spec as S

W, H = S.WIN_W / 2, S.WIN_H / 2
FLOOR_Z = -(S.SILL_ABOVE_FLOOR + H)  # floor level relative to the window centre (-1.7)
CEIL_Z = FLOOR_Z + 2.75
ROOM_X, ROOM_D = 1.58, 3.8
P, D = 0.035, 0.05  # steel profile (spec §4.4)
TRANSOM = 0.35


def room(kit):
    walls, floor, ceil = "HERO_Walls|MAT_HeroWall", "HERO_Floor|MAT_RoomFloor", "HERO_Ceil|MAT_RoomCeil"
    y0 = 0.04  # just behind the facade's back face
    kit.box(walls, -ROOM_X - 0.1, -ROOM_X, y0, ROOM_D, FLOOR_Z, CEIL_Z)
    kit.box(walls, ROOM_X, ROOM_X + 0.1, y0, ROOM_D, FLOOR_Z, CEIL_Z)
    kit.box(walls, -ROOM_X, ROOM_X, ROOM_D, ROOM_D + 0.1, FLOOR_Z, CEIL_Z)
    # Front wall (inside face) with the window hole, closing any gap to the facade.
    for x0, x1, z0, z1 in ((-ROOM_X, -W, FLOOR_Z, CEIL_Z), (W, ROOM_X, FLOOR_Z, CEIL_Z), (-W, W, FLOOR_Z, -H), (-W, W, H, CEIL_Z)):
        kit.box(walls, x0, x1, y0, y0 + 0.06, z0, z1)
    kit.box(floor, -ROOM_X, ROOM_X, y0, ROOM_D, FLOOR_Z - 0.1, FLOOR_Z)
    kit.box(ceil, -ROOM_X, ROOM_X, y0, ROOM_D, CEIL_Z, CEIL_Z + 0.1)
    kit.box("HERO_Rug|MAT_HeroRug", -1.0, 0.9, 1.0, 2.6, FLOOR_Z, FLOOR_Z + 0.012)
    wood, fab, dark = "HERO_Wood|MAT_RoomWood", "HERO_Fabric|MAT_RoomFabric1", "HERO_Dark|MAT_RoomDark"
    # Small table by the window with the lamp; an armchair turned toward it.
    kit.box(wood, -1.35, -0.75, 0.35, 0.95, FLOOR_Z + 0.68, FLOOR_Z + 0.72)
    for x in (-1.32, -0.78):
        for y in (0.38, 0.92):
            kit.box(wood, x - 0.02, x + 0.02, y - 0.02, y + 0.02, FLOOR_Z, FLOOR_Z + 0.68)
    kit.box(fab, -0.6, 0.25, 1.3, 2.1, FLOOR_Z, FLOOR_Z + 0.42)  # chair seat
    kit.box(fab, -0.6, 0.25, 1.95, 2.15, FLOOR_Z + 0.42, FLOOR_Z + 0.95)  # back
    for x in (-0.6, 0.15):
        kit.box(fab, x, x + 0.1, 1.3, 2.1, FLOOR_Z + 0.42, FLOOR_Z + 0.62)  # arms
    # Bookcase on the back wall with books (boxes of varied height and colour).
    # An open case: back, sides, top and shelves (a solid box hid the books).
    by0, by1, bz1 = ROOM_D - 0.32, ROOM_D, FLOOR_Z + 1.9
    kit.box(dark, 0.4, 1.5, ROOM_D - 0.03, by1, FLOOR_Z, bz1)  # back
    for sx in (0.4, 1.47):
        kit.box(dark, sx, sx + 0.03, by0, by1, FLOOR_Z, bz1)  # sides
    kit.box(dark, 0.4, 1.5, by0, by1, bz1 - 0.03, bz1)  # top
    for shelf in (0.0, 0.45, 0.95, 1.45):
        kit.box(dark, 0.43, 1.47, by0, by1, FLOOR_Z + shelf - 0.02 if shelf else FLOOR_Z, FLOOR_Z + shelf + 0.0 if shelf else FLOOR_Z + 0.1)
    x = 0.45
    i = 0
    while x < 1.42:
        w = 0.03 + 0.02 * ((i * 7) % 3)
        for shelf in (0.45, 0.95, 1.45):
            h = 0.2 + 0.04 * ((i * 5 + int(shelf * 10)) % 3)
            kit.box(f"HERO_Books|MAT_Book{i % 4}", x, x + w, ROOM_D - 0.3, ROOM_D - 0.08, FLOOR_Z + shelf, FLOOR_Z + shelf + h)
        x += w + 0.008
        i += 1
    kit.box("HERO_Picture|MAT_RoomPicture", -ROOM_X, -ROOM_X + 0.03, 2.0, 2.8, -0.1, 0.5)
    kit.box("HERO_Mug|MAT_RoomTrim", -1.0, -0.94, 0.6, 0.66, FLOOR_Z + 0.72, FLOOR_Z + 0.82)


def lamp(kit):
    """Table lamp: base, stem and a glowing shade (the room's key light)."""
    cx, cy, top = -1.15, 0.7, FLOOR_Z + 0.72
    kit.cylinder("HERO_LampBase|MAT_RoomDark", cx, cy, top, top + 0.03, 0.08, 16)
    kit.cylinder("HERO_LampBase|MAT_RoomDark", cx, cy, top, top + 0.32, 0.012, 8)
    kit.cylinder("HERO_LampShade|MAT_HeroShade", cx, cy, top + 0.3, top + 0.5, 0.15, 20)
    return (cx, cy, top + 0.4)


def rig(kit):
    """Fixed outer frame + transom glass; leaves are emitted separately (pivots)."""
    k = "HERO_Frame|MAT_Frame_Steel"
    zt = H - TRANSOM
    kit.box(k, -W, W, -D / 2, D / 2, H - P, H)
    kit.box(k, -W, W, -D / 2, D / 2, -H, -H + P)
    kit.box(k, -W, -W + P, -D / 2, D / 2, -H, H)
    kit.box(k, W - P, W, -D / 2, D / 2, -H, H)
    kit.box(k, -W, W, -D / 2, D / 2, zt - P / 2, zt + P / 2)
    kit.box("HERO_GlassT|MAT_HeroGlass", -W + P, W - P, -0.003, 0.003, zt + P / 2, H - P)


def leaf(kit, side):
    """One casement leaf, modelled with its hinge at the origin (outer jamb edge)."""
    zt = H - TRANSOM
    lw = W - P - 0.002  # leaf width from hinge to meeting stile
    s = 0.028
    k = f"HERO_Leaf{side}|MAT_Frame_Steel"
    sign = 1 if side == "L" else -1
    x0, x1 = sorted((0, sign * lw))
    kit.box(k, x0, x1, -D / 2 - 0.005, -0.005, -H + P, -H + P + s)
    kit.box(k, x0, x1, -D / 2 - 0.005, -0.005, zt - P / 2 - s, zt - P / 2)
    kit.box(k, x0, x0 + s, -D / 2 - 0.005, -0.005, -H + P, zt - P / 2)
    kit.box(k, x1 - s, x1, -D / 2 - 0.005, -0.005, -H + P, zt - P / 2)
    kit.box(f"HERO_Glass{side}|MAT_HeroGlass", x0 + s, x1 - s, -0.03, -0.024, -H + P + s, zt - P / 2 - s)
    return -W + P if side == "L" else W - P  # hinge x in window space


def curtain(name, x0, x1, closed_gather):
    """A sheer panel with folds; shape key 'Open' gathers it toward its outer side."""
    bm = bmesh.new()
    nx, nz = 24, 8
    z0, z1 = -H - 0.2, H + 0.12
    verts = {}
    for i in range(nx + 1):
        for j in range(nz + 1):
            u = i / nx
            x = x0 + (x1 - x0) * u
            y = 0.14 + 0.025 * math.sin(u * math.pi * 9)
            verts[i, j] = bm.verts.new((x, y, z0 + (z1 - z0) * j / nz))
    for i in range(nx):
        for j in range(nz):
            bm.faces.new((verts[i, j], verts[i + 1, j], verts[i + 1, j + 1], verts[i, j + 1]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.shape_key_add(name="Closed")
    key = obj.shape_key_add(name="Open")
    for v, kv in zip(mesh.vertices, key.data):
        u = (v.co.x - x0) / (x1 - x0)
        target = closed_gather + (v.co.x - closed_gather) * 0.18  # bunch at the side
        kv.co.x = target
        kv.co.y = v.co.y + 0.06 * math.sin(u * math.pi * 14)
    return obj
