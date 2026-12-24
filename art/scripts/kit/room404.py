"""Room 404, the tea living room (07 §4; fiction). Window-local space (roomshell.py).
Mr. Okafor sets two cups every evening. An amber standard lamp (lit, baked) behind
two armchairs either side of a low table, a loud wall clock, a calendar with the 17th
circled, and the sideboard drawer: modelled and baked OPEN, closed at runtime by its
`closed` extra (CP41 toggle). Node names (R404_*) are the runtime's only handles."""

from .geometry import COLORS, register_emissive
from .night import kelvin_rgb
from .roomshell import CEIL_Z, FLOOR_Z, W, link, shell, to_gltf

PREFIX = "R404"
X0, X1, DEPTH = -2.3, 2.3, 4.6
DOOR = (-1.7, -0.9)
OPEN = 0.3  # how far the drawer is pulled out (towards -X) in the bake

COLORS.update({
    "MAT_RoomWall": (0x8A, 0x7E, 0x6C, 0.9), "MAT_RoomFloor": (0x5E, 0x46, 0x34, 0.6),
    "MAT_RoomCeil": (0xD6, 0xD2, 0xC8, 0.9), "MAT_RoomTrim": (0xC4, 0xBC, 0xAC, 0.6),
    "MAT_RoomDoor": (0x50, 0x40, 0x34, 0.6), "MAT_RoomWood": (0x5C, 0x3E, 0x2C, 0.5),
    "MAT_RoomDark": (0x24, 0x22, 0x22, 0.7), "MAT_Armchair": (0x4A, 0x58, 0x46, 0.95),
    "MAT_Cushion": (0x8A, 0x6A, 0x4A, 0.95), "MAT_Cardigan": (0x8E, 0x80, 0x70, 1.0),
    "MAT_Porcelain": (0xE4, 0xE2, 0xDA, 0.25), "MAT_Tea": (0x3A, 0x22, 0x14, 0.1),
    "MAT_Cosy": (0x8A, 0x3C, 0x2C, 1.0), "MAT_LampBase": (0xB8, 0xA8, 0x88, 0.35),
    "MAT_Paper": (0xE2, 0xDC, 0xCC, 0.9), "MAT_RedInk": (0xA8, 0x22, 0x1C, 0.6),
    "MAT_Silver": (0xA8, 0xA8, 0xA4, 0.3), "MAT_Print": (0x8A, 0x78, 0x60, 0.6),
    "MAT_Dial": (0xE6, 0xDE, 0xC8, 0.5), "MAT_Brass": (0xB0, 0x8C, 0x48, 0.35),
    "MAT_Books": (0x6A, 0x4A, 0x3A, 0.8), "MAT_Rug": (0x6A, 0x30, 0x2A, 1.0),
    "MAT_Curtain": (0x5E, 0x34, 0x2C, 0.95), "MAT_Radiator": (0xD2, 0xCC, 0xBC, 0.5),
    "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05),
})
register_emissive("MAT_LampShadeAmber", kelvin_rgb(2200), 2.5)

F = FLOOR_Z
SIDE_TOP = F + 0.85
LAMP = (0.15, 3.05)  # the standard lamp, behind the table between the chairs
SHADE = (F + 1.3, F + 1.58)


def armchair(kit, name, x0, x1, back_low_x):
    """An armchair facing along X; `back_low_x` says which side the back is on."""
    k = f"{PREFIX}_{name}|MAT_Armchair"
    y0, y1 = 1.85, 2.55
    kit.box(k, x0, x1, y0, y1, F, F + 0.42)
    bx = (x0, x0 + 0.16) if back_low_x else (x1 - 0.16, x1)
    kit.box(k, *bx, y0, y1, F + 0.42, F + 0.95)
    for a, b in ((y0, y0 + 0.1), (y1 - 0.1, y1)):
        kit.box(k, x0, x1, a, b, F + 0.42, F + 0.62)


