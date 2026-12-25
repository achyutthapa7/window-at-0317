"""The 12 glimpse sets (CP61, D88's gap; fiction, content/world/glimpses.ts): what is
behind each glimpse window's glass, built in window-local space (roomshell.py) by
kit/roomglimpses.py, which offsets and groups them. Each function dresses one set;
`m` is the shared palette plus the set's own wall. Sizes are real; CC0 models come
through kit/assets.py (listed in art/textures/LICENSES.md)."""

import math

from mathutils import Matrix

from . import assets as A
from . import glimpse_props as G
from . import props as P
from .realshell import pendant
from .roomshell import CEIL_Z, FLOOR_Z, H, W

F = FLOOR_Z
DEPTH = 2.8


def ironing(b, m):
    """A kitchen: a shirt half ironed on the table, the iron on its heel, a second
    shirt over a chair, the kettle and the radio on the worktop."""
    G.counter(b, m, -1.6, 0.4, DEPTH, F)
    A.place(b, "vintage_electric_kettle", "GL_Kettle", (-0.95, DEPTH - 0.3, F + 0.92), height=0.24, decimate=0.1)
    G.transistor(b, m, -0.25, DEPTH - 0.35, F + 0.92)
    table = A.place(b, "round_wooden_table_02", "GL_Table", (0.25, 1.25, F), height=0.75, decimate=0.2)
    b.drape("Shirt", m["shirt"], -0.15, 0.55, 1.0, 1.5, F + 0.8, [table], frames=24, res=20, wrinkle=0.01,
            thickness=0.006)
    G.iron(b, m, 0.5, 1.12, F + 0.755, turn=0.4)
    chair = A.place(b, "painted_wooden_chair_01", "GL_Chair", (-0.62, 1.35, F), turn=A.DEG * 90, height=0.9)
    b.drape("Shirt", m["shirt_blue"], -0.95, -0.55, 1.15, 1.6, F + 0.95, [chair], frames=30, res=18,
            wrinkle=0.012, thickness=0.006)
    pendant(b, m, 0.1, 1.3)


def cat(b, m):
    """A grey cat on the sill, a jar of pens and a dead basil plant beside it; an
    armchair and a lamp behind."""
    G.cat(b, m, -0.12, 0.13, -H, look=0.55)
    b.lathe("Jar", m["jar"], [(0.0, 0.0), (0.04, 0.0), (0.042, 0.11), (0.038, 0.12), (0.0, 0.118)], 0.36, 0.13, -H, 20)
    for k in range(5):
        pen = b.cyl("Pen", m[("pen_blue", "black", "pen_red")[k % 3]], 0, 0, 0, 0.15, 0.004, 6)
        pen.data.transform(Matrix.Translation((0.36 + 0.01 * (k - 2), 0.13, -H + 0.02))
                           @ Matrix.Rotation(0.12 * (k - 2), 4, "Y"))
    A.place(b, "planter_pot_clay", "GL_Pot", (-0.5, 0.14, -H), height=0.11, decimate=0.3)
    for k in range(5):  # the basil, dried: a few bent brown stems and leaves
        P.cable(b, m["dead_leaf"], [(-0.5, 0.14, -H + 0.09), (-0.5 + 0.03 * math.cos(k * 1.3), 0.14 + 0.03 * math.sin(k * 1.3),
                                                                  -H + 0.17), (-0.5 + 0.06 * math.cos(k * 1.3), 0.14 + 0.05 * math.sin(k * 1.3), -H + 0.15)],
                r=0.002, name="Stem")
    A.place(b, "ArmChair_01", "GL_Armchair", (0.75, 1.8, F), turn=A.DEG * 200, height=0.98, tex=512, decimate=0.4)
    A.place(b, "side_table_01", "GL_SideTable", (-0.55, 2.1, F), height=0.55, decimate=0.3)
    P.lamp(b, m, -0.55, 2.1, F + 0.55)
    b.box("Rug", m["rug"], -0.9, 1.1, 0.9, 2.5, F, F + 0.012, 0.005)


