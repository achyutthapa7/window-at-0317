"""Regenerate the building from BUILDING_SPEC.md (CP03).

    blender -b -P art/scripts/build_building.py

Writes art/blender/building.blend. Deterministic: the same spec always produces the
same file contents. Node names: BUILDING > BLD_* meshes, SLOTS > WIN_F##_B##_{A|B}.
"""

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from kit import spec as S  # noqa: E402
from kit.facade import RAIL, TRIM, WALL_BACK, Facade  # noqa: E402
from kit.frames import frames  # noqa: E402
from kit.geometry import Kit, register_emissive  # noqa: E402
from kit.lightmap import GROUPS, unwrap  # noqa: E402
from kit.night import BUCKETS, STAIR_LIT_FLOORS, kelvin_rgb, lamps, lit_bucket, street  # noqa: E402
from kit.slots import all_slots, frame_variant, never_story, slot_id  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "blender", "building.blend")

GROUND = "BLD_Ground|MAT_ConcreteGround"
DARK = "BLD_Voids|MAT_Dark"
STAIR = "BLD_StairTower|MAT_Concrete"
ROOF = "BLD_Roof|MAT_Roofing"
PROPS = "BLD_RoofProps|MAT_Steel"
SIDES = "BLD_Sides|MAT_Brick"


SILL_TOPS = [S.floor_level(n) + S.SILL_ABOVE_FLOOR for n in range(1, S.FLOORS + 1)]


def _hash01(*values) -> float:
    h = 2166136261
    for ch in ",".join(f"{v:.2f}" for v in values):
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return h / 0xFFFFFFFF


