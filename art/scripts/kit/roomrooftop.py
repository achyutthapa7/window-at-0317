"""The rooftop (CP43, 07 §4; fiction). The main roof in the SPACE_ROOFTOP locator's
space (origin on the parapet top at the centre of facade A, interior +Y, z up; the
helpers below take building coordinates from spec.py, so it matches the exterior).

A caretaker's garden in crates by the stair tower's roof door, a bench on pallets
facing the city, string lights from the tower to a pole and the water tanks (the CP43
toggle lights them), the tanks, vents and the antenna mast with 905's aerial wire
tied to it, and a telescope at the back corner aimed down at the low neighbour.
Lit by the night sky and the city's glow. Node names (Rrooftop_*) are the runtime's
only handles."""

import math

from . import spec as S
from .geometry import COLORS, register_emissive
from .night import kelvin_rgb
from .roomshell import link

PREFIX = "Rrooftop"
WINDOW = False  # no hero window rig: the space is entered through its door
SKY = 1.0
EXPOSURE = 1.0


def _real():
    """CP55: the roof's surfaces as real materials (build_room.py swaps them in)."""
    from . import materials as M

    return {
        "MAT_RoofFelt": lambda: M.image("src:Concrete034", 1.0, 0x464542, 0.95, "RoofFelt", 0.5),
        "MAT_RoofConcrete": lambda: M.image("src:Concrete034", 2.0, 0x7A7872, 0.9, "RoofConcrete"),
        "MAT_Coping": lambda: M.image("src:Concrete034", 1.0, 0x84827C, 0.9, "Coping"),
        "MAT_RoofBrick": lambda: M.image("src:Bricks051", 1.4, 0x7A4B3A, 0.9, "RoofBrick"),
        "MAT_Crate": lambda: M.image("oak_veneer_01", 0.6, 0x7A5E40, 0.85, "Crate"),
        "MAT_Pallet": lambda: M.image("oak_veneer_01", 0.8, 0x8A7456, 0.9, "Pallet"),
        "MAT_RoomWood": lambda: M.image("natural_walnut_veneer", 0.9, 0x5C4634, 0.6, "Wood"),
    }


REAL_MATERIALS = _real()
OX, OY, OZ = S.SPACE_ROOFTOP
R = S.ROOF_Z
DOOR_Y = (1.25, 2.1)  # the roof door in the stair tower's face (stairwell DOOR_Y + 0.8)
TELESCOPE = ((31.4, 12.75, R + 1.9), (44.0, 34.0, 15.5))  # eyepiece, aim (the neighbour)

COLORS.update({
    "MAT_RoofFelt": (0x46, 0x45, 0x42, 0.95), "MAT_Coping": (0x84, 0x82, 0x7C, 0.9),
    "MAT_RoofConcrete": (0x7A, 0x78, 0x72, 0.9), "MAT_SteelDoor": (0x50, 0x56, 0x58, 0.5),
    "MAT_Tank": (0x5A, 0x5F, 0x63, 0.6), "MAT_Steel": (0x40, 0x44, 0x46, 0.5),
    "MAT_Crate": (0x7A, 0x5E, 0x40, 0.85), "MAT_Soil": (0x2E, 0x24, 0x1C, 1.0),
    "MAT_Leaf": (0x3E, 0x5A, 0x34, 0.8), "MAT_Tomato": (0xA0, 0x30, 0x22, 0.5),
    "MAT_Cane": (0x8A, 0x7A, 0x56, 0.8), "MAT_Bucket": (0x5A, 0x60, 0x5C, 0.5),
    "MAT_Pallet": (0x8A, 0x74, 0x56, 0.9), "MAT_RoomWood": (0x5C, 0x46, 0x34, 0.6),
    "MAT_Cable": (0x1E, 0x1E, 0x1E, 0.6), "MAT_Bulbs": (0xE8, 0xDC, 0xC0, 0.3),
    "MAT_Ledger": (0x44, 0x3A, 0x2C, 0.7), "MAT_RoofBrick": (0x7A, 0x4B, 0x3A, 0.9),
    "MAT_Wire": (0x8A, 0x5A, 0x3A, 0.5), "MAT_Lens": (0x20, 0x26, 0x2C, 0.1),
    "MAT_Brass": (0xA8, 0x8A, 0x4A, 0.35),
})
register_emissive("MAT_DoorLamp", kelvin_rgb(4000), 4.0)


