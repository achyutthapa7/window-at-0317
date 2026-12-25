"""The stairwell (CP43, 07 §4; fiction). The stair tower's inside, from the street door
to the roof door, in the SPACE_STAIRWELL locator's space: origin at the stair door's
centre on the tower front, interior +Y, z up (exported Y-up, interior -Z, like rooms).

A dog-leg stair round an open well: floor landings at the front (under the narrow
landing windows), half landings at the back. Every floor landing has a door in the
right wall into the building; on the third floor it is 307's. The ground floor holds
the mailbox wall (307's overflowing; the ledge below keeps a key-shaped mark in the
dust, shown once 811's letter is read), a notice board and umbrellas by the door.
Timer lights burn on the landings the exterior shows lit (night.STAIR_LIT_FLOORS);
the third floor's lamp waits for its switch (the CP43 toggle). Node names
(Rstairwell_*) are the runtime's only handles."""

from . import spec as S
from .geometry import COLORS, register_emissive
from .night import STAIR_LIT_FLOORS, kelvin_rgb
from .roomshell import link

PREFIX = "Rstairwell"
WINDOW = False  # no hero window rig: the space is entered through its door
SKY = 1.2
EXPOSURE = 1.0


def _real():
    """CP55: the stairwell's surfaces as real materials (build_room.py swaps them in)."""
    from . import materials as M

    return {
        "MAT_StairPaint": lambda: M.image("grey_plaster_02", 1.6, 0x8E9686, 0.9, "StairPaint", 0.6),
        "MAT_StairDado": lambda: M.image("grey_plaster_02", 1.2, 0x4E5E56, 0.6, "StairDado", 0.4),
        "MAT_StairPeel": lambda: M.image("grey_plaster_02", 0.8, 0xB8B09A, 0.95, "StairPeel", 0.9),
        "MAT_StairConcrete": lambda: M.image("src:Concrete034", 1.5, 0x7A7872, 0.9, "StairConcrete"),
        "MAT_Terrazzo": lambda: M.image("src:Concrete034", 0.5, 0x6E6A62, 0.5, "Terrazzo", 0.5),
        "MAT_RoomDoor": lambda: M.image("natural_walnut_veneer", 1.0, 0x4A3A2E, 0.6, "Door"),
        "MAT_Mat": lambda: M.image("dirty_carpet", 0.6, 0x4A4036, 1.0, "DoorMat"),
        "MAT_Cork": lambda: M.image("brown_leather", 0.4, 0x8A6A48, 0.95, "Cork", 0.5),
    }


REAL_MATERIALS = _real()
OX, OY, OZ = S.SPACE_STAIRWELL
T = 0.2  # wall thickness
XI, YF, YB = 2.1 - T, T, 5.0 - T  # inner half-width, front and back inner faces
G0 = -OZ  # ground floor
FRONT, BACK = 1.4, 3.6  # the flights run between the landing zones
WELL = 0.35  # half-width of the open well
DOOR_Y = (0.45, 1.3)  # landing doors in the right wall
TOP = S.TOP_Z + S.STAIR["extra"] - OZ


def level(n: int) -> float:
    """A floor landing's top (n = 12 is the roof landing)."""
    return S.floor_level(n) - OZ if n <= S.FLOORS else S.ROOF_Z + S.SLAB - OZ


def half(n: int) -> float:
    """The back half landing between floor n and n + 1 (n = 0: the ground floor)."""
    return G0 + (level(1) - G0) / 2 if n == 0 else level(n) + S.FLOOR_H / 2


