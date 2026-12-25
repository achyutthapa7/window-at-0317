"""Room 203, the photograph room (07 §4; fiction), rebuilt as a real room (CP53,
docs/08 §5): a memory room. A photographer's darkroom: a red safelight over the bench
(lit, baked), three trays, an enlarger (the toggle: it lights at runtime), prints of the
building's windows drying on two lines, a camera on a tripod at the window, binders of
negatives, a blackout blind half drawn. Window-local space."""

import math

import bpy
from mathutils import Matrix

from . import assets as A
from . import darkroom as D
from . import living as L
from . import materials as M
from . import props as P
from .furniture import merge_static
from .geometry import COLORS
from .night import kelvin_rgb
from .realshell import shell
from .roomshell import CEIL_Z, FLOOR_Z, H, W, to_gltf

PREFIX = "R203"
BLEND = "room-203-memory-room"
X0, X1, DEPTH = -2.0, 2.0, 4.0
DOOR = (0.9, 1.7)
F = FLOOR_Z
BENCH = F + 0.9
SAFE = (-1.0, DEPTH, F + 1.95)
EXPOSURE = 1.0
SKY = 1.0

COLORS.update({"MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05)})


def palette():
    return {
        "wall": M.image("grey_plaster_02", 2.0, 0x5E5A56, 0.9, "Wall", 0.4),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xB8B6B2, 0.9, "Ceiling", 0.2),
        "floor": M.image("wooden_floor_02", 2.2, 0x3E3630, 0.5, "Floor"),
        "trim": M.flat(0xA8A49C, 0.45, "Trim"), "door": M.flat(0x3A3632, 0.5, "Door"),
        "wood": M.image("oak_veneer_01", 0.9, 0x6A5240, 0.5, "Bench"),
        "dark_wood": M.image("natural_walnut_veneer", 0.9, 0x3A2C22, 0.5, "Walnut"),
        "oak": M.image("oak_veneer_01", 0.9, 0x6A5240, 0.5, "Oak"),
        "paint": M.flat(0x2A2A2C, 0.6, "Cupboards"), "brass": M.metal(0xA88850, 0.35, "Brass"),
        "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"), "black": M.flat(0x1A1A1C, 0.45, "Black"),
        "plastic": M.flat(0xD8D6D0, 0.4, "Plastic"), "steel": M.metal(0x60646A, 0.4, "Steel"),
        "tray": M.flat(0xD8D8D2, 0.3, "Tray"), "chem": M.flat(0x2A2A24, 0.05, "Chem"),
        "print": M.paper(0xE6E4DE), "print_dark": M.flat(0x303034, 0.6, "PrintDark"),
        "line": M.flat(0x9A9488, 0.8, "Line"), "peg": M.image("oak_veneer_01", 0.1, 0xB89A70, 0.7, "Peg"),
        "blind": M.image("rough_linen", 0.5, 0x161618, 0.95, "Blind"), "binder": M.flat(0x3A3052, 0.7, "Binder"),
        "binder2": M.flat(0x2E3E3A, 0.7, "Binder2"), "red": M.flat(0xA02620, 0.6, "RedInk"),
        "rug": M.image("dirty_carpet", 1.2, 0x2E2C2A, 1.0, "Rug"), "amber": M.flat(0x6A3A10, 0.15, "AmberGlass"),
        "safelight": M.emissive(0xFF1006, 4.0, "Safelight"),
    }


def build(b):
    m = palette()
    b.room_prefix = PREFIX
    shell(b, m, X0, X1, DEPTH, DOOR, door_gap=0.0)
    P.radiator(b, m, -0.55, 0.55, 0.23, F + 0.15, F + 0.72)
    bench(b, m)
    lines(b, m)
    walls(b, m)
    merge_static(b)