def at(p):
    """A building-space point in the locator's space."""
    return (p[0] - OX, p[1] - OY, p[2] - OZ)


def box(kit, key, x0, x1, y0, y1, z0, z1):
    kit.box(f"{PREFIX}_{key}", x0 - OX, x1 - OX, y0 - OY, y1 - OY, z0 - OZ, z1 - OZ)


def beam(kit, key, p0, p1, w, h, up=(0.0, 0.0, 1.0)):
    kit.beam(f"{PREFIX}_{key}", at(p0), at(p1), w, h, up)


def cylinder(kit, key, cx, cy, z0, z1, r, segments=16):
    kit.cylinder(f"{PREFIX}_{key}", cx - OX, cy - OY, z0 - OZ, z1 - OZ, r, segments)


def roof(kit):
    box(kit, "Roof|MAT_RoofFelt", 0, S.WIDTH, 0, S.DEPTH, R - 0.2, R)
    p, top = "Parapet|MAT_RoofConcrete", S.TOP_Z
    box(kit, p, 0, S.WIDTH, 0, 0.25, R, top)
    box(kit, p, 0, S.WIDTH, S.DEPTH - 0.25, S.DEPTH, R, top)
    box(kit, p, S.WIDTH - 0.25, S.WIDTH, 0, S.DEPTH, R, top)
    box(kit, p, 0, 0.25, 0, DOOR_Y[0], R, top)
    box(kit, p, 0, 0.25, DOOR_Y[1], S.DEPTH, R, top)
    c = "Coping|MAT_Coping"
    box(kit, c, -0.03, S.WIDTH + 0.03, -0.03, 0.28, top, top + 0.05)
    box(kit, c, -0.03, S.WIDTH + 0.03, S.DEPTH - 0.28, S.DEPTH + 0.03, top, top + 0.05)
    box(kit, c, S.WIDTH - 0.28, S.WIDTH + 0.03, 0, S.DEPTH, top, top + 0.05)
    box(kit, c, -0.03, 0.28, DOOR_Y[1], S.DEPTH, top, top + 0.05)
    box(kit, c, -0.03, 0.28, 0.28, DOOR_Y[0], top, top + 0.05)
    # The stair tower's top (the lift motor room) and its roof door.
    t = S.STAIR
    tower, ttop = "Tower|MAT_RoofConcrete", S.TOP_Z + t["extra"]
    box(kit, tower, t["x0"], t["x1"], t["y0"], DOOR_Y[0], R, ttop)
    box(kit, tower, t["x0"], t["x1"], DOOR_Y[1], t["y1"], R, ttop)
    box(kit, tower, t["x0"], t["x1"], *DOOR_Y, R + 2.35, ttop)
    box(kit, tower, t["x0"], t["x1"] - 0.2, *DOOR_Y, R, R + 2.35)
    box(kit, c, t["x0"] - 0.05, t["x1"] + 0.05, t["y0"] - 0.05, t["y1"] + 0.05, ttop, ttop + 0.06)
    box(kit, "Door|MAT_SteelDoor", -0.08, -0.04, DOOR_Y[0] + 0.03, DOOR_Y[1] - 0.03, R + 0.25, R + 2.32)
    box(kit, "DoorLamp|MAT_DoorLamp", 0.0, 0.1, 1.55, 1.8, R + 2.42, R + 2.52)  # the bulkhead light
    box(kit, "Brick|MAT_RoofBrick", 0.3, 0.52, DOOR_Y[1] + 0.05, DOOR_Y[1] + 0.16, R, R + 0.07)
    for vx, vy in S.ROOF_VENTS:
        box(kit, "Vents|MAT_Steel", vx, vx + 0.6, vy, vy + 0.6, R, R + 0.7)