COLORS.update({
    "MAT_StairPaint": (0x8E, 0x96, 0x86, 0.9), "MAT_StairDado": (0x4E, 0x5E, 0x56, 0.7),
    "MAT_StairPeel": (0xB8, 0xB0, 0x9A, 0.95), "MAT_StairConcrete": (0x7A, 0x78, 0x72, 0.9),
    "MAT_Terrazzo": (0x6E, 0x6A, 0x62, 0.5), "MAT_StairRail": (0x2E, 0x3A, 0x36, 0.5),
    "MAT_RoomDoor": (0x4A, 0x3A, 0x2E, 0.6), "MAT_SteelDoor": (0x50, 0x56, 0x58, 0.5),
    "MAT_Mailbox": (0x6A, 0x70, 0x6E, 0.45), "MAT_Paper": (0xE0, 0xDC, 0xD0, 0.9),
    "MAT_Flyer": (0xC8, 0xA8, 0x6A, 0.9), "MAT_Cork": (0x8A, 0x6A, 0x48, 0.95),
    "MAT_Dust": (0x8C, 0x86, 0x7A, 1.0), "MAT_Clean": (0x4A, 0x3A, 0x2C, 0.5),
    "MAT_Brass": (0xA8, 0x8A, 0x4A, 0.35), "MAT_Mat": (0x4A, 0x40, 0x36, 1.0),
    "MAT_Pencil": (0x2A, 0x2A, 0x2C, 0.7), "MAT_Bucket": (0x5A, 0x60, 0x5C, 0.5),
    "MAT_Umbrella": (0x26, 0x2A, 0x34, 0.8), "MAT_UmbrellaRed": (0x7A, 0x2A, 0x26, 0.8),
    "MAT_Fitting": (0x9A, 0x98, 0x90, 0.5), "MAT_LampGlass": (0xD8, 0xD4, 0xC8, 0.3), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05),
})
register_emissive("MAT_StairBulb", kelvin_rgb(4000), 6.0)
register_emissive("MAT_DoorGap", kelvin_rgb(2400), 3.0)  # CP44: the light under 307's door
LIT = (0, *STAIR_LIT_FLOORS)  # the ground floor's light is always on


def front_wall(kit):
    """The tower front: the street door, then one narrow window above each landing."""
    w = f"{PREFIX}_Walls|MAT_StairPaint"
    kit.box(w, -2.1, -1.0, 0, YF, G0, TOP)
    kit.box(w, 1.0, 2.1, 0, YF, G0, TOP)
    kit.box(w, -1.0, -0.3, 0, YF, G0 + 2.4, TOP)
    kit.box(w, 0.3, 1.0, 0, YF, G0 + 2.4, TOP)
    z = G0 + 2.4
    for n in range(1, S.FLOORS + 1):
        a, b = level(n) + 1.15, level(n) + 2.6
        kit.box(w, -0.3, 0.3, 0, YF, z, a)
        kit.box(f"{PREFIX}_Glass|MAT_HeroGlass", -0.3, 0.3, 0.06, 0.08, a, b)
        z = b
    kit.box(w, -0.3, 0.3, 0, YF, z, TOP)
    # The street door: two leaves with wired-glass panes, a steel push bar.
    door = f"{PREFIX}_Door|MAT_SteelDoor"
    for x0, x1 in ((-1.0, -0.01), (0.01, 1.0)):
        kit.box(door, x0, x1, 0.06, 0.1, G0, G0 + 0.9)
        kit.box(door, x0, x1, 0.06, 0.1, G0 + 2.1, G0 + 2.4)
        kit.box(door, x0, x0 + 0.12, 0.06, 0.1, G0 + 0.9, G0 + 2.1)
        kit.box(door, x1 - 0.12, x1, 0.06, 0.1, G0 + 0.9, G0 + 2.1)
        kit.box(f"{PREFIX}_Glass|MAT_HeroGlass", x0 + 0.12, x1 - 0.12, 0.075, 0.085, G0 + 0.9, G0 + 2.1)
    kit.box(f"{PREFIX}_Rail|MAT_StairRail", -0.9, 0.9, 0.1, 0.14, G0 + 1.0, G0 + 1.05)