def chess(b, m):
    """A game set out by the window, both chairs pulled up, a second cup with its
    saucer on top; a shelf of books behind."""
    table = A.place(b, "round_wooden_table_02", "GL_Table", (0.0, 1.05, F), height=0.72, decimate=0.2)
    top = max(v.co.z for v in table.data.vertices)
    G.chessboard(b, m, 0.0, 1.05, top)
    P.mug(b, m, -0.28, 0.82, top)
    P.mug(b, m, 0.27, 1.3, top)
    b.lathe("Saucer", m["ceramic"], [(0.0, 0.0), (0.07, 0.0), (0.075, 0.01), (0.0, 0.006)], 0.27, 1.3, top + 0.095, 24)
    for x, t in ((-0.62, -A.DEG * 90), (0.62, A.DEG * 90)):
        A.place(b, "painted_wooden_chair_01", "GL_Chair", (x, 1.05, F), turn=t, height=0.9)
    A.place(b, "Shelf_01", "GL_Shelf", (-0.9, DEPTH - 0.13, F), height=1.85)
    for z in (0.588, 0.837, 1.088):
        P.books(b, m, -1.25, DEPTH - 0.2, F + z, [(0.03, 0.2, "book1"), (0.025, 0.22, "book2"), (0.035, 0.19, "book3")] * 3,
                depth=0.15)
    pendant(b, m, 0.0, 1.05, drop=0.75)


def stars(b, m):
    """A child's room: glow stars on the ceiling, the small bed empty and the covers
    thrown back, a toy box, the ceiling light still on."""
    frame, mattress = P.bed(b, m, 0.35, 1.25, 1.1, DEPTH - 0.02, F)
    top = F + 0.48
    fold = lambda x, y: 0.12 * math.exp(-(((y - 1.75) / 0.12) ** 2))  # noqa: E731
    b.drape("Duvet", m["duvet_kid"], 0.25, 1.35, 1.0, 2.0, top + 0.1, frame + [mattress], frames=30, res=24,
            wrinkle=0.01, thickness=0.025, shape=fold, stiffness=2.0)
    b.soft("Pillow", m["pillow"], 0.45, 1.15, 2.4, 2.72, top, top + 0.12, 0.4)
    G.stars(b, m["glow"], -1.2, 1.3, 0.6, DEPTH - 0.2, CEIL_Z - 0.002)
    b.box("ToyBox", m["toy_red"], -1.2, -0.6, DEPTH - 0.5, DEPTH - 0.05, F, F + 0.42, 0.02)
    b.box("Rug", m["rug_kid"], -0.8, 0.3, 1.0, 2.2, F, F + 0.012, 0.005)
    pendant(b, m, 0.0, 1.4)


def piano(b, m):
    """An upright piano, the lid up, music pegged open on the desk; the stool pushed
    back in a hurry."""
    G.piano(b, m, -0.1, DEPTH - 0.02, F)
    zd = F + 0.9
    b.panel("Music", m["page"], [(-0.42, DEPTH - 0.37, zd), (0.2, DEPTH - 0.37, zd),
                                   (0.2, DEPTH - 0.33, zd + 0.3), (-0.42, DEPTH - 0.33, zd + 0.3)])
    b.box("Peg", m["peg"], -0.12, -0.1, DEPTH - 0.38, DEPTH - 0.36, zd + 0.2, zd + 0.3, 0.003)
    seat = b.box("Stool", m["piano"], 0.05, 0.55, 1.3, 1.65, F + 0.46, F + 0.52, 0.02)
    legs = [b.cyl("StoolLeg", m["piano"], x, y, F, F + 0.46, 0.02, 10) for x in (0.09, 0.51) for y in (1.34, 1.61)]
    for o in [seat] + legs:
        b.rotate(o, 0.3, (0.3, 1.47, 0))
    P.lamp(b, m, 0.5, DEPTH - 0.15, F + 1.25)
    b.box("Rug", m["rug"], -0.9, 0.9, 0.9, 2.1, F, F + 0.012, 0.005)


def suitcase(b, m):
    """A suitcase on the bed, full, a passport on top; beside it, what would not fit:
    a framed photograph, a blue jumper, a chipped mug."""
    frame, mattress = P.bed(b, m, -0.7, 0.7, 0.8, DEPTH - 0.02, F)
    top = F + 0.55
    b.soft("Cover", m["duvet"], -0.72, 0.72, 0.8, 2.5, top - 0.06, top + 0.02, 0.3)
    A.place(b, "vintage_suitcase", "GL_Suitcase", (-0.1, 1.6, top + 0.02), turn=A.DEG * 90, width=0.75, decimate=0.15)
    b.box("Passport", m["passport"], -0.2, -0.11, 1.5, 1.625, top + 0.25, top + 0.256, 0.002)
    P.frame_photo(b, m, 0.45, 1.25, top + 0.02, 0.13, 0.18)
    b.soft("Jumper", m["jumper"], 0.3, 0.62, 1.4, 1.75, top + 0.02, top + 0.09, 0.45)
    P.mug(b, m, 0.5, 1.95, top + 0.02)
    P.lamp(b, m, 1.1, DEPTH - 0.3, F + 0.55)
    b.box("Nightstand", m["oak"], 0.9, 1.3, DEPTH - 0.5, DEPTH - 0.05, F, F + 0.55, 0.008)