def tanks(kit):
    for cx, cy in S.ROOF_TANKS:
        base = R + 1.2
        for dx in (-0.8, 0.8):
            for dy in (-0.8, 0.8):
                box(kit, "Stands|MAT_Steel", cx + dx - 0.05, cx + dx + 0.05, cy + dy - 0.05, cy + dy + 0.05, R, base)
        box(kit, "Stands|MAT_Steel", cx - 1.0, cx + 1.0, cy - 1.0, cy + 1.0, base - 0.08, base)
        cylinder(kit, "Tanks|MAT_Tank", cx, cy, base, base + 2.4, 1.05, 24)
    ax, ay = S.ANTENNA
    cylinder(kit, "Mast|MAT_Steel", ax, ay, R, R + 6.0, 0.05, 8)
    box(kit, "Mast|MAT_Steel", ax - 0.4, ax + 0.4, ay - 0.05, ay + 0.05, R + 5.0, R + 5.04)
    # 905's aerial: up the back parapet from the ninth floor, tied to the mast.
    wx, top = 27.0, S.TOP_Z + 0.05
    beam(kit, "Wire|MAT_Wire", (wx, S.DEPTH + 0.02, R - 2.5), (wx, S.DEPTH + 0.02, top), 0.008, 0.008)
    beam(kit, "Wire|MAT_Wire", (wx, S.DEPTH + 0.02, top), (wx, S.DEPTH - 0.3, top + 0.01), 0.008, 0.008)
    beam(kit, "Wire|MAT_Wire", (wx, S.DEPTH - 0.3, top + 0.01), (ax, ay + 0.06, R + 3.2), 0.008, 0.008)


def tuft(kit, px, py, z, size, seed, n=7):
    """A plant as leaf blades fanning up and out from the soil (CP55: no more boxes)."""
    for k in range(n):
        a = (seed * 2.399 + k * 2 * math.pi / n) % (2 * math.pi)
        lean = 0.35 + ((seed + k * 5) % 4) * 0.12
        length = size * (0.7 + ((seed * 3 + k) % 3) * 0.2)
        tip = (px + math.cos(a) * length * lean, py + math.sin(a) * length * lean,
               z + length * (1.0 - lean * 0.5))
        beam(kit, "Plants|MAT_Leaf", (px, py, z), tip, 0.035 + size * 0.08, 0.004)


def garden(kit):
    """Crates of herbs and tomatoes, buckets, a watering can, the caretaker's notebook."""
    crates = ((0.6, 3.0), (0.6, 3.8), (1.8, 3.0), (0.6, 4.6), (3.0, 3.0), (1.8, 4.6))
    for i, (x, y) in enumerate(crates):
        h = 0.42 + (i % 2) * 0.06
        box(kit, "Crates|MAT_Crate", x, x + 1.0, y, y + 0.6, R, R + h)
        box(kit, "Plants|MAT_Soil", x + 0.04, x + 0.96, y + 0.04, y + 0.56, R + h - 0.04, R + h - 0.01)
        for j in range(5):
            px, py = x + 0.12 + (j * 0.19) % 0.8, y + 0.1 + ((i + j) * 0.13) % 0.4
            s, ph = 0.06 + ((i * 7 + j) % 4) * 0.025, 0.12 + ((i + j * 3) % 5) * 0.08
            tuft(kit, px, py, R + h - 0.02, s + ph, i * 5 + j)
        if i in (1, 3):  # tomatoes on canes
            for j in range(3):
                cx = x + 0.2 + j * 0.3
                box(kit, "Plants|MAT_Cane", cx - 0.01, cx + 0.01, y + 0.29, y + 0.31, R + h, R + h + 1.1)
                for k, zl in enumerate((0.4, 0.6, 0.8)):
                    tuft(kit, cx, y + 0.3, R + h + zl, 0.16, i + j * 3 + k, n=4)
                box(kit, "Plants|MAT_Tomato", cx + 0.06, cx + 0.11, y + 0.17, y + 0.22, R + h + 0.55, R + h + 0.6)
    for bx, by in ((4.4, 3.3), (4.4, 4.2)):
        cylinder(kit, "Crates|MAT_Bucket", bx, by, R, R + 0.38, 0.17, 14)
        tuft(kit, bx, by, R + 0.36, 0.3, int(bx * 10 + by), n=11)
    can = "Can|MAT_Steel"
    box(kit, can, 2.95, 3.2, 4.0, 4.14, R, R + 0.24)
    beam(kit, can, (3.2, 4.07, R + 0.08), (3.42, 4.07, R + 0.28), 0.025, 0.025)
    # The caretaker's notebook on an upturned crate, a pencil in its spine.
    box(kit, "Crates|MAT_Crate", 3.0, 3.6, 4.7, 5.15, R, R + 0.4)
    box(kit, "Notebook|MAT_Ledger", 3.12, 3.38, 4.8, 5.0, R + 0.4, R + 0.415)
    box(kit, "Pencil|MAT_Cane", 3.1, 3.4, 4.99, 5.0, R + 0.415, R + 0.422)


