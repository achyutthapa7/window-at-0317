"""Apartment 307, the room at the end of the clue chain (07 §5 step 6; fiction), rebuilt
as a real room (CP54, docs/08 §8): Grace's room, kept for one night a month. Dust
sheets (cloth) over the furniture, two chairs at the window facing the courtyard, a
small table between them with a lamp on a plug-in timer, a cassette recorder, a
visitors' book, the note under the lamp, and a clean path in the dust from the door to
the chairs. The lamp is the toggle (dark in the bake; "on" glows and lights the room).
On the window's sill: the small drawn window with one lit pane, the recurring mark."""

import math

import bpy
from mathutils import Matrix

from . import assets as A
from . import materials as M
from . import props as P
from .furniture import merge_static
from .geometry import COLORS
from .night import kelvin_rgb
from .realshell import shell
from .roomshell import FLOOR_Z, H, W, to_gltf

PREFIX = "R307"
BLEND = "room-307-hidden"
X0, X1, DEPTH = -2.1, 2.1, 4.2
DOOR = (-1.6, -0.8)
F = FLOOR_Z
TABLE = (0.0, 0.85)  # the small table between the chairs, just inside the window
TOP = F + 0.62
EXPOSURE = 1.0
SKY = 1.2

COLORS.update({"MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05)})


def palette():
    return {
        "wall": M.image("grey_plaster_02", 2.0, 0x8E8678, 0.9, "Wall", 0.4),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xD4D0C6, 0.9, "Ceiling", 0.2),
        "floor": M.image("wooden_floor_02", 2.2, 0x6A5846, 0.5, "Floor"),
        "dust": M.image("grey_plaster_02", 0.6, 0x8A7C6A, 1.0, "Dust", 0.6),
        "trim": M.flat(0xC0B8A8, 0.45, "Trim"), "door": M.flat(0x4E4034, 0.5, "Door"),
        "oak": M.image("oak_veneer_01", 0.9, 0x7A5A40, 0.5, "Oak"),
        "dark_wood": M.image("natural_walnut_veneer", 0.9, 0x5A4030, 0.5, "Walnut"),
        "paint": M.flat(0xD2CCBC, 0.5, "Paint"), "brass": M.metal(0xB08C48, 0.35, "Brass"),
        "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"), "black": M.flat(0x302F30, 0.5, "Black"),
        "plastic": M.flat(0xE2DED2, 0.4, "Plastic"), "card": M.image("oak_veneer_01", 1.5, 0x9A7A56, 0.9, "Card", 0.2),
        "upholstery": M.image("wool_boucle", 0.4, 0x5A4A3E, 0.95, "Upholstery"),
        "sheet": M.image("rough_linen", 0.5, 0xC8C2B4, 1.0, "DustSheet"),
        "shade": M.image("rough_linen", 0.3, 0xDAC8A0, 0.9, "Shade", 0.6),
        "paper": M.paper(0xE2DCCC), "book": M.image("brown_leather", 0.25, 0x3E4A5A, 0.6, "Book"),
        "cup": M.flat(0xE4E2DA, 0.25, "Cup"), "curtain": M.image("rough_linen", 0.6, 0x7A6A56, 0.95, "Curtain"),
        "ink": M.flat(0x3A3A40, 0.6, "Ink"), "lit": M.flat(0xE8C070, 0.6, "LitPane"),
    }


def build(b):
    m = palette()
    b.room_prefix = PREFIX
    shell(b, m, X0, X1, DEPTH, DOOR, door_gap=0.012)
    P.radiator(b, m, -0.6, 0.6, 0.23, F + 0.15, F + 0.55)
    sheets(b, m)
    window_corner(b, m)
    merge_static(b)


