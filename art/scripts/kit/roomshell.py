"""Explorable room shell (CP39, 07 §4). Window-local Blender space like the hero room:
the window opening is centred at the origin on the y = 0 wall, the interior is +Y, z up
(exported Y-up: interior is -Z, matching the slot locator, so the runtime places the
room GLB at its window's locator). Rooms are wider than a bay; only their own window
is ever seen from outside, and the building is hidden while a room is shown."""

from . import spec as S
from .hero import leaf, rig

W, H = S.WIN_W / 2, S.WIN_H / 2
FLOOR_Z = -(S.SILL_ABOVE_FLOOR + H)
CEIL_Z = FLOOR_Z + 2.75
Y0 = 0.04  # just behind the facade's back face


def shell(kit, prefix, x0, x1, depth, door=(-0.45, 0.45)):
    """Walls (with the window hole and a door in the back wall), floor, ceiling, skirting."""
    walls, floor, ceil = f"{prefix}_Walls|MAT_RoomWall", f"{prefix}_Floor|MAT_RoomFloor", f"{prefix}_Ceil|MAT_RoomCeil"
    t = 0.1
    kit.box(walls, x0 - t, x0, Y0, depth, FLOOR_Z, CEIL_Z)
    kit.box(walls, x1, x1 + t, Y0, depth, FLOOR_Z, CEIL_Z)
    # Back wall with the door opening (the way out, read as a dark doorway).
    d0, d1 = door
    for a, b, z0, z1 in ((x0, d0, FLOOR_Z, CEIL_Z), (d1, x1, FLOOR_Z, CEIL_Z), (d0, d1, FLOOR_Z + 2.05, CEIL_Z)):
        kit.box(walls, a, b, depth, depth + t, z0, z1)
    kit.box(f"{prefix}_Door|MAT_RoomDoor", d0, d1, depth + t, depth + t + 0.04, FLOOR_Z, FLOOR_Z + 2.05)
    # Front wall around the window opening.
    for a, b, z0, z1 in ((x0, -W, FLOOR_Z, CEIL_Z), (W, x1, FLOOR_Z, CEIL_Z), (-W, W, FLOOR_Z, -H), (-W, W, H, CEIL_Z)):
        kit.box(walls, a, b, Y0, Y0 + 0.06, z0, z1)
    kit.box(floor, x0, x1, Y0, depth, FLOOR_Z - 0.1, FLOOR_Z)
    kit.box(ceil, x0, x1, Y0, depth, CEIL_Z, CEIL_Z + 0.1)
    trim = f"{prefix}_Trim|MAT_RoomTrim"
    kit.box(trim, x0, x0 + 0.015, Y0 + 0.06, depth, FLOOR_Z, FLOOR_Z + 0.08)
    kit.box(trim, x1 - 0.015, x1, Y0 + 0.06, depth, FLOOR_Z, FLOOR_Z + 0.08)
    kit.box(trim, -W - 0.05, W + 0.05, Y0 + 0.06, Y0 + 0.3, -H - 0.04, -H)  # sill


def window(kit, root, kit_cls):
    """The window as seen from inside: the hero rig's frame and both leaves, closed.
    Leaves are modelled around their hinge, so each is emitted and shifted onto it."""
    rig(kit)
    for side in ("L", "R"):
        k = kit_cls()
        hinge = leaf(k, side)
        for obj in k.emit(root):
            obj.location.x += hinge


def to_gltf(dx, dy, dz):
    """A Blender window-local offset as the exported (Y-up) node offset."""
    return [dx, dz, -dy]


def link(objects, parents=None, extras=None):
    """CP41: after emit. Parents small parts to the node a discovery is attached to
    (taps walk up to it, and they move with it), and writes node extras the runtime
    reads: `closed` (offset to the rest pose of a part modelled and baked open),
    `on_color` and `on_light` (how a node "on" glows). Parents sit at the origin, so
    plain parenting keeps every vertex where it was modelled."""
    by_name = {o.name: o for o in objects}
    for child, parent in (parents or {}).items():
        by_name[child].parent = by_name[parent]
    for name, props in (extras or {}).items():
        for key, value in props.items():
            by_name[name][key] = value