def bench(b, m):
    """The bench along the back wall: cupboards, three trays, the print in the
    developer, the enlarger at the end, the safelight and the contact sheet above."""
    b.box("Bench", m["wood"], X0, 0.6, 3.4, DEPTH, BENCH - 0.04, BENCH, 0.006)
    b.box("Cupboards", m["paint"], X0, 0.58, 3.46, DEPTH, F + 0.08, BENCH - 0.04, 0.004)
    for k in range(5):
        x = X0 + 0.05 + k * 0.52
        b.box("CupboardDoor", m["paint"], x, x + 0.5, 3.445, 3.46, F + 0.1, BENCH - 0.07, 0.004)
        b.box("CupboardPull", m["chrome"], x + 0.42, x + 0.44, 3.425, 3.445, BENCH - 0.2, BENCH - 0.12, 0.003)
    trays, chems = [], []
    for x in (-1.88, -1.38, -0.88):
        t, c = D.tray(b, m, x, 3.48, BENCH)
        trays += t
        chems.append(c)
    node = b.interactive("interactive_trays", trays)
    for c in chems:
        c.parent = node
        c["keep"] = True
    print_ = b.sheet("TrayPrint", m["print"], -1.8, -1.54, 3.55, 3.75, BENCH + 0.033, rot=0.08, curl=0.002)
    image = b.sheet("TrayImage", m["print_dark"], -1.785, -1.555, 3.565, 3.735, BENCH + 0.0345, rot=0.08, curl=0.002)
    tp = b.interactive("interactive_print_in_tray", print_)
    image.parent = tp
    image["keep"] = True
    parts, head = D.enlarger(b, m, 0.05, 3.62, BENCH)
    node = b.interactive("interactive_enlarger", head)
    for o in parts:
        o.parent = node
        o["keep"] = True
    lamp = b.box("Safelight", m["safelight"], SAFE[0] - 0.12, SAFE[0] + 0.12, DEPTH - 0.09, DEPTH - 0.01, SAFE[2] - 0.08, SAFE[2] + 0.08, 0.01)
    b.interactive("interactive_safelight", lamp)
    b.box("SafelightHousing", m["black"], SAFE[0] - 0.14, SAFE[0] + 0.14, DEPTH - 0.01, DEPTH, SAFE[2] - 0.1, SAFE[2] + 0.1, 0.006)
    board = b.panel("Contact", m["print"], [(-0.65, DEPTH - 0.004, F + 1.25), (-0.3, DEPTH - 0.004, F + 1.25), (-0.3, DEPTH - 0.004, F + 1.55), (-0.65, DEPTH - 0.004, F + 1.55)])
    frames = []
    for r in range(4):
        for c in range(4):
            x, z = -0.63 + c * 0.083, F + 1.27 + r * 0.07
            frames.append(b.box("ContactFrame", m["print_dark"], x, x + 0.07, DEPTH - 0.006, DEPTH - 0.005, z, z + 0.055))
    ring = b.lathe("ContactMark", m["red"], [(0.04, 0.0), (0.046, 0.0), (0.046, 0.002), (0.04, 0.002)], 0, 0, 0, 24)
    ring.data.transform(Matrix.Translation((-0.42, DEPTH - 0.007, F + 1.44)) @ Matrix.Rotation(1.5708, 4, "X"))
    node = b.interactive("interactive_contact_sheet", board)
    for o in frames + [ring]:
        o.parent = node
        o["keep"] = True
    for x, key, h in ((0.35, "amber", 0.24), (0.45, "amber", 0.2), (0.53, "plastic", 0.26)):
        D.bottle(b, m, x, 3.85, BENCH, h=h, key=key)
    # CP61 (D89): the CC0 pieces: a tall metal stool at the bench, two jugs of fixer
    # under it, and steel shelves of supplies on the right wall.
    A.place(b, "metal_stool_01", "R203_Stool", (-0.82, 3.02, F), height=0.66, decimate=0.4)
    for k, (x, t) in enumerate(((0.32, 0.3), (0.5, -0.4))):
        A.place(b, "plastic_bottle_gallon", f"R203_Jug{k}", (x, 3.25, F), turn=t, height=0.27, decimate=0.3)
    A.place(b, "steel_frame_shelves_02", "R203_Shelves", (X1 - 0.27, 2.1, F), turn=-A.DEG * 90, height=1.9)