def shade(mat, x, y, z, box) -> float:
    """Grime and variation (spec §6), baked into COLOR_0. Deterministic."""
    k = 1.0
    if mat in ("MAT_Brick", "MAT_Concrete", "MAT_ConcreteGround"):
        k *= 0.80 + 0.20 * min(1.0, z / 8.0)  # darker near the ground (splash, dirt)
    if box is not None:
        r = _hash01(*box)
        k *= 0.94 + 0.12 * r  # per-panel variation (about +-6%)
        if mat == "MAT_Concrete" and r > 0.97:
            k *= 1.12  # occasional lighter patch repair
        if mat == "MAT_Brick" and any(abs(z - t) < 1e-3 for t in SILL_TOPS) and abs(box[5] - z) < 1e-3:
            k *= 0.72  # rain streak: dark right under the sill, fading down the strip
    if mat == "MAT_Concrete" and z > S.ROOF_Z - 0.06:
        k *= 0.85  # parapet tops collect dirt
    return k


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def empty(name, parent=None, location=(0, 0, 0), rotation=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.4
    obj.location = location
    obj.rotation_euler = rotation
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


def ground_floor(kit, a: Facade, b: Facade):
    top = S.GROUND_H - 0.05
    # Facade A: board-marked concrete with a recessed entrance (B05) and a shutter (B08).
    entrance = (16.2 - 1.5, 16.2 + 1.5, 0.0, 3.0)
    shop = (27.0 - 1.4, 27.0 + 1.4, 0.3, 3.2)
    for k in range(a.bays):
        ua, ub = a.inner(k + 1)
        holes = [o for o in (entrance, shop) if ua < (o[0] + o[1]) / 2 < ub]
        a.wall(GROUND, ua, ub, 0, top, 0.08, WALL_BACK, holes)
    a.box(DARK, *entrance[:2], WALL_BACK, 1.3, *entrance[2:])
    a.box(GROUND, 16.2 - 2.0, 16.2 + 2.0, -1.2, 0.08, 3.15, 3.35)  # canopy 1.2 m deep
    a.box(DARK, *shop[:2], 0.12, 0.16, *shop[2:])  # rolled-down shutter
    for k in range(b.bays):
        ua, ub = b.inner(k + 1)
        b.wall(GROUND, ua, ub, 0, top, 0.08, WALL_BACK, [])


def rear_ground_floor(c: Facade):
    """Facade C at street level: a back door to the courtyard and bin-store louvres."""
    top = S.GROUND_H - 0.05
    door = (S.WIDTH / 2 - 0.6, S.WIDTH / 2 + 0.6, 0.0, 2.3)
    louvre = (5.0, 7.4, 0.4, 2.6)
    for k in range(c.bays):
        ua, ub = c.inner(k + 1)
        holes = [o for o in (door, louvre) if ua < (o[0] + o[1]) / 2 < ub]
        c.wall(GROUND, ua, ub, 0, top, 0.08, WALL_BACK, holes)
    c.box(DARK, *door[:2], WALL_BACK, 0.6, *door[2:])
    for z in (0.5, 0.9, 1.3, 1.7, 2.1, 2.5):  # louvre blades
        c.box(TRIM, *louvre[:2], 0.1, 0.14, z, z + 0.06)
    c.box(DARK, *louvre[:2], 0.18, 0.2, *louvre[2:])
    c.box(GROUND, door[0] - 0.4, door[1] + 0.4, -0.9, 0.08, 2.45, 2.6)  # small canopy


def fire_escape(c: Facade):
    """Steel escape stair down the rear's last bay (07 §3): a landing at every floor,
    a flight between landings, rails. Simple boxes; reads as a stair at 20+ m."""
    ua, ub = c.inner(S.FIRE_ESCAPE_BAY_C)
    u0, u1 = ua - 0.2, ub + 0.2
    d0, d1 = -1.3, 0.0  # 1.3 m out from the frame face
    for n in range(1, S.FLOORS + 1):
        fl = S.floor_level(n)
        c.box(RAIL, u0, u1, d0, d1, fl - 0.08, fl)  # landing grate
        c.box(RAIL, u0, u1, d0, d0 + 0.04, fl + 1.0, fl + 1.05)  # outer handrail
        for u in (u0, u1 - 0.04):
            c.box(RAIL, u, u + 0.04, d0, d0 + 0.04, fl, fl + 1.05)
        # Flight down to the previous landing: 8 treads across the bay.
        lower = S.floor_level(n - 1) if n > 1 else 2.4  # the last flight ends above the street
        steps = 8
        for i in range(steps):
            t = (i + 0.5) / steps
            u = u0 + 0.2 + t * (u1 - u0 - 0.6)
            z = fl - t * (fl - lower)
            c.box(RAIL, u, u + 0.3, d0 + 0.05, d0 + 0.65, z - 0.04, z)


def party_wall(kit):
    """Facade D (07 §3): the blind party wall. Brick with a faded painted ghost sign,
    a column of small bathroom windows near the rear, the stair tower in front."""
    d = Facade(kit, "D", S.DEPTH, S.BAY_B, S.BAYS_B)
    d.box(SIDES, 0, S.DEPTH, 0, WALL_BACK, 0, S.TOP_Z)
    d.box("BLD_GhostSign|MAT_GhostSign", 1.6, 7.6, -0.005, 0.0, 26.0, 31.0)
    for n in range(1, S.FLOORS + 1):
        z = S.floor_level(n) + 1.5
        d.box(DARK, 1.2, 1.8, -0.01, 0.12, z, z + 0.6)
        d.box(TRIM, 1.15, 1.85, -0.06, 0.12, z - 0.06, z)


def courtyard(kit):
    """Rear courtyard (07 §3): paving, a tree, bins, a low wall."""
    pave = "BLD_Pavement|MAT_Pavement"
    from kit.night import tiled
    tiled(kit, pave, -12, S.WIDTH, S.DEPTH, S.DEPTH + 12, -0.02, 0.0, 12)
    kit.box(SIDES, -12, S.WIDTH, S.DEPTH + 12, S.DEPTH + 12.3, 0, 1.6)  # brick boundary wall
    kit.box(TRIM, -12.05, S.WIDTH + 0.05, S.DEPTH + 11.95, S.DEPTH + 12.35, 1.6, 1.68)  # coping
    # A plane tree: trunk + three stacked crowns (dark at night, silhouetted by the lamp).
    tx, ty = 10.0, S.DEPTH + 7.0
    kit.cylinder("BLD_Tree|MAT_Bark", tx, ty, 0, 4.2, 0.22, segments=10)
    for r, z0, z1 in ((2.6, 3.6, 6.4), (2.1, 6.0, 8.0), (1.3, 7.6, 9.0)):
        kit.cylinder("BLD_Tree|MAT_Leaves", tx, ty, z0, z1, r, segments=12)
    for i in range(4):  # wheelie bins by the louvres
        x = S.WIDTH - 7.6 + i * 0.75
        kit.box("BLD_Bins|MAT_Bin", x, x + 0.6, S.DEPTH + 0.6, S.DEPTH + 1.3, 0, 1.05)


def pane_key(bucket):
    return f"BLD_LitPanes_{bucket.capitalize()}|MAT_Interior_{bucket.capitalize()}"


def residential(kit, facade: Facade, slots: dict):
    for n in range(1, S.FLOORS + 1):
        for bay in range(1, facade.bays + 1):
            loggia = (facade.name == "A" and bay in S.LOGGIA_BAYS_A) or (
                facade.name == "C" and bay in S.LOGGIA_BAYS_C
            )
            bucket = lit_bucket(slot_id(facade.name, n, bay))
            pane = pane_key(bucket) if bucket else None
            u, d, z = (facade.loggia_bay if loggia else facade.standard_bay)(bay, n, pane)
            x, y = facade.point(u, d)
            slots[(facade.name, n, bay)] = ((x, y, z), "loggia" if loggia else "standard")
            if loggia:  # the glazed balcony door belongs to the same room (not a slot)
                du, dd, dz = facade.last_door
                slots[("door", facade.name, n, bay)] = (*facade.point(du, dd), dz)


def stair_tower(kit):
    t = S.STAIR
    kit.box(STAIR, t["x0"], t["x1"], t["y0"], t["y1"], 0, S.TOP_Z + t["extra"])
    # Narrow vertical landing windows on its front face (never story slots).
    for n in range(1, S.FLOORS + 1):
        z = S.floor_line(n) + 1.4  # half-landing level
        key = "BLD_StairLights|MAT_StairLight" if n in STAIR_LIT_FLOORS else DARK
        kit.box(key, -2.4, -1.8, t["y0"] - 0.02, t["y0"] + 0.05, z, z + 1.9)
    kit.box(DARK, -3.2, -1.0, t["y0"] - 0.02, t["y0"] + 0.05, 0.0, 2.6)  # stair door
    # CP37: its outer side (seen when orbiting past facade D): floor bands and a
    # column of narrow landing windows, lit on the same floors as the front.
    for n in range(1, S.FLOORS + 2):
        zl = S.floor_line(n)
        kit.box(TRIM, t["x0"] - 0.04, t["x0"] + 0.02, t["y0"], t["y1"], zl - 0.05, zl + 0.2)
    for n in range(1, S.FLOORS + 1):
        z = S.floor_line(n) + 1.4
        key = "BLD_StairLights|MAT_StairLight" if n in STAIR_LIT_FLOORS else DARK
        kit.box(key, t["x0"] - 0.05, t["x0"] + 0.02, 2.9, 3.7, z, z + 1.9)


def envelope_and_roof(kit):
    # Facades C (rear) and D (party wall) are modelled since CP37.
    kit.box(ROOF, 0, S.WIDTH, 0, S.DEPTH, S.ROOF_Z - 0.25, S.ROOF_Z)
    kit.box(TRIM, 0, S.WIDTH, S.DEPTH - 0.25, S.DEPTH, S.ROOF_Z, S.TOP_Z)
    kit.box(TRIM, 0, 0.25, 0, S.DEPTH, S.ROOF_Z, S.TOP_Z)
    # Rooftop: two water tanks on steel stands, an antenna mast, low vents.
    for cx, cy in S.ROOF_TANKS:
        base = S.ROOF_Z + 1.2
        for dx in (-0.8, 0.8):
            for dy in (-0.8, 0.8):
                kit.box(PROPS, cx + dx - 0.05, cx + dx + 0.05, cy + dy - 0.05, cy + dy + 0.05, S.ROOF_Z, base)
        kit.box(PROPS, cx - 1.0, cx + 1.0, cy - 1.0, cy + 1.0, base - 0.08, base)
        kit.cylinder(TRIM, cx, cy, base, base + 2.4, 1.05, segments=20)
    ax, ay = S.ANTENNA
    kit.cylinder(PROPS, ax, ay, S.ROOF_Z, S.ROOF_Z + 6.0, 0.05, segments=8)
    kit.box(PROPS, ax - 0.4, ax + 0.4, ay - 0.05, ay + 0.05, S.ROOF_Z + 5.0, S.ROOF_Z + 5.04)
    for vx, vy in S.ROOF_VENTS:
        kit.box(TRIM, vx, vx + 0.6, vy, vy + 0.6, S.ROOF_Z, S.ROOF_Z + 0.7)


def locators(root, slots: dict):
    parent = empty("SLOTS", root)
    doors = empty("DOORS", root)
    never = never_story(all_slots())
    for sid, facade, floor, bay in all_slots():
        (x, y, z), kind = slots[(facade, floor, bay)]
        # glTF +Z (out of the facade) = Blender -Y. Facade B faces +X: rotate +90° about Z.
        rot = {"A": (0, 0, 0), "B": (0, 0, math.pi / 2), "C": (0, 0, math.pi)}[facade]
        obj = empty(sid, parent, (x, y, z), rot)
        if ("door", facade, floor, bay) in slots:
            empty(f"DOOR_{sid}", doors, slots[("door", facade, floor, bay)], rot)
        obj["facade"], obj["floor"], obj["bay"] = facade, floor, bay
        obj["type"], obj["frame"] = kind, frame_variant(sid)
        obj["storyEligible"] = sid not in never
        bucket = lit_bucket(sid)  # the static lived-in pattern whose spill is baked
        obj["lit"] = bucket is not None
        obj["kelvin"] = BUCKETS[bucket] if bucket else 0
    # CP43: the shared spaces' locators (07 §4): where their GLBs sit and are entered.
    spaces = empty("SPACES", root)
    for name, at in (("SPACE_STAIRWELL", S.SPACE_STAIRWELL), ("SPACE_ROOFTOP", S.SPACE_ROOFTOP)):
        empty(name, spaces, at)


def register_lights():
    for bucket, kelvin in BUCKETS.items():
        register_emissive(f"MAT_Interior_{bucket.capitalize()}", kelvin_rgb(kelvin), 6.0)
    register_emissive("MAT_StairLight", kelvin_rgb(4000), 3.0)
    register_emissive("MAT_LampHead", kelvin_rgb(3000), 40.0)


def main():
    reset()
    register_lights()
    root = empty("BUILDING")
    kit = Kit(shade)
    a = Facade(kit, "A", S.WIDTH, S.BAY_A, S.BAYS_A)
    b = Facade(kit, "B", S.DEPTH, S.BAY_B, S.BAYS_B)
    c = Facade(kit, "C", S.WIDTH, S.BAY_A, S.BAYS_A)
    slots: dict = {}
    for f in (a, b, c):
        f.frame()
        residential(kit, f, slots)
    ground_floor(kit, a, b)
    rear_ground_floor(c)
    fire_escape(c)
    party_wall(kit)
    courtyard(kit)
    stair_tower(kit)
    envelope_and_roof(kit)
    street(kit)
    lamps(kit)
    kit.emit(root)
    frame_kit = Kit()
    frames(frame_kit)
    frame_kit.emit(empty("KIT", root))  # instanced at the slots by the runtime
    for group in GROUPS:
        unwrap(group)
    locators(root, slots)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
    print(f"build_building: wrote {OUT}")


main()