def sheets(b, m):
    """Furniture under dust sheets (cloth dropped over the shapes, which stay under
    them, so a sheet never hangs in the air), the dust, and the clean path through it."""
    # CP61 (D89): real furniture under the sheets (CC0), so they fall over real shapes:
    # the sofa and its cushions, the painted cabinet, two boxes; the mirror stays a board.
    sofa = A.place(b, "sofa_02", "R307_Sofa", (X1 - 0.43, 2.4, F), turn=-A.DEG * 90, width=1.95)
    pillows = A.place(b, "throw_pillows_01", "R307_Cushions", (X1 - 0.5, 2.4, F + 0.4), turn=-A.DEG * 90,
                      width=1.1, decimate=0.4)
    dresser = A.place(b, "painted_wooden_cabinet", "R307_Dresser", (0.5, DEPTH - 0.3, F), height=1.05)
    boxes = [A.place(b, "cardboard_box_01", "R307_Box", (-0.33, DEPTH - 0.35, F + z), turn=t, height=0.35,
                     decimate=0.1) for z, t in ((0.0, 0.1), (0.35, -0.15))]
    hidden = [sofa, pillows, dresser, *boxes,
              b.box("Mirror", m["dark_wood"], X0 + 0.02, X0 + 0.5, DEPTH - 0.5, DEPTH - 0.4, F, F + 1.7, 0.01)]
    parts = []
    # Each sheet: its extent, the top it rests on (pinned there, so it cannot slide off)
    # and what it falls over; it hangs well down the sides, as a dust sheet does.
    for x0, x1, y0, y1, top, pin, objs in (
            (0.95, X1 + 0.1, 1.0, 3.8, F + 0.72, (1.95, X1 - 0.08, 1.6, 3.2), hidden[:2]),
            (-0.04, 1.45, DEPTH - 0.95, DEPTH + 0.05, F + 1.05, (0.05, 0.95, DEPTH - 0.5, DEPTH - 0.07), hidden[2:3]),
            (-0.98, 0.0, DEPTH - 1.0, DEPTH + 0.0, F + 0.7, (-0.55, -0.1, DEPTH - 0.55, DEPTH - 0.15), hidden[3:5]),
            (X0 - 0.1, X0 + 0.85, DEPTH - 0.85, DEPTH - 0.1, F + 1.7, (X0 + 0.06, X0 + 0.46, DEPTH - 0.48, DEPTH - 0.42), hidden[5:])):
        px0, px1, py0, py1 = pin
        # CP61: never below the tallest thing under it (the cushions poked through).
        top = max(top, max(A.footprint(o)[5] for o in objs))
        parts.append(b.drape("Sheet", m["sheet"], x0, x1, y0, y1, top + 0.012, objs, frames=60, res=40,
                             wrinkle=0.006, thickness=0.01, stiffness=1.0, friction=60.0,
                             pinned=lambda x, y, p=(px0, px1, py0, py1): p[0] < x < p[1] and p[2] < y < p[3]))
    b.interactive("interactive_dust_sheets", parts)
    dust = b.box("Dust", m["dust"], X0, X1, 0.42, DEPTH, F, F + 0.002)
    path = [b.box("Path", m["floor"], -1.4, -1.0, 1.3, DEPTH, F + 0.002, F + 0.004),
            b.box("Path", m["floor"], -1.4, 0.4, 1.0, 1.5, F + 0.002, F + 0.004)]
    node = b.interactive("interactive_clean_path", path)
    dust.parent = node
    dust["keep"] = True