def dress(kit):
    shell(kit, PREFIX, X0, X1, DEPTH, DOOR)
    wood, paper = f"{PREFIX}_Wood|MAT_RoomWood", "MAT_Paper"
    # Two armchairs facing each other across the low table: his (A), and hers (B).
    armchair(kit, "ChairA", -1.25, -0.55, True)
    armchair(kit, "ChairB", 0.55, 1.25, False)
    kit.box(f"{PREFIX}_Cushion|MAT_Cushion", 0.62, 1.05, 1.97, 2.43, F + 0.42, F + 0.52)
    cardigan = f"{PREFIX}_Cardigan|MAT_Cardigan"  # folded over the arm, hanging outside
    kit.box(cardigan, 0.66, 1.0, 2.44, 2.57, F + 0.62, F + 0.65)
    kit.box(cardigan, 0.66, 1.0, 2.55, 2.58, F + 0.36, F + 0.65)
    # The low table with two cups (one drunk, one full), and the teapot in its cosy.
    kit.cylinder(wood, 0.0, 2.2, F + 0.42, F + 0.45, 0.36, 24)
    kit.cylinder(wood, 0.0, 2.2, F, F + 0.42, 0.04, 8)
    kit.cylinder(wood, 0.0, 2.2, F, F + 0.02, 0.2, 16)
    top = F + 0.45
    cups, tea = f"{PREFIX}_Cups|MAT_Porcelain", f"{PREFIX}_Tea|MAT_Tea"
    for cx, cy, level in ((-0.2, 2.1, 0.02), (0.2, 2.32, 0.055)):
        kit.cylinder(cups, cx, cy, top, top + 0.008, 0.075, 16)
        kit.cylinder(cups, cx, cy, top + 0.008, top + 0.068, 0.04, 16)
        kit.cylinder(tea, cx, cy, top + 0.008, top + 0.008 + level, 0.036, 16)
    kit.cylinder(f"{PREFIX}_Teapot|MAT_Cosy", 0.05, 1.98, top, top + 0.17, 0.095, 16)
    # The amber standard lamp: weighted base, brass stem, a wide shade.
    lx, ly = LAMP
    base = f"{PREFIX}_LampBase|MAT_LampBase"
    kit.cylinder(base, lx, ly, F, F + 0.03, 0.16, 20)
    kit.cylinder(base, lx, ly, F + 0.03, SHADE[0] + 0.1, 0.012, 8)
    kit.cylinder(f"{PREFIX}_LampShade|MAT_LampShadeAmber", lx, ly, *SHADE, 0.21, 24)
    # The sideboard on the right wall: the tea tin, the photograph, the drawer.
    kit.box(wood, 1.87, X1, 1.0, 2.5, F, SIDE_TOP)
    drawer = f"{PREFIX}_Drawer|MAT_RoomWood"
    fx = 1.85 - OPEN  # the front, pulled out
    kit.box(drawer, fx, fx + 0.02, 1.35, 2.15, F + 0.62, F + 0.8)
    kit.box(drawer, fx + 0.02, fx + 0.4, 1.37, 2.13, F + 0.63, F + 0.64)
    for a, b in ((1.37, 1.39), (2.11, 2.13)):
        kit.box(drawer, fx + 0.02, fx + 0.4, a, b, F + 0.64, F + 0.77)
    kit.box(drawer, fx + 0.38, fx + 0.4, 1.39, 2.11, F + 0.64, F + 0.77)
    kit.box(f"{PREFIX}_DrawerKnob|MAT_Brass", fx - 0.02, fx, 1.73, 1.77, F + 0.69, F + 0.73)
    kit.box(f"{PREFIX}_KeyTag|{paper}", fx + 0.2, fx + 0.24, 1.82, 1.85, F + 0.64, F + 0.643)
    kit.box(f"{PREFIX}_Key|MAT_Brass", fx + 0.14, fx + 0.2, 1.829, 1.841, F + 0.64, F + 0.645)
    kit.cylinder(f"{PREFIX}_Tin|MAT_Brass", 2.06, 2.25, SIDE_TOP, SIDE_TOP + 0.14, 0.05, 16)
    kit.box(f"{PREFIX}_Photo|MAT_Silver", 2.1, 2.12, 1.42, 1.64, SIDE_TOP, SIDE_TOP + 0.24)
    kit.box(f"{PREFIX}_PhotoPrint|MAT_Print", 2.097, 2.1, 1.45, 1.61, SIDE_TOP + 0.03, SIDE_TOP + 0.21)
    # The wall clock above the sideboard, and the calendar further along.
    kit.box(f"{PREFIX}_Clock|MAT_RoomWood", 2.24, X1, 1.6, 1.9, F + 1.55, F + 1.85)
    kit.box(f"{PREFIX}_ClockDial|MAT_Dial", 2.235, 2.24, 1.63, 1.87, F + 1.58, F + 1.82)
    hands = f"{PREFIX}_ClockHands|MAT_RoomDark"
    kit.box(hands, 2.232, 2.235, 1.745, 1.755, F + 1.7, F + 1.8)
    kit.box(hands, 2.232, 2.235, 1.75, 1.84, F + 1.695, F + 1.705)
    # CP45: the second hand, ticking (a thin red sweep from the centre up).
    kit.box(f"{PREFIX}_ClockSecond|MAT_RedInk", 2.229, 2.231, 1.748, 1.752, F + 1.69, F + 1.81)
    kit.box(f"{PREFIX}_Calendar|{paper}", X1 - 0.004, X1, 2.8, 3.16, F + 1.22, F + 1.74)
    mark = f"{PREFIX}_CalendarMark|MAT_RedInk"  # the 17th, circled
    kit.box(mark, X1 - 0.006, X1 - 0.004, 2.95, 2.995, F + 1.36, F + 1.4)
    for r in range(4):  # the month's rows, faint
        z = F + 1.3 + r * 0.08
        kit.box(f"{PREFIX}_CalendarRows|MAT_Books", X1 - 0.005, X1 - 0.004, 2.83, 3.13, z, z + 0.004)
    # The bookshelf by the window, the rug, heavy curtains half drawn, the radiator.
    kit.box(wood, X0, X0 + 0.32, 0.6, 1.7, F, F + 1.9)
    books = f"{PREFIX}_Books|MAT_Books"
    for shelf in range(4):
        z = F + 0.08 + shelf * 0.46
        y = 0.64
        for i in range(9):
            w = 0.05 + ((i * 7 + shelf * 3) % 5) * 0.012
            h = 0.26 + ((i * 5 + shelf) % 4) * 0.03
            kit.box(books, X0 + 0.33, X0 + 0.55, y, y + w, z, z + h)
            y += w + 0.008
            if y > 1.6:
                break
    kit.box(f"{PREFIX}_Rug|MAT_Rug", -1.2, 1.2, 1.4, 3.0, F, F + 0.012)
    curtain = f"{PREFIX}_Curtain|MAT_Curtain"
    for a, b in ((-W - 0.4, -W + 0.18), (W - 0.1, W + 0.4)):
        kit.box(curtain, a, b, 0.12, 0.22, F + 0.05, CEIL_Z - 0.08)
    kit.box(f"{PREFIX}_Radiator|MAT_Radiator", -0.6, 0.6, 0.1, 0.18, F + 0.15, F + 0.72)


