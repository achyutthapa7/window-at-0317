"""The moment room (CP63, docs/AUDIT.md §4.4, D91): the room behind whichever window is
released today. One room, placed at that day's window locator at runtime, so it holds
nothing of any one moment: an ordinary room at night, someone's, lived in but not a
story (no fiction is told here). By the window, a small table with its lamp on and a
written page on it: the moment as an object (`interactive_moment`). Its words are never
in the scene; opening it shows the day's moment in the DOM reader. Window-local space
(room +Y, z up), like the other rooms."""

import bpy
from mathutils import Matrix

from . import assets as A
from . import living as L
from . import materials as M
from . import props as P
from .furniture import merge_static
from .geometry import COLORS
from .night import kelvin_rgb
from .realshell import shell
from .roomshell import FLOOR_Z, H, W, to_gltf

PREFIX = "RMOM"
BLEND = "room-moment"
X0, X1, DEPTH = -2.1, 2.1, 4.3
DOOR = (1.15, 1.95)
F = FLOOR_Z
TABLE = (-1.15, 0.8)  # the table beside the window (left), where the page lies
TOP = F + 0.75
EXPOSURE = 1.0
SKY = 1.2

COLORS.update({"MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05)})


def palette():
    def cloth(c):
        return M.flat(c, 0.75, "Cloth")

    return {
        "wall": M.image("grey_plaster_02", 2.0, 0x9A9488, 0.9, "Wall", 0.3),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xD8D2C6, 0.9, "Ceiling", 0.2),
        "floor": M.image("wooden_floor_02", 2.2, 0x5E4632, 0.45, "Floor"),
        "trim": M.flat(0xD6CEBE, 0.45, "Trim"), "door": M.flat(0x5E4A3A, 0.5, "Door"),
        "brass": M.metal(0xB08C48, 0.35, "Brass"), "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"),
        "black": M.flat(0x1E1C1A, 0.45, "Black"), "plastic": M.flat(0xE2DCCE, 0.4, "Plastic"),
        "paint": M.flat(0xD8D0BE, 0.5, "Paint"), "dark_wood": M.flat(0x4A3424, 0.5, "DarkWood"),
        "rug": M.image("dirty_carpet", 1.4, 0x4A5A62, 1.0, "Rug"),
        "curtain": M.image("rough_linen", 0.6, 0x8A7A62, 0.95, "Curtain"),
        "blanket": M.image("wool_boucle", 0.4, 0x7A4A3A, 0.95, "Blanket"),
        # The page: warm white paper, a little brighter than the rest, so it reads from
        # the glass (it is lit by the lamp beside it in the bake).
        "page": M.paper(0xF2EDE2), "pencil": M.flat(0x2A3A4A, 0.5, "Pencil"),
        "ceramic": M.flat(0xE6E0D4, 0.3, "Ceramic"), "tea": M.flat(0x3A2214, 0.1, "Tea"),
        "photo": M.paper(0x8A7A66), "frame": M.flat(0x2A2420, 0.5, "Frame"),
        "book1": cloth(0x6A4A3A), "book2": cloth(0x3A4A4A), "book3": cloth(0x8A6A4A),
        "book4": cloth(0x4A3A52), "book5": cloth(0x9A8A6A), "book6": cloth(0x5A2A26),
    }


def build(b):
    m = palette()
    b.room_prefix = PREFIX
    shell(b, m, X0, X1, DEPTH, DOOR, door_gap=0.012)
    P.radiator(b, m, -0.6, 0.6, 0.23, F + 0.15, F + 0.72)
    P.switch(b, m, DOOR[0] - 0.15, DEPTH, F + 1.05)
    window_table(b, m)
    sitting(b, m)
    walls(b, m)
    merge_static(b)


def window_table(b, m):
    """The table by the window, its chair pulled out, the lamp on, a cup, and the page."""
    tx, ty = TABLE
    A.place(b, "round_wooden_table_02", "RMOM_Table", (tx, ty, F), height=0.75, decimate=0.3)
    A.place(b, "painted_wooden_chair_01", "RMOM_Chair", (tx + 0.55, ty + 0.45, F), turn=-A.DEG * 120,
            height=0.9, decimate=0.4)
    A.place(b, "desk_lamp_arm_01", "RMOM_Lamp", (tx - 0.3, ty + 0.18, TOP), turn=A.DEG * 40, height=0.5,
            tex=512, decimate=0.4)
    P.mug(b, m, tx + 0.24, ty + 0.12, TOP)
    # The moment as an object: a written page, one fold across it, a pencil beside it.
    page = b.sheet("interactive_moment", m["page"], tx - 0.13, tx + 0.13, ty - 0.17, ty + 0.17, TOP + 0.002,
                   rot=0.18, curl=0.008, col="Interactive")
    pz = TOP + 0.004
    pencil = b.cyl("MomentPencil", m["pencil"], tx + 0.19, ty - 0.08, pz - 0.075, pz + 0.075, 0.0035, 8)
    b.rotate(pencil, 1.5708, (tx + 0.19, ty - 0.08, pz), "X")  # lying along the table
    pencil.parent = page
    pencil["keep"] = True