def bench(kit):
    """A bench on pallets, facing the city over the front parapet."""
    deck = R + 0.15
    for i in range(3):
        box(kit, "Deck|MAT_Pallet", 3.6, 6.2, 0.4 + i * 0.42, 0.75 + i * 0.42, R, deck)
    w = "Bench|MAT_RoomWood"
    for i in range(4):
        box(kit, w, 4.0, 5.6, 0.6 + i * 0.11, 0.69 + i * 0.11, deck + 0.42, deck + 0.46)
    for i in range(3):
        box(kit, w, 4.0, 5.6, 1.02, 1.06, deck + 0.52 + i * 0.12, deck + 0.6 + i * 0.12)
    for x in (4.05, 5.5):
        box(kit, w, x, x + 0.05, 0.6, 1.06, deck, deck + 0.42)
        box(kit, w, x, x + 0.05, 1.0, 1.06, deck + 0.42, deck + 0.9)


def string_lights(kit):
    """Two sagging spans: the tower to a pole by the bench, the pole to a tank stand."""
    pole = (7.8, 0.6)
    cylinder(kit, "Pole|MAT_Steel", *pole, R, R + 2.7, 0.04, 8)
    spans = (((0.0, 3.0, R + 2.6), (*pole, R + 2.65)), ((*pole, R + 2.65), (8.1, 8.3, R + 1.2)))
    for a, b in spans:
        pts = []
        for k in range(13):
            t = k / 12
            sag = 0.45 * math.sin(math.pi * t)
            pts.append(tuple(a[i] + (b[i] - a[i]) * t for i in range(3))[:2] + (a[2] + (b[2] - a[2]) * t - sag,))
        for p0, p1 in zip(pts, pts[1:]):
            beam(kit, "Cable|MAT_Cable", p0, p1, 0.012, 0.012)
        for p in pts[1:-1]:
            box(kit, "Lights|MAT_Bulbs", p[0] - 0.03, p[0] + 0.03, p[1] - 0.03, p[1] + 0.03, p[2] - 0.11, p[2] - 0.04)


def telescope(kit):
    """A brass telescope on a tripod, on a crate at the back corner, aimed down."""
    (ex, ey, ez), aim = TELESCOPE
    box(kit, "Crates|MAT_Crate", ex - 0.4, ex + 0.3, ey - 0.45, ey + 0.2, R, R + 0.45)
    head = (ex + 0.05, ey + 0.05, ez - 0.12)
    for a in (0.0, 2.1, 4.2):
        foot = (ex + 0.05 + 0.3 * math.cos(a), ey - 0.12 + 0.2 * math.sin(a), R + 0.45)
        beam(kit, "Tripod|MAT_Steel", foot, head, 0.025, 0.025)
    d = [aim[i] - (ex, ey, ez)[i] for i in range(3)]
    n = math.sqrt(sum(c * c for c in d))
    end = tuple((ex, ey, ez)[i] + 0.9 * d[i] / n for i in range(3))
    beam(kit, "Telescope|MAT_Brass", (ex, ey, ez), end, 0.11, 0.11)
    lens = tuple((ex, ey, ez)[i] + 0.91 * d[i] / n for i in range(3))
    beam(kit, "Lens|MAT_Lens", end, lens, 0.1, 0.1)


def dress(kit):
    roof(kit)
    tanks(kit)
    garden(kit)
    bench(kit)
    string_lights(kit)
    telescope(kit)


def post(objects):
    link(
        objects,
        parents={"Rrooftop_Cable": "Rrooftop_Lights", "Rrooftop_Tripod": "Rrooftop_Telescope",
                 "Rrooftop_Lens": "Rrooftop_Telescope", "Rrooftop_Pencil": "Rrooftop_Notebook",
                 "Rrooftop_Deck": "Rrooftop_Bench"},
        # The string lights: a warm glow and one practical light over the bench.
        extras={"Rrooftop_Lights": {"on_color": "#ffc480", "on_light": 1.4}},
    )


def lights(bpy, add_light):
    """Bake lights: the city's warm glow from the street side, a little moonless sky."""
    add_light("City", "AREA", at((16.0, -30.0, R + 8.0)), 9000.0, kelvin_rgb(2400), 40.0, rotation=(1.25, 0, 0))
    add_light("Door", "POINT", at((0.3, 1.68, R + 2.35)), 15.0, kelvin_rgb(4000), 0.1)
