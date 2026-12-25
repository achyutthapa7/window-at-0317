"""Glimpse sets 7–12 (CP61; fiction): the uniform, the plants, the misted window, the
radio on the sill, the kitchen after dancing, the candle. See kit/glimpse_sets.py."""

import math

from mathutils import Matrix

from . import assets as A
from . import glimpse_props as G
from . import props as P
from .realshell import pendant
from .roomshell import H, W
from .glimpse_sets import DEPTH, F


def uniform(b, m):
    """A nurse's tunic on a hanger hooked over the curtain rail, a lanyard over it,
    the card turned to the glass; the wardrobe and the bed's end behind."""
    rod = b.cyl("Rod", m["black"], 0, 0.3, -(W + 0.5), W + 0.5, 0.012, 12)
    b.rotate(rod, math.pi / 2, (0, 0.3, 0), "Y")
    rod.data.transform(Matrix.Translation((0, 0, H + 0.2)))
    top = H + 0.12
    P.cable(b, m["chrome"], [(-0.02, 0.3, H + 0.2), (0.0, 0.3, H + 0.16), (-0.2, 0.3, top), (0.2, 0.3, top), (0.0, 0.3, H + 0.16)],
            r=0.003, name="Hanger")
    b.curtain("Tunic", m["tunic"], -0.22, 0.22, 0.31, top - 0.78, top, folds=3, depth=0.02)
    for s in (-1, 1):  # short sleeves, falling from the shoulders
        sl = b.curtain("Sleeve", m["tunic"], -0.09, 0.09, 0.31, top - 0.24, top - 0.02, folds=1, depth=0.01)
        b.rotate(sl, s * 0.45, (0, 0.31, top - 0.02), "Y")
        sl.data.transform(Matrix.Translation((s * 0.25, 0, 0)))
    b.box("Collar", m["tunic"], -0.07, 0.07, 0.3, 0.33, top - 0.03, top, 0.01)
    P.cable(b, m["lanyard"], [(-0.06, 0.295, top - 0.01), (-0.04, 0.29, top - 0.28), (0.0, 0.288, top - 0.34),
                              (0.04, 0.29, top - 0.28), (0.06, 0.295, top - 0.01)], r=0.004, name="Lanyard")
    b.box("Card", m["badge"], -0.035, 0.035, 0.282, 0.286, top - 0.44, top - 0.34, 0.002)
    A.place(b, "painted_wooden_cabinet_02", "GL_Wardrobe", (-1.2, DEPTH - 0.32, F), height=2.0, tex=512)
    P.bed(b, m, 0.3, 1.5, 1.6, DEPTH - 0.02, F)
    b.soft("Cover", m["duvet"], 0.28, 1.52, 1.6, DEPTH - 0.05, F + 0.49, F + 0.56, 0.3)
    pendant(b, m, 0.2, 1.4)


def plants(b, m):
    """Plants against every pane: a big monstera and a palm on the floor, three pots on
    the sill, a trailing one from the curtain rod, a violet grow light on a shelf, the
    sign on a cup."""
    A.place(b, "potted_plant_01", "GL_Monstera", (-0.55, 0.55, F), height=1.3, decimate=0.03, tex=512)
    A.place(b, "potted_plant_02", "GL_Palm", (0.65, 0.6, F), turn=1.2, height=0.95, decimate=0.05, tex=512)
    for k, x in enumerate((-0.42, 0.0, 0.4)):
        A.place(b, "potted_plant_04", f"GL_SillPot{k}", (x, 0.13, -H), turn=k * 1.7, height=0.2 + 0.03 * k,
                decimate=0.15)
    rod = b.cyl("Rod", m["black"], 0, 0.3, -(W + 0.4), W + 0.4, 0.012, 12)
    b.rotate(rod, math.pi / 2, (0, 0.3, 0), "Y")
    rod.data.transform(Matrix.Translation((0, 0, H + 0.2)))
    for k in range(4):  # the trailing one: vines down from the rod, small leaves along them
        x = -0.6 + k * 0.35
        pts = [(x, 0.3, H + 0.19), (x + 0.04, 0.29, H - 0.1), (x - 0.02, 0.3, H - 0.4 - 0.1 * k)]
        P.cable(b, m["leaf"], pts, r=0.003, name="Vine")
        for j in range(5):
            z = H + 0.1 - j * (0.5 + 0.1 * k) / 5
            lf = b.sheet("Leaf", m["leaf"], x - 0.025, x + 0.025, 0.28, 0.3, z, curl=0.01, nx=2, ny=2)
            b.rotate(lf, math.pi / 2, (x, 0.29, z), "X")
    b.box("Shelf", m["oak"], -1.4, -0.4, DEPTH - 0.3, DEPTH, F + 1.1, F + 1.13, 0.004)
    b.box("GrowLight", m["grow"], -1.3, -0.5, DEPTH - 0.2, DEPTH - 0.15, F + 1.42, F + 1.44, 0.004)
    P.mug(b, m, -0.75, DEPTH - 0.18, F + 1.13)
    b.panel("Sign", m["page"], [(-0.86, DEPTH - 0.24, F + 1.13), (-0.68, DEPTH - 0.24, F + 1.13),
                                (-0.68, DEPTH - 0.2, F + 1.26), (-0.86, DEPTH - 0.2, F + 1.26)])
    A.place(b, "potted_plant_04", "GL_ShelfPot", (-1.15, DEPTH - 0.15, F + 1.13), height=0.24, decimate=0.15)


