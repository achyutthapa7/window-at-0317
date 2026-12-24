"""Room 811, the study with letters (07 §4; fiction). Window-local space (roomshell.py).
A retired postman's study: a desk with a green banker's lamp (off in the bake; the CP41
toggle lights it at runtime), bundles of returned letters, a ledger, a sorting case of
pigeonholes from the old depot, a district map with pins, his bag and cap by the
door, and paper everywhere. Node names (R811_*) are the runtime's only handles."""

from .geometry import COLORS
from .night import kelvin_rgb
from .roomshell import FLOOR_Z, H, W, link, shell

PREFIX = "R811"
X0, X1, DEPTH = -2.0, 2.0, 4.2
DOOR = (0.9, 1.7)

COLORS.update({
    "MAT_RoomWall": (0x6E, 0x76, 0x6E, 0.9), "MAT_RoomFloor": (0x4E, 0x3E, 0x32, 0.6),
    "MAT_RoomCeil": (0xCC, 0xCC, 0xC4, 0.9), "MAT_RoomTrim": (0xB8, 0xB4, 0xA8, 0.6),
    "MAT_RoomDoor": (0x44, 0x3C, 0x34, 0.6), "MAT_RoomWood": (0x4A, 0x34, 0x26, 0.5),
    "MAT_RoomDark": (0x26, 0x26, 0x28, 0.7), "MAT_Brass": (0xB0, 0x8C, 0x48, 0.35),
    "MAT_GreenGlass": (0x1E, 0x5A, 0x3A, 0.15), "MAT_Envelope": (0xD8, 0xD0, 0xBC, 0.9),
    "MAT_Cream": (0xEA, 0xE2, 0xCC, 0.85), "MAT_RedInk": (0xA0, 0x26, 0x20, 0.6),
    "MAT_Ledger": (0x2E, 0x3A, 0x52, 0.7), "MAT_Paper": (0xE0, 0xDC, 0xD0, 0.9),
    "MAT_Lens": (0x9C, 0xA8, 0xB0, 0.05), "MAT_Map": (0xC8, 0xBC, 0x98, 0.9),
    "MAT_Canvas": (0x6A, 0x5E, 0x46, 1.0), "MAT_Navy": (0x22, 0x2A, 0x40, 0.8),
    "MAT_Rug": (0x3C, 0x46, 0x3E, 1.0), "MAT_Blind": (0xC4, 0xBC, 0xA8, 0.9),
    "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05),
})

F = FLOOR_Z
TOP = F + 0.76  # desk top


def rnd(i, k):
    """Deterministic jitter in [0, 1) (no randomness in the build)."""
    return ((i * 73 + k * 151) % 97) / 97