def post(objects):
    link(
        objects,
        parents={
            "R404_Cushion": "R404_ChairB", "R404_Cardigan": "R404_ChairB",
            "R404_Tea": "R404_Cups", "R404_DrawerKnob": "R404_Drawer",
            "R404_KeyTag": "R404_Drawer", "R404_Key": "R404_KeyTag",
            "R404_PhotoPrint": "R404_Photo", "R404_ClockDial": "R404_Clock",
            "R404_ClockHands": "R404_Clock", "R404_ClockSecond": "R404_Clock",
            "R404_CalendarMark": "R404_Calendar",
            "R404_CalendarRows": "R404_Calendar", "R404_LampBase": "R404_LampShade",
        },
        extras={
            "R404_Drawer": {"closed": to_gltf(OPEN, 0, 0)},
            # CP45: the loud clock ticks once a second, about the dial's centre.
            "R404_ClockSecond": {
                "spin": {"axis": [1, 0, 0], "pivot": to_gltf(2.23, 1.75, F + 1.7), "rate": 0.10472, "step": 1.0}
            },
        },
    )
    # The bake light sits inside the closed shade: let it shine through (the shade
    # still glows on its own).
    next(o for o in objects if o.name == "R404_LampShade").visible_shadow = False


def lights(bpy, add_light):
    """Bake lights: the amber standard lamp (key) and the street through the glass."""
    lx, ly = LAMP
    add_light("Lamp", "POINT", (lx, ly, SHADE[0] + 0.12), 70.0, kelvin_rgb(2300), 0.12)
    add_light("Window", "AREA", (0.0, 0.25, 0.0), 30.0, kelvin_rgb(4200), 1.6, rotation=(1.5708, 0, 0))
