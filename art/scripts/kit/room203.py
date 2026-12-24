"""Room 203, the photograph room (07 §4; fiction). Window-local space (roomshell.py).
A photographer's darkroom: a red safelight over the bench (lit, baked), three trays,
an enlarger (the CP42 toggle: it lights at runtime), prints of the building's windows
drying on two lines, a camera on a tripod at the window, a blackout blind half drawn.
Node names (R203_*) are the runtime's only handles."""

from .geometry import COLORS, register_emissive
from .night import kelvin_rgb
from .roomshell import CEIL_Z, FLOOR_Z, H, W, link, shell

PREFIX = "R203"
X0, X1, DEPTH = -2.0, 2.0, 4.0
DOOR = (0.9, 1.7)

COLORS.update({
    "MAT_RoomWall": (0x5A, 0x58, 0x56, 0.9), "MAT_RoomFloor": (0x3A, 0x38, 0x36, 0.7),
    "MAT_RoomCeil": (0xB8, 0xB6, 0xB2, 0.9), "MAT_RoomTrim": (0xA8, 0xA4, 0x9C, 0.6),
    "MAT_RoomDoor": (0x3A, 0x36, 0x32, 0.6), "MAT_RoomWood": (0x5A, 0x46, 0x36, 0.55),
    "MAT_RoomDark": (0x1E, 0x1E, 0x20, 0.6), "MAT_Tray": (0xD8, 0xD8, 0xD2, 0.3),
    "MAT_Chem": (0x2A, 0x2A, 0x24, 0.05), "MAT_Print": (0xE6, 0xE4, 0xDE, 0.6),
    "MAT_PrintDark": (0x30, 0x30, 0x34, 0.6), "MAT_Line": (0x9A, 0x94, 0x88, 0.8),
    "MAT_Peg": (0xB8, 0x9A, 0x70, 0.7), "MAT_Steel": (0x60, 0x64, 0x68, 0.4),
    "MAT_Blind": (0x16, 0x16, 0x18, 0.95), "MAT_Binder": (0x3A, 0x30, 0x52, 0.7),
    "MAT_RedInk": (0xA0, 0x26, 0x20, 0.6), "MAT_Rug": (0x2E, 0x2C, 0x2A, 1.0),
    "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05),
})
register_emissive("MAT_Safelight", (1.0, 0.06, 0.02), 4.0)

F = FLOOR_Z
BENCH = F + 0.9
SAFE = (-1.0, 3.9, F + 1.95)


def bench(kit):
    wood, dark = f"{PREFIX}_Bench|MAT_RoomWood", f"{PREFIX}_Dark|MAT_RoomDark"
    kit.box(wood, X0, 0.6, 3.4, DEPTH, BENCH - 0.05, BENCH)
    kit.box(dark, X0, 0.6, 3.45, DEPTH, F, BENCH - 0.05)  # the cupboards under it
    # Three trays: developer, stop, fix. The developer tray holds a print (the link).
    trays, chem = f"{PREFIX}_Trays|MAT_Tray", f"{PREFIX}_Chem|MAT_Chem"
    for x in (-1.85, -1.35, -0.85):
        kit.box(trays, x, x + 0.42, 3.48, 3.84, BENCH, BENCH + 0.012)
        for a, b, c, d in ((x, x + 0.42, 3.48, 3.5), (x, x + 0.42, 3.82, 3.84), (x, x + 0.02, 3.5, 3.82), (x + 0.4, x + 0.42, 3.5, 3.82)):
            kit.box(trays, a, b, c, d, BENCH, BENCH + 0.05)
        kit.box(chem, x + 0.02, x + 0.4, 3.5, 3.82, BENCH + 0.012, BENCH + 0.035)
    kit.box(f"{PREFIX}_TrayPrint|MAT_Print", -1.77, -1.51, 3.56, 3.76, BENCH + 0.036, BENCH + 0.038)
    kit.box(f"{PREFIX}_TrayImage|MAT_PrintDark", -1.75, -1.53, 3.58, 3.74, BENCH + 0.038, BENCH + 0.039)
    # The enlarger at the bench's end: baseboard, column, the head (the toggle).
    kit.box(f"{PREFIX}_EnlargerBase|MAT_RoomWood", -0.3, 0.4, 3.45, 3.95, BENCH, BENCH + 0.03)
    kit.box(f"{PREFIX}_EnlargerBase|MAT_RoomWood", 0.0, 0.08, 3.85, 3.93, BENCH, F + 1.8)
    kit.box(f"{PREFIX}_Enlarger|MAT_Steel", -0.16, 0.22, 3.55, 3.88, F + 1.45, F + 1.66)
    kit.box(f"{PREFIX}_Enlarger|MAT_Steel", -0.02, 0.08, 3.62, 3.72, F + 1.32, F + 1.45)  # lens
    kit.box(f"{PREFIX}_Safelight|MAT_Safelight", SAFE[0] - 0.12, SAFE[0] + 0.12, DEPTH - 0.1, DEPTH, SAFE[2] - 0.08, SAFE[2] + 0.08)
    board, mark = f"{PREFIX}_Contact|MAT_Print", f"{PREFIX}_ContactMark|MAT_RedInk"
    kit.box(board, -0.65, -0.3, DEPTH - 0.004, DEPTH, F + 1.25, F + 1.55)
    for r in range(4):
        for c in range(4):
            x, z = -0.63 + c * 0.083, F + 1.27 + r * 0.07
            kit.box(f"{PREFIX}_ContactFrames|MAT_PrintDark", x, x + 0.07, DEPTH - 0.005, DEPTH - 0.004, z, z + 0.055)
    kit.box(mark, -0.47, -0.37, DEPTH - 0.006, DEPTH - 0.005, F + 1.4, F + 1.475)


