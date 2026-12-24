"""Room 905, the radio room (07 §4; fiction). Window-local space (roomshell.py).
A dark room on the ninth floor: an old shortwave set on a desk against the right wall,
its dial dark until it is tuned (the CP42 toggle lights it at runtime), headphones,
a logbook and a notepad of numbers, cards from distant stations on the wall, an
aerial wire along the ceiling out of the window. Node names (R905_*) are the
runtime's only handles."""

from .geometry import COLORS
from .night import kelvin_rgb
from .roomshell import CEIL_Z, FLOOR_Z, W, link, shell

PREFIX = "R905"
X0, X1, DEPTH = -1.9, 1.9, 4.0
DOOR = (0.4, 1.2)

COLORS.update({
    "MAT_RoomWall": (0x4E, 0x52, 0x5A, 0.9), "MAT_RoomFloor": (0x40, 0x34, 0x2C, 0.6),
    "MAT_RoomCeil": (0xB4, 0xB4, 0xB0, 0.9), "MAT_RoomTrim": (0xA0, 0x9C, 0x94, 0.6),
    "MAT_RoomDoor": (0x3C, 0x36, 0x30, 0.6), "MAT_RoomWood": (0x52, 0x3C, 0x2C, 0.5),
    "MAT_RoomDark": (0x22, 0x22, 0x24, 0.7), "MAT_Bakelite": (0x3A, 0x2A, 0x1E, 0.35),
    "MAT_DialGlass": (0xC8, 0xB8, 0x90, 0.2), "MAT_Grille": (0x2A, 0x26, 0x22, 0.8),
    "MAT_Steel": (0x70, 0x72, 0x74, 0.4), "MAT_Wire": (0x30, 0x2C, 0x28, 0.6),
    "MAT_Card": (0xD6, 0xCC, 0xB2, 0.85), "MAT_CardBlue": (0x6A, 0x86, 0xA8, 0.85),
    "MAT_CardRed": (0xA8, 0x5A, 0x4A, 0.85), "MAT_Ledger": (0x44, 0x30, 0x24, 0.7),
    "MAT_Paper": (0xE0, 0xDC, 0xD0, 0.9), "MAT_Valve": (0x8A, 0x90, 0x92, 0.1),
    "MAT_Rug": (0x40, 0x36, 0x3A, 1.0), "MAT_Curtain": (0x3E, 0x44, 0x50, 0.95),
    "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05),
})

F = FLOOR_Z
TOP = F + 0.75


def radio(kit):
    wood = f"{PREFIX}_Wood|MAT_RoomWood"
    kit.box(wood, 1.25, X1, 0.9, 2.7, TOP - 0.04, TOP)
    for y in (0.95, 2.65):
        kit.box(wood, 1.27, 1.31, y - 0.02, y + 0.02, F, TOP - 0.04)
    kit.box(wood, 1.6, X1, 0.95, 2.65, F, F + 0.05)
    # The set: a wooden cabinet facing -X, the dial window (the toggle) and knobs.
    kit.box(f"{PREFIX}_Set|MAT_Bakelite", 1.45, 1.88, 1.25, 2.15, TOP, TOP + 0.34)
    kit.box(f"{PREFIX}_SetGrille|MAT_Grille", 1.445, 1.45, 1.3, 1.55, TOP + 0.05, TOP + 0.28)
    kit.box(f"{PREFIX}_Dial|MAT_DialGlass", 1.444, 1.45, 1.6, 2.1, TOP + 0.19, TOP + 0.29)
    kit.box(f"{PREFIX}_Needle|MAT_RoomDark", 1.442, 1.444, 1.84, 1.848, TOP + 0.19, TOP + 0.29)
    knobs = f"{PREFIX}_Knobs|MAT_RoomDark"
    for y in (1.68, 1.85, 2.02):
        kit.box(knobs, 1.41, 1.445, y - 0.03, y + 0.03, TOP + 0.06, TOP + 0.12)
    kit.cylinder(f"{PREFIX}_Valves|MAT_Valve", 1.7, 1.4, TOP + 0.34, TOP + 0.42, 0.02, 10)
    kit.cylinder(f"{PREFIX}_Valves|MAT_Valve", 1.7, 1.5, TOP + 0.34, TOP + 0.44, 0.022, 10)
    kit.cylinder(f"{PREFIX}_Valves|MAT_Valve", 1.72, 1.62, TOP + 0.34, TOP + 0.41, 0.018, 10)
    # Headphones, the logbook and the notepad of numbers.
    hp = f"{PREFIX}_Headphones|MAT_RoomDark"
    kit.box(hp, 1.3, 1.42, 2.25, 2.33, TOP, TOP + 0.05)
    kit.box(hp, 1.3, 1.42, 2.5, 2.58, TOP, TOP + 0.05)
    kit.box(hp, 1.35, 1.37, 2.3, 2.53, TOP + 0.05, TOP + 0.12)
    kit.box(f"{PREFIX}_Log|MAT_Ledger", 1.3, 1.44, 0.98, 1.22, TOP, TOP + 0.025)
    kit.box(f"{PREFIX}_Pad|MAT_Paper", 1.28, 1.42, 1.0, 1.18, TOP + 0.025, TOP + 0.03)
    # The aerial: along the ceiling from the window, down the wall to the set.
    wire = f"{PREFIX}_Wire|MAT_Wire"
    kit.box(wire, 1.62, 1.63, 0.06, 2.0, CEIL_Z - 0.06, CEIL_Z - 0.05)
    kit.box(wire, 1.62, 1.63, 1.99, 2.0, TOP + 0.34, CEIL_Z - 0.05)
    kit.box(wire, W - 0.02, 1.63, 0.06, 0.07, CEIL_Z - 0.06, CEIL_Z - 0.05)
    # Cards from distant stations, pinned above the desk.
    for i in range(18):
        r, c = divmod(i, 6)
        y, z = 1.0 + c * 0.27 + (0.03 if r % 2 else 0), F + 1.25 + r * 0.2
        mat = ("MAT_Card", "MAT_CardBlue", "MAT_Card", "MAT_CardRed")[(i * 5) % 4]
        kit.box(f"{PREFIX}_Cards{mat[8:]}|{mat}", X1 - 0.004, X1, y, y + 0.2, z, z + 0.14)


