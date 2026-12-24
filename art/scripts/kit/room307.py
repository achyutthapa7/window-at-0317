"""Apartment 307, the room at the end of the clue chain (07 §5 step 6; fiction).
Window-local space (roomshell.py). An emptied flat kept for one night a month: dust
sheets over the furniture, two chairs at the window facing the courtyard, a small
table between them with a lamp on a plug-in timer, a cassette recorder, a visitors'
book, and a clean path in the dust from the door to the chairs. The lamp is the
toggle (dark in the bake; "on" gives it a warm glow and the practical light).
Node names (R307_*) are the runtime's only handles."""

from .geometry import COLORS
from .night import kelvin_rgb
from .roomshell import CEIL_Z, FLOOR_Z, W, link, shell

PREFIX = "R307"
X0, X1, DEPTH = -2.1, 2.1, 4.2
DOOR = (-1.6, -0.8)

COLORS.update({
    "MAT_RoomWall": (0x8E, 0x86, 0x78, 0.9), "MAT_RoomFloor": (0x6A, 0x58, 0x46, 0.7),
    "MAT_RoomCeil": (0xD4, 0xD0, 0xC6, 0.9), "MAT_RoomTrim": (0xC0, 0xB8, 0xA8, 0.6),
    "MAT_RoomDoor": (0x4E, 0x40, 0x34, 0.6), "MAT_RoomWood": (0x6A, 0x4C, 0x36, 0.5),
    "MAT_RoomDark": (0x26, 0x24, 0x24, 0.7), "MAT_DustSheet": (0xC8, 0xC2, 0xB4, 1.0),
    "MAT_Dust": (0x8A, 0x7C, 0x6A, 1.0), "MAT_Chair": (0x5A, 0x40, 0x2E, 0.55),
    "MAT_LampBase": (0xB0, 0x9C, 0x7C, 0.35), "MAT_LampShade": (0xDA, 0xC8, 0xA0, 0.9),
    "MAT_Plastic": (0x30, 0x30, 0x32, 0.5), "MAT_Timer": (0xE2, 0xDE, 0xD2, 0.4),
    "MAT_Paper": (0xE2, 0xDC, 0xCC, 0.9), "MAT_Book": (0x3E, 0x4A, 0x5A, 0.8),
    "MAT_Brass": (0xB0, 0x8C, 0x48, 0.35), "MAT_Cup": (0xE4, 0xE2, 0xDA, 0.25),
    "MAT_Curtain": (0x7A, 0x6A, 0x56, 0.95), "MAT_Radiator": (0xD2, 0xCC, 0xBC, 0.5),
    "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05),
})

F = FLOOR_Z
TABLE = (0.0, 0.85)  # the small table between the chairs, just inside the window
TOP = F + 0.62


def chair(kit, x, facing_window=True):
    """A plain wooden chair at the window, its back towards the room."""
    k = f"{PREFIX}_Chairs|MAT_Chair"
    y0, y1 = (0.75, 1.2) if facing_window else (0.5, 0.95)
    kit.box(k, x - 0.21, x + 0.21, y0, y1, F + 0.42, F + 0.46)
    for lx in (x - 0.19, x + 0.17):
        for ly in (y0 + 0.02, y1 - 0.04):
            kit.box(k, lx, lx + 0.03, ly, ly + 0.03, F, F + 0.42)
    kit.box(k, x - 0.21, x + 0.21, y1 - 0.04, y1, F + 0.46, F + 0.95)


