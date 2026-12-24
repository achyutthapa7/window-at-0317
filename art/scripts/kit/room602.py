"""Room 602, the sleepless bedroom (07 §4; fiction). Window-local space (roomshell.py).
Cold blue phone glow, an unmade bed, a clock at 03:16, sticky notes counting nights,
a sleep diary on the desk. Node names (R602_*) are the runtime's only handles."""

from .geometry import COLORS, register_emissive
from .night import kelvin_rgb
from .roomshell import CEIL_Z, FLOOR_Z, W, link, shell, to_gltf

PREFIX = "R602"
X0, X1, DEPTH = -2.1, 2.1, 4.4
DOOR = (-1.6, -0.8)

COLORS.update({
    "MAT_RoomWall": (0x7E, 0x88, 0x90, 0.9), "MAT_RoomFloor": (0x5A, 0x48, 0x3A, 0.6),
    "MAT_RoomCeil": (0xD8, 0xDA, 0xDA, 0.9), "MAT_RoomTrim": (0xC8, 0xC8, 0xC2, 0.6),
    "MAT_RoomDoor": (0x4A, 0x44, 0x40, 0.6), "MAT_RoomWood": (0x6E, 0x55, 0x40, 0.55),
    "MAT_Sheet": (0xC9, 0xCE, 0xD4, 0.95), "MAT_Duvet": (0x55, 0x66, 0x7A, 0.95),
    "MAT_RoomDark": (0x2C, 0x2C, 0x30, 0.7), "MAT_Rug": (0x3E, 0x44, 0x52, 1.0),
    "MAT_Note": (0xE6, 0xCF, 0x6A, 0.9), "MAT_Diary": (0x6A, 0x2E, 0x2E, 0.8),
    "MAT_Curtain": (0x8C, 0x96, 0xA4, 0.95), "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5),
    "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05),
})
register_emissive("MAT_PhoneScreen", kelvin_rgb(9000), 6.0)
register_emissive("MAT_ClockFace", (1.0, 0.22, 0.12), 3.0)

NIGHTSTAND_TOP = FLOOR_Z + 0.55
FAN = (0.35, 2.6, CEIL_Z - 0.42)  # CP45: the ceiling fan over the bed's foot (hub centre)
PHONE = (0.09, 4.03, NIGHTSTAND_TOP + 0.02)