def side_walls(kit):
    """Left and back walls whole; the right wall opens onto every floor landing."""
    w = f"{PREFIX}_Walls|MAT_StairPaint"
    kit.box(w, -2.1, -XI, YF, YB, G0, TOP)
    kit.box(w, -2.1, 2.1, YB, 5.0, G0, TOP)
    kit.box(w, XI, 2.1, YF, DOOR_Y[0], G0, TOP)
    kit.box(w, XI, 2.1, DOOR_Y[1], YB, G0, TOP)
    z = G0
    for n in range(1, S.FLOORS + 2):
        kit.box(w, XI, 2.1, *DOOR_Y, z, level(n))
        z = level(n) + 2.1
        mat = "MAT_SteelDoor" if n > S.FLOORS else "MAT_RoomDoor"
        name = {3: "Door307", S.FLOORS + 1: "RoofDoor"}.get(n, "Doors")
        kit.box(f"{PREFIX}_{name}|{mat}", XI - 0.04, XI, DOOR_Y[0] + 0.03, DOOR_Y[1] - 0.03, level(n), z - 0.03)
    kit.box(w, XI, 2.1, *DOOR_Y, z, TOP)
    kit.box(f"{PREFIX}_Walls|MAT_StairPaint", -2.1, 2.1, YF, YB, TOP - 0.2, TOP)  # roof of the tower
    # A darker painted dado on every wall, with the old colour showing through.
    dado = f"{PREFIX}_Dado|MAT_StairDado"
    for n in range(0, S.FLOORS + 2):
        z = G0 if n == 0 else level(n)
        kit.box(dado, -XI, -XI + 0.005, YF, YB, z, z + 1.1)
        kit.box(dado, -XI, XI, YB - 0.005, YB, z, z + 1.1)
    peel = f"{PREFIX}_Peel|MAT_StairPeel"
    for i, n in enumerate((0, 1, 2, 3, 3, 5, 7, 8, 10)):
        z = (G0 if n == 0 else level(n)) + 0.4 + (i % 3) * 0.25
        y = 1.6 + (i * 0.7) % 2.6
        kit.box(peel, -XI, -XI + 0.008, y, y + 0.12 + (i % 2) * 0.1, z, z + 0.08 + (i % 3) * 0.05)


def flight(kit, side, ya, za, yb, zb):
    """Steps, their soffit, the well-side balustrade and the handrail."""
    x0, x1 = (WELL, XI) if side > 0 else (-XI, -WELL)
    n = max(2, round(abs(zb - za) / 0.17))
    rise, run = (zb - za) / n, (yb - ya) / n
    for i in range(n):
        y0, y1 = ya + i * run, ya + (i + 1) * run
        top = za + (i + 1) * rise
        kit.box(f"{PREFIX}_Steps|MAT_StairConcrete", x0, x1, y0, y1, top - rise - 0.12, top)
    cx = (x0 + x1) / 2
    kit.beam(f"{PREFIX}_Steps|MAT_StairConcrete", (cx, ya, za - 0.2), (cx, yb, zb - 0.2), x1 - x0, 0.16)
    edge = WELL + 0.03 if side > 0 else -WELL - 0.03
    kit.beam(f"{PREFIX}_Walls|MAT_StairPaint", (edge, ya, za + 0.35), (edge, yb, zb + 0.35), 0.06, 1.3)
    kit.beam(f"{PREFIX}_Rail|MAT_StairRail", (edge, ya, za + 1.02), (edge, yb, zb + 1.02), 0.07, 0.05)


def stairs(kit):
    kit.box(f"{PREFIX}_Floor|MAT_Terrazzo", -XI, XI, YF, YB, G0 - 0.1, G0)
    for n in range(0, S.FLOORS + 1):
        lo = G0 if n == 0 else level(n)
        flight(kit, +1, FRONT, lo, BACK, half(n))
        flight(kit, -1, BACK, half(n), FRONT, level(n + 1))
        kit.box(f"{PREFIX}_Floor|MAT_Terrazzo", -XI, XI, BACK, YB, half(n) - 0.25, half(n))
        f = level(n + 1)
        kit.box(f"{PREFIX}_Floor|MAT_Terrazzo", -XI, XI, YF, FRONT, f - 0.25, f)
        # Rails across the well at both landings' edges.
        kit.box(f"{PREFIX}_Rail|MAT_StairRail", -WELL, WELL, FRONT - 0.04, FRONT, f + 0.98, f + 1.03)
        kit.box(f"{PREFIX}_Rail|MAT_StairRail", -WELL, WELL, BACK, BACK + 0.04, half(n) + 0.98, half(n) + 1.03)
        # The landing light under the next slab: lit where the exterior shows it lit.
        bulb = "Lamp3|MAT_LampGlass" if n == 3 else ("Bulbs|MAT_StairBulb" if n in LIT else "Fittings|MAT_Fitting")
        z = level(n + 1) - 0.25
        kit.cylinder(f"{PREFIX}_{bulb}", 0.9, 0.8, z - 0.1, z, 0.09, 12)