def desk(kit, wood):
    kit.box(wood, X0, -1.25, 0.45, 2.05, TOP - 0.04, TOP)
    kit.box(wood, X0, -1.3, 1.45, 2.0, F, TOP - 0.04)  # drawer pedestal
    for y in (0.5, 2.0):
        kit.box(wood, -1.32, -1.27, y - 0.025, y + 0.025, F, TOP - 0.04)
    dark = f"{PREFIX}_Chair|MAT_RoomDark"  # pushed back, facing the desk
    kit.box(dark, -1.15, -0.7, 1.0, 1.45, F + 0.44, F + 0.48)
    kit.box(dark, -0.75, -0.7, 1.0, 1.45, F + 0.48, F + 0.95)
    for x in (-1.13, -0.72):
        for y in (1.02, 1.43):
            kit.box(dark, x - 0.015, x + 0.015, y - 0.015, y + 0.015, F, F + 0.44)
    # The banker's lamp: brass base and stem, the long green shade (the toggle).
    kit.box(f"{PREFIX}_LampBase|MAT_Brass", -1.84, -1.66, 1.66, 1.84, TOP, TOP + 0.025)
    kit.cylinder(f"{PREFIX}_LampBase|MAT_Brass", -1.75, 1.75, TOP, TOP + 0.3, 0.008, 8)
    kit.box(f"{PREFIX}_LampShade|MAT_GreenGlass", -1.82, -1.68, 1.6, 1.9, TOP + 0.3, TOP + 0.37)
    # Bundles of returned letters, tied with red bands; the one letter set apart.
    letters, bands = f"{PREFIX}_Letters|MAT_Envelope", f"{PREFIX}_Bands|MAT_RedInk"
    for i in range(6):
        x = -1.95 + (i % 3) * 0.19
        y = 0.52 + (i // 3) * 0.13 + rnd(i, 1) * 0.02
        h = 0.03 + rnd(i, 2) * 0.06
        kit.box(letters, x, x + 0.16, y, y + 0.1, TOP, TOP + h)
        kit.box(bands, x + 0.07, x + 0.085, y - 0.002, y + 0.102, TOP, TOP + h + 0.002)
    kit.box(f"{PREFIX}_Letter307|MAT_Cream", -1.58, -1.4, 1.55, 1.66, TOP, TOP + 0.004)
    kit.box(f"{PREFIX}_Ledger|MAT_Ledger", -1.62, -1.32, 1.12, 1.46, TOP, TOP + 0.018)
    kit.box(f"{PREFIX}_LedgerPage|MAT_Paper", -1.61, -1.33, 1.13, 1.45, TOP + 0.018, TOP + 0.022)
    kit.cylinder(f"{PREFIX}_Magnifier|MAT_Brass", -1.42, 0.88, TOP, TOP + 0.01, 0.048, 20)
    kit.box(f"{PREFIX}_Magnifier|MAT_Brass", -1.4, -1.3, 0.81, 0.83, TOP, TOP + 0.012)
    kit.cylinder(f"{PREFIX}_Lens|MAT_Lens", -1.42, 0.88, TOP + 0.01, TOP + 0.012, 0.042, 20)


def sorting_case(kit, wood):
    """The pigeonhole case from the depot on its cabinet, left of the door."""
    x0, x1, y0, y1, z0, z1 = -1.7, 0.5, 3.86, 4.2, F + 0.85, F + 1.95
    kit.box(wood, x0, x1, y0, y1, F, z0)
    case = f"{PREFIX}_Case|MAT_RoomWood"
    t = 0.015
    kit.box(case, x0, x1, y1 - 0.03, y1, z0, z1)
    cols, rows = 6, 4
    for c in range(cols + 1):
        x = x0 + c * (x1 - x0) / cols
        kit.box(case, x - t, x + t, y0, y1, z0, z1)
    for r in range(rows + 1):
        z = z0 + r * (z1 - z0) / rows
        kit.box(case, x0, x1, y0, y1, z - t, z + t)
    held, labels = f"{PREFIX}_CaseLetters|MAT_Envelope", f"{PREFIX}_CaseLabels|MAT_Paper"
    for c in range(cols):
        for r in range(rows):
            xa = x0 + c * (x1 - x0) / cols
            za = z0 + r * (z1 - z0) / rows
            kit.box(labels, xa + 0.08, xa + 0.28, y0 - 0.004, y0, za + 0.02, za + 0.045)
            n = (c * 5 + r * 3) % 7
            if n < 3:  # a few holes still hold letters
                kit.box(held, xa + 0.04, xa + 0.32, y0 + 0.04, y1 - 0.05, za + t, za + t + 0.01 * (n + 1))


def dress(kit):
    shell(kit, PREFIX, X0, X1, DEPTH, DOOR)
    wood = f"{PREFIX}_Wood|MAT_RoomWood"
    desk(kit, wood)
    sorting_case(kit, wood)
    # The district map on the right wall; red pins, most of them on this building.
    kit.box(f"{PREFIX}_Map|MAT_Map", X1 - 0.004, X1, 0.8, 2.0, F + 1.15, F + 1.95)
    pins = f"{PREFIX}_Pins|MAT_RedInk"
    for i in range(22):
        near = i < 12
        y = (1.32 + rnd(i, 3) * 0.12) if near else (0.85 + rnd(i, 4) * 1.1)
        z = (F + 1.5 + rnd(i, 5) * 0.12) if near else (F + 1.2 + rnd(i, 6) * 0.7)
        kit.box(pins, X1 - 0.012, X1 - 0.004, y, y + 0.012, z, z + 0.012)
    # His bag and cap on the hook by the door.
    bag = f"{PREFIX}_Bag|MAT_Canvas"
    kit.box(bag, 1.84, 1.98, 2.62, 2.98, F + 0.75, F + 1.2)
    for a, b in ((2.66, 2.7), (2.9, 2.94)):
        kit.box(bag, 1.95, 1.97, a, b, F + 1.2, F + 1.52)
    kit.box(f"{PREFIX}_Hook|MAT_Brass", 1.94, X1, 2.78, 2.82, F + 1.5, F + 1.54)
    kit.box(f"{PREFIX}_Cap|MAT_Navy", 1.86, 1.99, 2.68, 2.92, F + 1.55, F + 1.65)
    kit.box(f"{PREFIX}_Cap|MAT_Navy", 1.8, 1.86, 2.72, 2.88, F + 1.55, F + 1.57)
    # Paper everywhere: stacks along the walls and loose sheets on the floor.
    paper = f"{PREFIX}_Paper|MAT_Paper"
    for i, (x, y) in enumerate(((-1.95, 2.3), (-1.95, 2.65), (-1.6, 2.45), (0.7, 3.5), (1.5, 0.4), (1.55, 1.9))):
        h = 0.15 + rnd(i, 7) * 0.4
        kit.box(paper, x, x + 0.3, y, y + 0.22, F, F + h)
    for i in range(9):
        x = -0.6 + rnd(i, 8) * 1.8
        y = 1.6 + rnd(i, 9) * 1.8
        kit.box(paper, x, x + 0.21, y, y + 0.297, F + 0.012, F + 0.014)
    kit.box(f"{PREFIX}_Rug|MAT_Rug", -0.9, 1.1, 1.5, 3.4, F, F + 0.012)
    kit.box(f"{PREFIX}_Blind|MAT_Blind", -W - 0.05, W + 0.05, 0.1, 0.13, H - 0.3, H + 0.06)


def post(objects):
    link(
        objects,
        parents={
            "R811_LampBase": "R811_LampShade", "R811_Bands": "R811_Letters",
            "R811_LedgerPage": "R811_Ledger", "R811_Lens": "R811_Magnifier",
            "R811_CaseLetters": "R811_Case", "R811_CaseLabels": "R811_Case",
            "R811_Pins": "R811_Map", "R811_Cap": "R811_Bag", "R811_Hook": "R811_Bag",
        },
        # The shade glows its own green when lit, with a warm bulb under it.
        extras={"R811_LampShade": {"on_color": "#5fbf7a", "on_light": 1.2}},
    )


def lights(bpy, add_light):
    """Bake lights: only the cold night through the window (the lamp is off)."""
    add_light("Window", "AREA", (0.0, 0.25, 0.0), 55.0, kelvin_rgb(7000), 1.6, rotation=(1.5708, 0, 0))
    add_light("Sky", "AREA", (0.0, 0.3, 0.9), 10.0, kelvin_rgb(9000), 1.2, rotation=(1.2, 0, 0))