def dress(kit):
    shell(kit, PREFIX, X0, X1, DEPTH, DOOR)
    radio(kit)
    dark = f"{PREFIX}_Chair|MAT_RoomDark"  # facing the set
    kit.box(dark, 0.7, 1.15, 1.5, 1.95, F + 0.44, F + 0.48)
    kit.box(dark, 0.7, 0.75, 1.5, 1.95, F + 0.48, F + 0.95)
    for x in (0.72, 1.13):
        for y in (1.52, 1.93):
            kit.box(dark, x - 0.015, x + 0.015, y - 0.015, y + 0.015, F, F + 0.44)
    # A low bookcase of manuals, a narrow bed, the rug, curtains half drawn.
    kit.box(f"{PREFIX}_Wood|MAT_RoomWood", X0, X0 + 0.3, 0.5, 1.6, F, F + 0.9)
    books = f"{PREFIX}_Manuals|MAT_Ledger"
    for shelf in range(2):
        y = 0.55
        for i in range(12):
            w = 0.05 + ((i * 3 + shelf) % 4) * 0.012
            kit.box(books, X0 + 0.31, X0 + 0.5, y, y + w, F + 0.05 + shelf * 0.45, F + 0.33 + shelf * 0.45 - (i % 3) * 0.02)
            y += w + 0.01
    kit.box(f"{PREFIX}_Wood|MAT_RoomWood", X0, X0 + 0.9, 2.2, DEPTH, F, F + 0.4)  # the bed
    kit.box(f"{PREFIX}_Blanket|MAT_Curtain", X0 + 0.02, X0 + 0.88, 2.25, DEPTH - 0.4, F + 0.4, F + 0.52)
    kit.box(f"{PREFIX}_Rug|MAT_Rug", -0.9, 0.9, 1.0, 2.6, F, F + 0.012)
    curtain = f"{PREFIX}_Curtain|MAT_Curtain"
    for a, b in ((-W - 0.35, -W + 0.2), (W - 0.05, W + 0.35)):
        kit.box(curtain, a, b, 0.12, 0.2, F + 0.05, CEIL_Z - 0.08)


def post(objects):
    link(
        objects,
        parents={"R905_Needle": "R905_Dial", "R905_Knobs": "R905_Set", "R905_SetGrille": "R905_Set",
                 "R905_Pad": "R905_Log", "R905_CardsBlue": "R905_Cards", "R905_CardsRed": "R905_Cards"},
        # Tuned, the dial glows amber and lights the desk: the only light in the room.
        extras={"R905_Dial": {"on_color": "#ffad4d", "on_light": 0.7}},
    )


def lights(bpy, add_light):
    """Bake lights: only the night through the window (the set is off at entry)."""
    add_light("Window", "AREA", (0.0, 0.25, 0.0), 45.0, kelvin_rgb(7500), 1.6, rotation=(1.5708, 0, 0))