def window_corner(b, m):
    """Two chairs at the window, the table between them: the lamp (the toggle), the
    recorder, the visitors' book, the note, two cups on the floor, the timer."""
    # Two CC0 painted chairs facing the glass, one node (the second is its part).
    node = A.place(b, "painted_wooden_chair_01", "interactive_two_chairs", (-0.55, 1.0, F), height=0.9,
                   col="Interactive")
    other = A.place(b, "painted_wooden_chair_01", "R307_two_chairs_part1", (0.55, 1.0, F), turn=-0.08, height=0.9)
    other.parent = node
    other["keep"] = True
    A.place(b, "wall_clock", "R307_Clock", (X1 - 0.014, 1.2, F + 1.8), turn=A.DEG * 90 + 3.14159, width=0.28,
            ground=False, drop=("glass",))
    tx, ty = TABLE
    b.box("Table", m["oak"], tx - 0.22, tx + 0.22, ty - 0.18, ty + 0.18, TOP - 0.03, TOP, 0.005)
    for lx in (tx - 0.19, tx + 0.19):
        for ly in (ty - 0.15, ty + 0.15):
            b.cyl("TableLeg", m["oak"], lx, ly, F, TOP - 0.03, 0.015, 10)
    base, stem, shade = P.lamp(b, m, tx - 0.12, ty + 0.08, TOP)
    lamp = b.interactive("interactive_lamp", shade)
    lead = P.cable(b, m["black"], [(tx - 0.12, ty + 0.08, TOP + 0.01), (tx - 0.2, ty + 0.15, TOP - 0.2), (tx - 0.25, ty + 0.15, F + 0.003),
                                   (X0 + 0.3, ty + 0.1, F + 0.003), (X0 + 0.02, ty + 0.09, F + 0.3)], r=0.003, name="Lead")
    for o in (base, stem, lead):
        o.parent = lamp
        o["keep"] = True
    rec = b.box("Recorder", m["black"], tx + 0.02, tx + 0.2, ty - 0.12, ty + 0.0, TOP, TOP + 0.05, 0.008)
    cas = b.box("Cassette", m["paper"], tx + 0.06, tx + 0.16, ty - 0.1, ty - 0.03, TOP + 0.05, TOP + 0.056, 0.002)
    node = b.interactive("interactive_cassette_recorder", rec)
    cas.parent = node
    cas["keep"] = True
    b.interactive("interactive_visitors_book", b.box("Book", m["book"], tx - 0.06, tx + 0.12, ty + 0.03, ty + 0.15, TOP, TOP + 0.025, 0.003))
    b.interactive("interactive_note", b.sheet("Note", m["paper"], tx - 0.2, tx - 0.06, ty - 0.12, ty - 0.02, TOP + 0.001, rot=0.15, curl=0.004))
    cups = [P.mug(b, dict(m, ceramic=m["cup"]), cx, ty - 0.25, F)[0] for cx in (tx - 0.42, tx + 0.42)]
    b.join("R307_Cups", cups)
    timer = b.box("Timer", m["plastic"], X0, X0 + 0.06, ty + 0.03, ty + 0.15, F + 0.25, F + 0.37, 0.006)
    dial = b.cyl("TimerDial", m["black"], 0, 0, 0, 0.02, 0.04, 20)
    dial.data.transform(Matrix.Translation((X0 + 0.06, ty + 0.09, F + 0.31)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    node = b.interactive("interactive_wall_timer", timer)
    dial.parent = node
    dial["keep"] = True
    # The recurring mark, drawn in pencil on the sill: a small window, one pane lit.
    s = -H + 0.0005
    mark = [b.box("Mark", m["ink"], 0.3, 0.42, 0.1, 0.104, s, s + 0.0006), b.box("Mark", m["ink"], 0.3, 0.42, 0.196, 0.2, s, s + 0.0006),
            b.box("Mark", m["ink"], 0.3, 0.304, 0.1, 0.2, s, s + 0.0006), b.box("Mark", m["ink"], 0.416, 0.42, 0.1, 0.2, s, s + 0.0006),
            b.box("Mark", m["ink"], 0.358, 0.362, 0.1, 0.2, s, s + 0.0006), b.box("Mark", m["ink"], 0.3, 0.42, 0.148, 0.152, s, s + 0.0006)]
    lit = b.box("MarkLit", m["lit"], 0.364, 0.414, 0.106, 0.146, s, s + 0.0004)
    node = b.interactive("interactive_drawn_window", mark)
    lit.parent = node
    lit["keep"] = True
    rod = b.cyl("CurtainRod", m["black"], 0, 0.3, -(W + 0.5), W + 0.5, 0.012, 12)
    b.rotate(rod, math.pi / 2, (0, 0.3, 0), "Y")
    rod.data.transform(Matrix.Translation((0, 0, H + 0.2)))
    b.curtain("Curtain", m["curtain"], -W - 0.45, -W + 0.05, 0.3, F + 0.05, H + 0.18, folds=5, depth=0.04)
    b.curtain("Curtain", m["curtain"], W - 0.05, W + 0.45, 0.3, F + 0.05, H + 0.18, folds=5, depth=0.04)


def post(b):
    ob = bpy.data.objects
    ob["interactive_lamp"]["on_color"] = "#ffc27a"
    ob["interactive_lamp"]["on_light"] = 0.9
    # CP61 (D89): the realtime key, the courtyard's night through the window.
    b.parent["key_light"] = {"at": to_gltf(0.0, -0.6, 0.5), "color": "#a3b6d8", "intensity": 1.2}


def lights(bpy, add_light):
    """Bake lights: only the night through the glass (the lamp is the toggle), the
    courtyard's faint warmth and the stairwell's light under the door."""
    add_light("Night", "AREA", (0.0, 0.26, 0.05), 40.0, kelvin_rgb(6800), 1.4, rotation=(1.5708, 0, 0))
    add_light("Courtyard", "AREA", (0.0, 0.3, -0.75), 10.0, kelvin_rgb(3200), 1.3, rotation=(2.6, 0, 0))
    add_light("Hall", "AREA", ((DOOR[0] + DOOR[1]) / 2, DEPTH + 0.25, F + 0.3), 14.0, kelvin_rgb(2800), 0.6,
              rotation=(-1.5708, 0, 0))