def mailboxes(kit):
    """The mailbox wall on the left, 307's stuffed with years of flyers; the ledge."""
    body, x = f"{PREFIX}_Mailboxes|MAT_Mailbox", -XI
    kit.box(body, x, x + 0.28, 1.55, 3.35, G0 + 0.95, G0 + 1.95)
    names = f"{PREFIX}_Names|MAT_Paper"
    for r in range(5):
        for c in range(6):
            y, z = 1.58 + c * 0.295, G0 + 0.98 + r * 0.195
            key = f"{PREFIX}_Mailbox307|MAT_Mailbox" if (r, c) == (3, 2) else body
            kit.box(key, x + 0.28, x + 0.3, y, y + 0.27, z, z + 0.17)
            kit.box(key, x + 0.3, x + 0.305, y + 0.04, y + 0.23, z + 0.12, z + 0.135)  # the slot
            if (r, c) != (3, 2):
                kit.box(names, x + 0.3, x + 0.303, y + 0.08, y + 0.19, z + 0.03, z + 0.07)
    y, z = 1.58 + 2 * 0.295, G0 + 0.98 + 3 * 0.195
    flyers = f"{PREFIX}_Flyers|MAT_Flyer"
    for i, (dy, dz) in enumerate(((0.05, 0.14), (0.1, 0.15), (0.16, 0.135), (0.2, 0.15))):
        kit.box(flyers, x + 0.28, x + 0.42 + (i % 2) * 0.06, y + dy, y + dy + 0.05, z + dz - 0.01, z + dz + 0.003)
    pile = f"{PREFIX}_FlyerPile|MAT_Flyer"
    for i in range(7):
        a = (i * 0.37) % 0.5
        kit.box(pile, x + 0.02 + a * 0.3, x + 0.3 + a * 0.2, y - 0.1 + i * 0.03, y + 0.18 + i * 0.03, G0 + i * 0.006, G0 + 0.006 + i * 0.006)
    # The ledge below, grey with dust; the clean key-shaped mark (shown by state).
    kit.box(f"{PREFIX}_Ledge|MAT_RoomDoor", x, x + 0.34, 1.5, 3.4, G0 + 0.82, G0 + 0.86)
    kit.box(f"{PREFIX}_Dust|MAT_Dust", x + 0.005, x + 0.335, 1.505, 3.395, G0 + 0.86, G0 + 0.862)
    mark, ky, kz = f"{PREFIX}_KeyMark|MAT_Clean", y + 0.05, G0 + 0.862
    kit.cylinder(mark, x + 0.2, ky, kz, kz + 0.002, 0.03, 14)
    kit.box(mark, x + 0.195, x + 0.205, ky + 0.03, ky + 0.13, kz, kz + 0.002)
    for dy in (0.1, 0.12):
        kit.box(mark, x + 0.18, x + 0.195, ky + dy, ky + dy + 0.008, kz, kz + 0.002)


def ground_things(kit):
    """The notice board, the umbrellas by the door."""
    x = -XI
    kit.box(f"{PREFIX}_Notice|MAT_Cork", x, x + 0.02, 3.55, 4.45, G0 + 1.0, G0 + 1.7)
    paper = f"{PREFIX}_NoticePapers|MAT_Paper"
    for y, z, w, h in ((3.62, 1.35, 0.2, 0.28), (3.9, 1.1, 0.24, 0.3), (4.18, 1.3, 0.2, 0.25), (3.95, 1.45, 0.16, 0.12)):
        kit.box(paper, x + 0.02, x + 0.024, y, y + w, G0 + z, G0 + z + h)
    bucket = f"{PREFIX}_Umbrellas|MAT_Bucket"
    kit.cylinder(bucket, 1.45, 0.45, G0, G0 + 0.45, 0.14, 14)
    for i, (dx, dy) in enumerate(((-0.05, -0.03), (0.04, 0.02), (0.0, 0.06))):
        mat = "MAT_UmbrellaRed" if i == 1 else "MAT_Umbrella"
        kit.cylinder(f"{PREFIX}_UmbrellaTops|{mat}", 1.45 + dx, 0.45 + dy, G0 + 0.3, G0 + 0.85 + i * 0.05, 0.035, 8)
        kit.cylinder(f"{PREFIX}_UmbrellaTops|MAT_StairRail", 1.45 + dx, 0.45 + dy, G0 + 0.85 + i * 0.05, G0 + 0.95 + i * 0.05, 0.012, 6)