def dress(kit):
    shell(kit, PREFIX, X0, X1, DEPTH, DOOR)
    wood, dark = f"{PREFIX}_Wood|MAT_RoomWood", f"{PREFIX}_Dark|MAT_RoomDark"
    f = FLOOR_Z
    # The bed, head against the back wall, unmade: duvet pushed back, one pillow askew.
    kit.box(wood, 0.4, 2.05, 2.3, 4.36, f, f + 0.3)
    kit.box(wood, 0.4, 2.05, 4.3, 4.38, f, f + 1.05)  # headboard
    kit.box(f"{PREFIX}_Sheet|MAT_Sheet", 0.45, 2.0, 2.32, 4.3, f + 0.3, f + 0.5)
    duvet = f"{PREFIX}_Duvet|MAT_Duvet"
    kit.box(duvet, 0.5, 1.95, 2.3, 3.2, f + 0.5, f + 0.57)
    kit.box(duvet, 0.55, 1.9, 3.1, 3.5, f + 0.5, f + 0.7)  # the bunched-up fold
    kit.box(duvet, 1.95, 2.02, 2.4, 3.3, f + 0.15, f + 0.57)  # hanging over the side
    sheet = f"{PREFIX}_Sheet|MAT_Sheet"
    kit.box(sheet, 0.6, 1.15, 3.85, 4.25, f + 0.5, f + 0.64)
    kit.box(sheet, 1.35, 1.85, 3.7, 4.05, f + 0.5, f + 0.62)
    # Nightstand with the phone (screen up) and the clock facing the bed.
    kit.box(wood, -0.1, 0.35, 3.8, 4.32, f, NIGHTSTAND_TOP)
    px, py, pz = PHONE
    kit.box(f"{PREFIX}_Phone|MAT_RoomDark", px - 0.04, px + 0.04, py - 0.08, py + 0.08, pz - 0.02, pz - 0.008)
    kit.box(f"{PREFIX}_PhoneScreen|MAT_PhoneScreen", px - 0.035, px + 0.035, py - 0.075, py + 0.075, pz - 0.008, pz - 0.006)
    kit.box(f"{PREFIX}_Clock|MAT_RoomDark", 0.16, 0.32, 4.12, 4.24, NIGHTSTAND_TOP, NIGHTSTAND_TOP + 0.09)
    kit.box(f"{PREFIX}_ClockFace|MAT_ClockFace", 0.18, 0.3, 4.115, 4.12, NIGHTSTAND_TOP + 0.02, NIGHTSTAND_TOP + 0.07)
    # Desk under the window's left side, the chair pushed out, the sleep diary open.
    top = f + 0.74
    kit.box(wood, -2.05, -1.0, 0.3, 0.9, top - 0.04, top)
    for x in (-2.0, -1.06):
        for y in (0.34, 0.86):
            kit.box(wood, x - 0.02, x + 0.02, y - 0.02, y + 0.02, f, top - 0.04)
    kit.box(dark, -1.8, -1.3, 1.1, 1.55, f + 0.44, f + 0.48)  # chair seat
    kit.box(dark, -1.8, -1.3, 1.5, 1.55, f + 0.48, f + 0.95)
    for x in (-1.78, -1.32):
        for y in (1.12, 1.53):
            kit.box(dark, x - 0.015, x + 0.015, y - 0.015, y + 0.015, f, f + 0.44)
    kit.box(f"{PREFIX}_Diary|MAT_Diary", -1.65, -1.33, 0.45, 0.68, top, top + 0.015)
    kit.box(f"{PREFIX}_DiaryPage|MAT_Sheet", -1.64, -1.34, 0.46, 0.67, top + 0.015, top + 0.02)
    lamp = f"{PREFIX}_DeskLamp|MAT_RoomDark"  # off tonight (a toggle in CP40+)
    kit.cylinder(lamp, -1.85, 0.5, top, top + 0.02, 0.07, 16)
    kit.cylinder(lamp, -1.85, 0.5, top, top + 0.35, 0.01, 8)
    kit.cylinder(lamp, -1.85, 0.55, top + 0.3, top + 0.42, 0.09, 16)
    # Sticky notes on the wall above the desk, counting nights: a ragged grid.
    for i in range(14):
        row, col = divmod(i, 5)
        y = 0.38 + col * 0.11 + (0.02 if row % 2 else 0)
        z = top + 0.35 + row * 0.11
        kit.box(f"{PREFIX}_Notes|MAT_Note", X0, X0 + 0.003, y, y + 0.075, z, z + 0.075)
    # Wardrobe on the left wall, the rug, curtains drawn open.
    kit.box(wood, X0, X0 + 0.6, 2.3, 3.6, f, f + 2.1)
    kit.box(f"{PREFIX}_Rug|MAT_Rug", -0.6, 1.0, 1.0, 2.2, f, f + 0.012)
    curtain = f"{PREFIX}_Curtain|MAT_Curtain"
    for a, b in ((-W - 0.35, -W - 0.05), (W + 0.05, W + 0.35)):
        kit.box(curtain, a, b, 0.12, 0.2, f + 0.05, CEIL_Z - 0.08)
    # CP45: a ceiling fan turning slowly (07 §7): a down-rod, the hub and four blades.
    fx, fy, fz = FAN
    kit.cylinder(f"{PREFIX}_FanRod|MAT_RoomDark", fx, fy, fz + 0.06, CEIL_Z, 0.012, 8)
    fan = f"{PREFIX}_Fan|MAT_RoomDark"
    kit.cylinder(fan, fx, fy, fz - 0.05, fz + 0.06, 0.09, 16)
    for dx0, dx1, dy0, dy1 in ((0.09, 0.62, -0.06, 0.06), (-0.62, -0.09, -0.06, 0.06),
                               (-0.06, 0.06, 0.09, 0.62), (-0.06, 0.06, -0.62, -0.09)):
        kit.box(fan, fx + dx0, fx + dx1, fy + dy0, fy + dy1, fz - 0.012, fz)


def post(objects):
    # CP45: the fan turns about its down-rod: a lap in 8.5 s (07 §7: loops of 8 s or more).
    link(objects, extras={"R602_Fan": {"spin": {"axis": [0, 1, 0], "pivot": to_gltf(*FAN), "rate": 0.74}}})


def lights(bpy, add_light):
    """Bake lights: the phone's cold glow (key) and cool night light through the window."""
    add_light("Phone", "POINT", PHONE[:2] + (PHONE[2] + 0.05,), 3.0, kelvin_rgb(9000), 0.03)
    add_light("Window", "AREA", (0.0, 0.25, 0.0), 30.0, kelvin_rgb(7000), 1.6, rotation=(1.5708, 0, 0))