def lines(b, m):
    """Two drying lines across the room, prints of the building's windows pegged on;
    CP46's echo print at the end of the first line, drawn only on its days."""
    z = CEIL_Z - 0.6
    all_prints, rest, lns = [], [], []
    for y, off in ((1.7, 0.0), (2.5, 0.06)):
        line, prints, others = D.drying_line(b, m, X0, X1 - 0.3, y, z, offset=off)
        lns.append(line)
        all_prints += prints
        rest += others
    node = b.interactive("interactive_prints_on_lines", all_prints)
    for o in rest + lns:
        o.parent = node
        o["keep"] = True
    x, y = 1.62, 1.7
    echo = b.panel("PrintEcho", m["print"], [(x, y, z - 0.27), (x + 0.2, y, z - 0.27), (x + 0.2, y, z - 0.01), (x, y, z - 0.01)])
    img = b.panel("PrintEchoImage", m["print_dark"], [(x + 0.015, y - 0.002, z - 0.24), (x + 0.185, y - 0.002, z - 0.24), (x + 0.185, y - 0.002, z - 0.04), (x + 0.015, y - 0.002, z - 0.04)])
    win = b.panel("PrintEchoWindow", m["print"], [(x + 0.11, y - 0.003, z - 0.15), (x + 0.135, y - 0.003, z - 0.15), (x + 0.135, y - 0.003, z - 0.12), (x + 0.11, y - 0.003, z - 0.12)])
    peg = b.box("PrintEchoPeg", m["peg"], x + 0.085, x + 0.115, y - 0.008, y + 0.008, z - 0.04, z + 0.025, 0.003)
    node = b.interactive("interactive_new_print", echo)
    for o in (img, win, peg):
        o.parent = node
        o["keep"] = True


def walls(b, m):
    """The camera on its tripod at the window, binders of negatives on a shelf, the
    rug, the blackout blind half drawn."""
    legs, cam = D.tripod_camera(b, m, 1.1, 0.85, F)
    gone = {o.as_pointer() for o in cam}  # CP61: a CC0 rangefinder on the tripod's head instead
    b.objects = [o for o in b.objects if o.as_pointer() not in gone]
    for o in cam:
        bpy.data.objects.remove(o, do_unlink=True)
    node = A.place(b, "Camera_01", "interactive_camera", (1.1, 0.85, F + 1.26), height=0.085, col="Interactive",
                   main="body", decimate=0.35)
    for o in legs:
        o.parent = node
        o["keep"] = True
    b.box("Shelf", m["dark_wood"], X0, X0 + 0.28, 0.9, 2.1, F + 1.2, F + 1.23, 0.004)
    binders = L.shelf_of_books(b, m, X0 + 0.01, 0.95, 1.74, F + 1.23, 0.26, ["binder", "binder2"], seed=2, lean_last=True)
    b.interactive("interactive_negatives", binders)
    # CP54: the photo album on the shelf's end, lying open at a page of prints.
    album = [b.box("Album", m["binder"], X0 + 0.02, X0 + 0.27, 1.8, 2.06, F + 1.23, F + 1.27, 0.006)]
    pages = [b.sheet("AlbumPage", m["print"], X0 + 0.04, X0 + 0.25, 1.815, 2.045, F + 1.271 + 0.001 * k, rot=0.02 * k, curl=0.004)
             for k in range(2)]
    node = b.interactive("interactive_photo_album", album)
    for p in pages:
        p.parent = node
        p["keep"] = True
    b.box("Rug", m["rug"], -0.8, 0.8, 1.3, 2.9, F, F + 0.012, 0.005)
    blind = b.curtain("Blind", m["blind"], -W - 0.06, W + 0.06, 0.26, H - 0.75, H + 0.06, folds=1, depth=0.004)
    b.interactive("interactive_blind", blind)
    b.box("BlindRoll", m["black"], -W - 0.08, W + 0.08, 0.23, 0.3, H + 0.06, H + 0.12, 0.02)


def post(b):
    ob = bpy.data.objects
    # The enlarger's lamp: a cold white glow and a strong practical light.
    ob["interactive_enlarger"]["on_color"] = "#eae6dc"
    ob["interactive_enlarger"]["on_light"] = 0.9
    # CP46: the echo print, shown only on the days it is there.
    ob["interactive_new_print"]["appears"] = True
    # CP61 (D89): the realtime key, a little night under the blackout blind.
    b.parent["key_light"] = {"at": to_gltf(0.0, -0.6, -0.2), "color": "#9fb0d0", "intensity": 0.7}


def lights(bpy, add_light):
    """Bake lights: the red safelight (key) and a little night under the blind."""
    add_light("Safelight", "POINT", (SAFE[0], SAFE[1] - 0.15, SAFE[2]), 22.0, (1.0, 0.08, 0.04), 0.1)
    add_light("Night", "AREA", (0.0, 0.26, -0.45), 12.0, kelvin_rgb(7000), 1.2, rotation=(1.5708, 0, 0))