def third_floor(kit):
    """307's door: a brass number plate and a clean mat; the switch; tallies on the wall."""
    f, x = level(3), XI
    kit.box(f"{PREFIX}_Plate307|MAT_Brass", x - 0.05, x - 0.04, 0.8, 0.95, f + 1.55, f + 1.63)
    kit.box(f"{PREFIX}_Mat307|MAT_Mat", x - 0.6, x - 0.05, DOOR_Y[0] + 0.05, DOOR_Y[1] - 0.05, f, f + 0.015)
    kit.box(f"{PREFIX}_Switch|MAT_Fitting", x - 0.02, x, 1.34, 1.42, f + 1.05, f + 1.15)
    # CP44: the light under 307's door, a warm line on the mat (drawn once "shown").
    gap = f"{PREFIX}_DoorGap307|MAT_DoorGap"
    kit.box(gap, x - 0.14, x - 0.04, DOOR_Y[0] + 0.08, DOOR_Y[1] - 0.08, f + 0.015, f + 0.017)
    # Graffiti tallies on the front wall by the window, in fives (four and a stroke).
    tally, y = f"{PREFIX}_Tallies|MAT_Pencil", YF + 0.002
    for g in range(6):
        gx, gz = -1.75 + (g % 3) * 0.32, f + 1.35 - (g // 3) * 0.3
        for i in range(4):
            kit.box(tally, gx + i * 0.04, gx + i * 0.04 + 0.008, YF, y, gz, gz + 0.16)
        kit.beam(tally, (gx - 0.03, y, gz + 0.02), (gx + 0.15, y, gz + 0.14), 0.009, 0.003, up=(0, 1, 0))


def dress(kit):
    front_wall(kit)
    side_walls(kit)
    stairs(kit)
    mailboxes(kit)
    ground_things(kit)
    third_floor(kit)


def post(objects):
    link(
        objects,
        parents={"Rstairwell_Flyers": "Rstairwell_Mailbox307", "Rstairwell_FlyerPile": "Rstairwell_Mailbox307",
                 "Rstairwell_Plate307": "Rstairwell_Door307", "Rstairwell_Mat307": "Rstairwell_Door307",
                 "Rstairwell_DoorGap307": "Rstairwell_Door307",
                 "Rstairwell_UmbrellaTops": "Rstairwell_Umbrellas",
                 "Rstairwell_NoticePapers": "Rstairwell_Notice", "Rstairwell_Names": "Rstairwell_Mailboxes"},
        extras={
            # The third floor's timer light, switched on by the CP43 toggle.
            "Rstairwell_Lamp3": {"on_color": "#ffd9a8", "on_light": 1.1},
            # A clean key shape in the dust: shown only once its state is "shown".
            "Rstairwell_KeyMark": {"appears": True},
            # CP44: the light under 307's door, once the key tag is found.
            "Rstairwell_DoorGap307": {"appears": True},
        },
    )


def lights(bpy, add_light):
    """Bake lights: the timer lights that are on, and the street through the door."""
    for n in LIT:
        z = level(n + 1) - 0.45
        add_light(f"Landing{n}", "POINT", (0.9, 0.8, z), 120.0 if n == 0 else 80.0, kelvin_rgb(4000), 0.1)
    add_light("Street", "AREA", (0.0, 0.3, G0 + 1.4), 40.0, kelvin_rgb(3000), 1.6, rotation=(1.5708, 0, 0))
    # The city's glow through the third floor's window: 307's landing, before the switch.
    add_light("City3", "AREA", (0.0, 0.3, level(3) + 1.9), 10.0, kelvin_rgb(3200), 0.5, rotation=(1.5708, 0, 0))