def lines(kit):
    """Two drying lines across the room, prints of the building's windows pegged on."""
    line, prints = f"{PREFIX}_Lines|MAT_Line", f"{PREFIX}_Prints|MAT_PrintDark"
    pegs, borders = f"{PREFIX}_Pegs|MAT_Peg", f"{PREFIX}_PrintBorders|MAT_Print"
    z = CEIL_Z - 0.6
    for y in (1.7, 2.5):
        kit.box(line, X0, X1, y - 0.004, y + 0.004, z - 0.004, z + 0.004)
        for i in range(7):
            x = -1.7 + i * 0.5 + (0.06 if y > 2 else 0.0)
            kit.box(borders, x, x + 0.2, y - 0.002, y + 0.002, z - 0.27, z - 0.01)
            kit.box(prints, x + 0.015, x + 0.185, y - 0.003, y + 0.003, z - 0.24, z - 0.04)
            kit.box(pegs, x + 0.08, x + 0.12, y - 0.01, y + 0.01, z - 0.04, z + 0.02)
    # CP46: today's new print at the end of the first line (07 §6 echo), drawn only on
    # the days it is there: fresh white paper, the courtyard dark, one window lit.
    x, y = 1.62, 1.7
    kit.box(f"{PREFIX}_PrintEcho|MAT_Print", x, x + 0.2, y - 0.002, y + 0.002, z - 0.27, z - 0.01)
    kit.box(f"{PREFIX}_PrintEchoImage|MAT_PrintDark", x + 0.015, x + 0.185, y - 0.003, y + 0.003, z - 0.24, z - 0.04)
    kit.box(f"{PREFIX}_PrintEchoWindow|MAT_Print", x + 0.11, x + 0.135, y - 0.0035, y + 0.0035, z - 0.15, z - 0.12)
    kit.box(f"{PREFIX}_PrintEchoPeg|MAT_Peg", x + 0.08, x + 0.12, y - 0.01, y + 0.01, z - 0.04, z + 0.02)


def dress(kit):
    shell(kit, PREFIX, X0, X1, DEPTH, DOOR)
    bench(kit)
    lines(kit)
    # The camera on its tripod, aimed out of the window across the courtyard.
    cam = f"{PREFIX}_Camera|MAT_RoomDark"
    for x, y in ((0.95, 0.75), (1.25, 0.75), (1.1, 1.0)):
        kit.box(f"{PREFIX}_Tripod|MAT_Steel", x - 0.012, x + 0.012, y - 0.012, y + 0.012, F, F + 1.3)
    kit.box(cam, 1.0, 1.2, 0.7, 0.9, F + 1.3, F + 1.42)
    kit.box(cam, 1.06, 1.14, 0.6, 0.7, F + 1.32, F + 1.4)  # the lens, towards the glass
    # Binders of negatives on a shelf on the left wall, by date and floor.
    kit.box(f"{PREFIX}_Shelf|MAT_RoomWood", X0, X0 + 0.28, 0.9, 2.1, F + 1.2, F + 1.23)
    binders = f"{PREFIX}_Negatives|MAT_Binder"
    y = 0.95
    for i in range(14):
        w = 0.05 + (i % 3) * 0.015
        kit.box(binders, X0 + 0.02, X0 + 0.26, y, y + w, F + 1.23, F + 1.53 - (i % 2) * 0.03)
        y += w + 0.012
    kit.box(f"{PREFIX}_Stool|MAT_RoomDark", -1.0, -0.65, 2.85, 3.2, F + 0.6, F + 0.64)
    for x in (-0.98, -0.67):
        for yy in (2.87, 3.18):
            kit.box(f"{PREFIX}_Stool|MAT_RoomDark", x - 0.012, x + 0.012, yy - 0.012, yy + 0.012, F, F + 0.6)
    kit.box(f"{PREFIX}_Rug|MAT_Rug", -0.8, 0.8, 1.3, 2.9, F, F + 0.012)
    kit.box(f"{PREFIX}_Blind|MAT_Blind", -W - 0.05, W + 0.05, 0.1, 0.13, H - 0.75, H + 0.06)


def post(objects):
    link(
        objects,
        parents={
            "R203_TrayImage": "R203_TrayPrint", "R203_Chem": "R203_Trays",
            "R203_EnlargerBase": "R203_Enlarger", "R203_ContactFrames": "R203_Contact",
            "R203_ContactMark": "R203_Contact", "R203_PrintBorders": "R203_Prints",
            "R203_Pegs": "R203_Prints", "R203_Lines": "R203_Prints", "R203_Tripod": "R203_Camera",
            "R203_PrintEchoImage": "R203_PrintEcho", "R203_PrintEchoWindow": "R203_PrintEcho",
            "R203_PrintEchoPeg": "R203_PrintEcho",
        },
        # The enlarger's lamp: a cold white glow and a strong practical light.
        extras={
            "R203_Enlarger": {"on_color": "#eae6dc", "on_light": 0.9},
            # CP46: the echo print, shown only on the days it is there.
            "R203_PrintEcho": {"appears": True},
        },
    )


def lights(bpy, add_light):
    """Bake lights: the red safelight (key) and a little night under the blind."""
    add_light("Safelight", "POINT", (SAFE[0], SAFE[1] - 0.12, SAFE[2]), 30.0, (1.0, 0.08, 0.04), 0.1)
    add_light("Window", "AREA", (0.0, 0.25, -0.3), 18.0, kelvin_rgb(7000), 1.4, rotation=(1.5708, 0, 0))