def pencil(b, m):
    """The glass fogged from inside, a finger drawing on it (a small window of four
    panes, one rubbed clear); the kettle that fogged it, a table, a chair."""
    y = 0.07  # just inside the facade's glass
    b.panel("GlassMist", m["mist"], [(-W, y, -H), (W, y, -H), (W, y, H), (-W, y, H)])
    cx, cz, s = 0.05, 0.05, 0.11
    for x0, x1, z0, z1 in ((cx - s, cx + s, cz - s, cz - s + 0.012), (cx - s, cx + s, cz + s - 0.012, cz + s),
                           (cx - s, cx - s + 0.012, cz - s, cz + s), (cx + s - 0.012, cx + s, cz - s, cz + s),
                           (cx - 0.006, cx + 0.006, cz - s, cz + s), (cx - s, cx + s, cz - 0.006, cz + 0.006)):
        b.panel("GlassMistLine", m["mist_line"], [(x0, y + 0.002, z0), (x1, y + 0.002, z0), (x1, y + 0.002, z1), (x0, y + 0.002, z1)])
    b.panel("GlassMistClear", m["mist_clear"], [(cx + 0.01, y + 0.003, cz + 0.01), (cx + s - 0.016, y + 0.003, cz + 0.01),
                                                 (cx + s - 0.016, y + 0.003, cz + s - 0.016), (cx + 0.01, y + 0.003, cz + s - 0.016)])
    G.counter(b, m, -1.6, 1.2, DEPTH, F)
    A.place(b, "vintage_electric_kettle", "GL_Kettle", (-0.6, DEPTH - 0.3, F + 0.92), height=0.24, decimate=0.1)
    A.place(b, "round_wooden_table_02", "GL_Table", (0.2, 1.2, F), height=0.75, decimate=0.2)
    A.place(b, "painted_wooden_chair_01", "GL_Chair", (0.85, 1.25, F), turn=-A.DEG * 100, height=0.9)
    pendant(b, m, 0.2, 1.2)


def numbers(b, m):
    """A transistor radio on the sill, its aerial out toward the courtyard, its dial
    still lit; a dim room behind it."""
    G.transistor(b, m, 0.1, 0.12, -H)
    A.place(b, "round_wooden_table_02", "GL_Table", (-0.5, 1.5, F), height=0.72, decimate=0.2)
    A.place(b, "painted_wooden_chair_01", "GL_Chair", (0.2, 1.5, F), turn=-A.DEG * 80, height=0.9)
    P.mug(b, m, -0.45, 1.45, F + 0.72)
    b.box("Rug", m["rug"], -1.0, 0.8, 0.9, 2.3, F, F + 0.012, 0.005)


def dancing(b, m):
    """A small kitchen after a dance: the table pushed aside, the chairs back to the
    wall, a tea towel dropped between the fridge and the table, the radio on."""
    G.counter(b, m, -1.6, 0.6, DEPTH, F)
    b.box("Fridge", m["fridge"], 0.75, 1.4, DEPTH - 0.68, DEPTH - 0.02, F, F + 1.75, 0.03)
    b.box("FridgeHandle", m["chrome"], 0.8, 0.82, DEPTH - 0.72, DEPTH - 0.68, F + 1.0, F + 1.4, 0.004)
    A.place(b, "round_wooden_table_02", "GL_Table", (-1.05, 1.2, F), height=0.75, decimate=0.2)
    for x, t in ((-1.4, A.DEG * 80), (0.0, A.DEG * 180)):
        A.place(b, "painted_wooden_chair_01", "GL_Chair", (x, 0.55 if x < -1 else DEPTH - 0.95, F), turn=t, height=0.9)
    b.sheet("TeaTowel", m["towel"], 0.15, 0.55, 1.4, 1.75, F + 0.004, rot=0.5, curl=0.02)
    G.transistor(b, m, -0.3, DEPTH - 0.35, F + 0.92)
    A.place(b, "vintage_electric_kettle", "GL_Kettle", (-1.1, DEPTH - 0.3, F + 0.92), height=0.24, decimate=0.1)
    pendant(b, m, -0.2, 1.4)


def candle(b, m):
    """No lamp, only a candle burned halfway on the table, beside a birthday card
    standing open and its envelope, addressed."""
    A.place(b, "round_wooden_table_02", "GL_Table", (0.0, 1.0, F), height=0.72, decimate=0.2)
    top = F + 0.72
    G.candle(b, m, -0.12, 0.95, top, burnt=0.5)
    for a in (0.5, -0.5):  # the card, open: two leaves at an angle
        leaf = b.panel("Card", m["card"], [(0.08, 1.0, top), (0.08, 1.0 + 0.13, top), (0.08, 1.0 + 0.13, top + 0.18), (0.08, 1.0, top + 0.18)])
        b.rotate(leaf, a + math.pi / 2, (0.08, 1.0, 0))
    b.box("Envelope", m["envelope"], -0.05, 0.17, 0.78, 0.89, top, top + 0.003, 0.001)
    A.place(b, "painted_wooden_chair_01", "GL_Chair", (0.0, 1.55, F), turn=A.DEG * 180, height=0.9)