def dress(kit):
    shell(kit, PREFIX, X0, X1, DEPTH, DOOR)
    sheet = f"{PREFIX}_Sheets|MAT_DustSheet"
    # Furniture under dust sheets: a sofa on the right wall, a dresser and a stack of
    # boxes at the back, a standing frame (a mirror?) in the far corner.
    kit.box(sheet, 1.35, X1, 1.4, 3.4, F, F + 0.48)
    kit.box(sheet, 1.85, X1, 1.4, 3.4, F + 0.48, F + 0.88)
    kit.box(sheet, 1.3, 1.36, 1.45, 3.35, F + 0.02, F + 0.4)  # the sheet's hanging edge
    kit.box(sheet, 0.0, 1.0, DEPTH - 0.55, DEPTH - 0.02, F, F + 1.05)
    kit.box(sheet, -0.6, -0.05, DEPTH - 0.6, DEPTH - 0.1, F, F + 0.7)
    kit.box(sheet, X0, X0 + 0.5, DEPTH - 0.5, DEPTH - 0.4, F, F + 1.7)
    # Dust over the floor, and the clean path through it from the door to the chairs.
    kit.box(f"{PREFIX}_Dust|MAT_Dust", X0, X1, 0.3, DEPTH, F, F + 0.002)
    path = f"{PREFIX}_Path|MAT_RoomFloor"
    kit.box(path, -1.4, -1.0, 1.3, DEPTH, F + 0.002, F + 0.004)
    kit.box(path, -1.4, 0.4, 1.0, 1.5, F + 0.002, F + 0.004)
    # Two chairs at the window, side by side, looking out at the courtyard.
    chair(kit, -0.55)
    chair(kit, 0.55)
    # The table between them: the lamp, the cassette recorder, the book, two cups.
    tx, ty = TABLE
    wood = f"{PREFIX}_Table|MAT_RoomWood"
    kit.box(wood, tx - 0.22, tx + 0.22, ty - 0.18, ty + 0.18, TOP - 0.03, TOP)
    for lx in (tx - 0.2, tx + 0.17):
        for ly in (ty - 0.16, ty + 0.13):
            kit.box(wood, lx, lx + 0.03, ly, ly + 0.03, F, TOP - 0.03)
    base = f"{PREFIX}_LampBase|MAT_LampBase"
    kit.cylinder(base, tx - 0.12, ty + 0.08, TOP, TOP + 0.02, 0.06, 16)
    kit.cylinder(base, tx - 0.12, ty + 0.08, TOP + 0.02, TOP + 0.3, 0.008, 8)
    kit.cylinder(f"{PREFIX}_LampShade|MAT_LampShade", tx - 0.12, ty + 0.08, TOP + 0.26, TOP + 0.4, 0.1, 20)
    kit.box(f"{PREFIX}_Recorder|MAT_Plastic", tx + 0.02, tx + 0.2, ty - 0.12, ty + 0.0, TOP, TOP + 0.05)
    kit.box(f"{PREFIX}_Cassette|MAT_Paper", tx + 0.06, tx + 0.16, ty - 0.1, ty - 0.03, TOP + 0.05, TOP + 0.056)
    kit.box(f"{PREFIX}_Book|MAT_Book", tx - 0.06, tx + 0.12, ty + 0.03, ty + 0.15, TOP, TOP + 0.025)
    # Under the lamp's base: a folded note (the chain's last link).
    kit.box(f"{PREFIX}_Note|MAT_Paper", tx - 0.2, tx - 0.06, ty - 0.12, ty - 0.02, TOP, TOP + 0.003)
    for cx in (tx - 0.42, tx + 0.42):  # two cups on the floor by the chairs
        kit.cylinder(f"{PREFIX}_Cups|MAT_Cup", cx, ty - 0.25, F, F + 0.07, 0.04, 16)
    # The lamp's lead runs along the skirting to a plug-in timer in the side wall.
    lead = f"{PREFIX}_Lead|MAT_Plastic"
    kit.box(lead, tx - 0.13, tx - 0.11, ty + 0.08, ty + 0.1, F, TOP)
    kit.box(lead, X0 + 0.02, tx - 0.11, ty + 0.08, ty + 0.1, F, F + 0.01)
    kit.box(f"{PREFIX}_Timer|MAT_Timer", X0, X0 + 0.06, ty + 0.03, ty + 0.15, F + 0.25, F + 0.37)
    kit.cylinder(f"{PREFIX}_TimerDial|MAT_Plastic", X0 + 0.065, ty + 0.09, F + 0.3, F + 0.32, 0.04, 16)
    # Curtains pushed right back, the radiator under the window.
    curtain = f"{PREFIX}_Curtain|MAT_Curtain"
    for a, b in ((-W - 0.35, -W + 0.05), (W - 0.05, W + 0.35)):
        kit.box(curtain, a, b, 0.12, 0.22, F + 0.05, CEIL_Z - 0.08)
    kit.box(f"{PREFIX}_Radiator|MAT_Radiator", -0.6, 0.6, 0.1, 0.18, F + 0.15, F + 0.55)


def post(objects):
    link(
        objects,
        parents={
            "R307_LampBase": "R307_LampShade", "R307_Lead": "R307_LampShade",
            "R307_Cassette": "R307_Recorder", "R307_TimerDial": "R307_Timer",
        },
        extras={"R307_LampShade": {"on_color": "#ffc27a", "on_light": 0.9}},
    )


def lights(bpy, add_light):
    """Bake lights: only the night through the glass (the lamp is the toggle)."""
    add_light("Window", "AREA", (0.0, 0.25, 0.0), 50.0, kelvin_rgb(6500), 1.6, rotation=(1.5708, 0, 0))
    add_light("Courtyard", "AREA", (0.0, 0.3, 0.9), 8.0, kelvin_rgb(3600), 1.2, rotation=(1.2, 0, 0))