def sitting(b, m):
    """An armchair turned half to the window with a blanket over its arm, a side table."""
    A.place(b, "ArmChair_01", "RMOM_Armchair", (1.25, 1.6, F), turn=-A.DEG * 140, height=0.98, tex=512,
            decimate=0.5)
    A.place(b, "side_table_01", "RMOM_SideTable", (1.65, 0.95, F), height=0.55, decimate=0.4)
    A.place(b, "ceramic_vase_03", "RMOM_Vase", (1.65, 0.95, F + 0.55), height=0.26)
    b.box("Rug", m["rug"], -0.4, 1.9, 1.0, 2.9, F, F + 0.012, 0.005)


def walls(b, m):
    """A shelf of books on the left wall, a framed photograph, a plant, the curtains."""
    sx = X0 + 0.2
    A.place(b, "Shelf_01", "RMOM_Shelf", (sx, 2.2, F), turn=A.DEG * 90, height=1.85, tex=512, decimate=0.5)
    keys = ("book1", "book3", "book2", "book4", "book5", "book6")
    for k, z in enumerate((0.588, 0.837, 1.088)):
        L.shelf_of_books(b, m, X0 + 0.02, 1.82, 2.5 - 0.12 * (k % 2), F + z, 0.26, keys, seed=k * 7)
    A.place(b, "hanging_picture_frame_01", "RMOM_Picture", (0.0, DEPTH - 0.006, F + 1.5),
            width=0.5, ground=False, drop=("glass",), swap={"artwork": m["photo"]})
    A.place(b, "potted_plant_04", "RMOM_Plant", (X1 - 0.3, DEPTH - 0.35, F), height=0.9, decimate=0.3)
    A.place(b, "wall_clock", "RMOM_Clock", (X1 - 0.008, 2.6, F + 1.75), turn=-A.DEG * 90, width=0.28,
            ground=False, drop=("glass",))
    rod = b.cyl("CurtainRod", m["brass"], 0, 0.3, -(W + 0.6), W + 0.6, 0.014, 12)
    b.rotate(rod, 1.5708, (0, 0.3, 0), "Y")
    rod.data.transform(Matrix.Translation((0, 0, H + 0.2)))
    b.curtain("Curtain", m["curtain"], -W - 0.55, -W + 0.15, 0.3, F + 0.04, H + 0.18, folds=7, depth=0.05)
    b.curtain("Curtain", m["curtain"], W - 0.15, W + 0.55, 0.3, F + 0.04, H + 0.18, folds=6, depth=0.05)


def post(b):
    # The realtime key: the city's night through the window (RoomHost, D89).
    b.parent["key_light"] = {"at": to_gltf(0.0, -0.6, 0.4), "color": "#a9b8d6", "intensity": 1.2}
    # The page is the brightest thing by the window (its glow in the DOM-less scene is
    # baked; the lamp is never toggled here, so the room is the same every night).
    bpy.data.objects["interactive_moment"]["moment"] = True


def lights(bpy, add_light):
    """Bake lights: the table lamp (warm, low, over the page), the night through the
    window, the street's glow from below, a little hallway light under the door."""
    tx, ty = TABLE
    add_light("Lamp", "POINT", (tx - 0.12, ty + 0.1, TOP + 0.42), 26.0, kelvin_rgb(2500), 0.06)
    add_light("Night", "AREA", (0.0, 0.26, 0.05), 12.0, kelvin_rgb(7000), 1.4, rotation=(1.5708, 0, 0))
    add_light("Street", "AREA", (0.0, 0.3, -0.75), 10.0, kelvin_rgb(2100), 1.3, rotation=(2.6, 0, 0))
    add_light("Hall", "AREA", ((DOOR[0] + DOOR[1]) / 2, DEPTH + 0.25, F + 0.3), 16.0, kelvin_rgb(2800), 0.6,
              rotation=(-1.5708, 0, 0))
