"""Room 404, the tea living room (07 §4; fiction), rebuilt as a real room (CP52,
docs/08 §5): nostalgic, warm, lived in. Mr. Okafor sets two cups every evening. The
amber standard lamp is lit (baked) behind two armchairs either side of the tea table,
a loud wall clock, a calendar with the 17th circled, and the sideboard drawer: modelled
and baked OPEN, closed at runtime by its `closed` extra. Window-local space."""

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
from .roomshell import FLOOR_Z, H, W, to_gltf

PREFIX = "R404"
BLEND = "room-404-living-room"
X0, X1, DEPTH = -2.3, 2.3, 4.6
DOOR = (-1.7, -0.9)
F = FLOOR_Z
OPEN = 0.3  # how far the drawer is pulled out (towards -X) in the bake
LAMP = (0.15, 3.05)  # the standard lamp, behind the table between the chairs
SHADE = (1.3, 1.58)
CLOCK = (X1, 1.75, F + 1.7)
EXPOSURE = 1.0
SKY = 1.2

COLORS.update({"MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05)})


def palette():
    def cloth(c):
        return M.flat(c, 0.75, "Cloth")

    return {
        "wall": M.image("grey_plaster_02", 2.0, 0xA8927A, 0.9, "Wall", 0.3),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xDCD3C2, 0.9, "Ceiling", 0.2),
        "floor": M.image("wooden_floor_02", 2.2, 0x6A4A32, 0.45, "Floor"),
        "trim": M.flat(0xD8CFBE, 0.45, "Trim"), "door": M.flat(0x6E5440, 0.5, "Door"),
        "dark_wood": M.image("natural_walnut_veneer", 0.9, 0x5A3C2A, 0.45, "Walnut"),
        "oak": M.image("oak_veneer_01", 0.9, 0x8A6446, 0.5, "Oak"),
        "paint": M.flat(0xD8D0BE, 0.5, "Paint"), "brass": M.metal(0xB08C48, 0.35, "Brass"),
        "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"), "black": M.flat(0x1E1C1A, 0.45, "Black"),
        "plastic": M.flat(0xE2DCCE, 0.4, "Plastic"),
        "upholstery": M.image("wool_boucle", 0.5, 0x55654C, 0.95, "Upholstery"),
        "upholstery_b": M.image("wool_boucle", 0.5, 0x6A5A4C, 0.95, "UpholsteryB"),
        "cushion": M.image("wool_boucle", 0.4, 0x8A6A4A, 0.95, "Cushion"),
        "cardigan": M.image("cotton_jersey", 0.25, 0x9A8A76, 0.95, "Cardigan"),
        "rug": M.image("dirty_carpet", 1.4, 0x7A3A30, 1.0, "Rug"),
        "curtain": M.image("rough_linen", 0.6, 0x6A3A30, 0.95, "Curtain"),
        "cosy": M.image("wool_boucle", 0.2, 0x8A3C2C, 0.95, "Cosy"),
        "lace": M.paper(0xEDE8DC), "porcelain": M.flat(0xEAE8E0, 0.25, "Porcelain"),
        "tea": M.flat(0x3A2214, 0.1, "Tea"), "dial": M.flat(0xE6DEC8, 0.5, "Dial"),
        "red": M.flat(0xA8221C, 0.6, "RedInk"), "paper": M.paper(0xE2DCCC), "print": M.paper(0x8A7860),
        "photo": M.paper(0x9A8A72), "ink": M.flat(0x6A5A4A, 0.7, "Ink"), "frame": M.metal(0xA8A8A4, 0.3, "Silver"),
        "leaf": M.flat(0x3E5A30, 0.7, "Leaf"), "pot": M.flat(0x8A5A3A, 0.8, "Pot"),
        "shade": M.emissive(0xFF9A40, 3.0, "LampShadeAmber"), "airmail": M.paper(0xD8E0EA),
        "grille": M.image("rough_linen", 0.08, 0x3A3026, 0.9, "Grille"), "bakelite": M.flat(0x2A1E16, 0.35, "Bakelite"),
        "dial_glow": M.flat(0xC8B890, 0.25, "RadioDial"),
        "book1": cloth(0x6A4A3A), "book2": cloth(0x3A4A3A), "book3": cloth(0x8A6A4A), "book4": cloth(0x4A3A52),
        "book5": cloth(0x9A8A6A), "book6": cloth(0x5A2A26),
    }


def build(b):
    m = palette()
    b.room_prefix = PREFIX
    shell(b, m, X0, X1, DEPTH, DOOR, door_gap=0.012)
    P.radiator(b, m, -0.6, 0.6, 0.23, F + 0.15, F + 0.72)
    P.switch(b, m, -0.72, DEPTH, F + 1.05)
    chairs(b, m)
    table(b, m)
    side(b, m)
    walls(b, m)
    merge_static(b)


def chairs(b, m):
    """His armchair (A) and hers (B) facing each other across the tea table; her
    cardigan (cloth) folded over an arm, his newspaper on his."""
    # CP60 (D89): CC0 armchairs, real size; hers faces his across the table.
    A.place(b, "ArmChair_01", "R404_ChairA", (-0.98, 2.2, F), turn=A.DEG * 90, height=0.98, tex=1024)
    node = A.place(b, "ArmChair_01", "interactive_her_armchair", (0.98, 2.2, F), turn=-A.DEG * 90,
                   height=0.98, col="Interactive", tex=1024)
    cardigan = b.drape("Cardigan", m["cardigan"], 0.72, 1.14, 1.66, 2.05, F + 0.82, [node], frames=34, res=24,
                       wrinkle=0.01, thickness=0.01, stiffness=1.5)
    cardigan.parent = node
    cardigan["keep"] = True
    b.sheet("Newspaper", m["paper"], -1.32, -1.04, 1.86, 2.2, F + 0.66, rot=0.1, curl=0.01)
    # His side table: the vase she kept filled.
    A.place(b, "side_table_01", "R404_SideTable", (-1.75, 2.95, F), turn=A.DEG * 90, height=0.55)
    A.place(b, "ceramic_vase_03", "R404_Vase", (-1.75, 2.95, F + 0.55), height=0.34)


def table(b, m):
    """The tea table: two cups (one drunk, one full) and the teapot in its cosy; a
    folded note taped under its top (CP54)."""
    parts, _ = L.tea_table(b, m, 0.0, 2.2, F)
    table_ = b.interactive("interactive_tea_table", parts)
    note = b.box("UnderNote", m["paper"], -0.06, 0.06, 2.14, 2.24, F + 0.416, F + 0.419, 0.001)
    note.parent = table_
    note["keep"] = True
    top = F + 0.45
    cups, teas = [], []
    for cx, cy, fill in ((-0.18, 2.08, 0.3), (0.18, 2.32, 0.95)):
        parts, tea = L.cup(b, m, cx, cy, top + 0.002, fill)
        cups += parts
        teas.append(tea)
    node = b.interactive("interactive_two_cups", cups)
    for t in teas:
        t.parent = node
        t["keep"] = True
    cosy, spout = L.teapot(b, m, 0.05, 1.96, top + 0.002)
    pot = b.interactive("interactive_teapot", cosy)
    spout.parent = pot
    spout["keep"] = True


def side(b, m):
    """The sideboard on the right wall: tea tin, the wedding photograph, the drawer;
    the wall clock above it and the calendar beyond."""
    _, drawer = L.sideboard(b, m, 1.87, X1, 1.0, 2.5, F, pulled=OPEN)
    fx = 1.87 - OPEN
    tag = b.box("KeyTag", m["paper"], fx + 0.2, fx + 0.25, 1.8, 1.84, F + 0.64, F + 0.643, 0.001)
    key = b.box("Key", m["brass"], fx + 0.13, fx + 0.2, 1.816, 1.826, F + 0.64, F + 0.646, 0.002)
    d = b.interactive("interactive_sideboard_drawer", drawer)
    k = b.interactive("interactive_key_tag", [tag, key])
    k.parent = d
    top = F + 0.85
    b.lathe("TeaTin", m["brass"], [(0.0, 0.0), (0.05, 0.0), (0.05, 0.13), (0.052, 0.135), (0.052, 0.15), (0.0, 0.15)],
            2.08, 1.15, top, 28)
    frame, image = P.frame_photo(b, dict(m, black=m["frame"]), 2.1, 1.55, top, 0.2, 0.26, facing="-x")
    b.interactive("interactive_wedding_photo", [frame, image])
    # CP54: the radio on the sideboard (the toggle: its dial glows), a late programme.
    rparts, dial, knob = D.valve_radio(b, dict(m, wood=m["dark_wood"]), X1 - 0.02, 2.05, top)
    radio = b.interactive("interactive_radio", dial)
    for o in rparts + [knob]:
        o.parent = radio
        o["keep"] = True
    case, hands, second, _ = L.wall_clock(b, m, *CLOCK)
    clock = b.interactive("interactive_wall_clock", case)
    for o in hands:
        o.parent = clock
        o["keep"] = True
    second.name = "R404_ClockSecond"
    second.parent = clock
    second["keep"] = True
    page, rest = L.calendar(b, m, X1 - 0.003, 2.98, F + 1.22)
    cal = b.interactive("interactive_calendar", [page] + rest)
    ring = b.lathe("CalendarMark", m["red"], [(0.016, 0.0), (0.02, 0.0), (0.02, 0.0015), (0.016, 0.0015)], 0, 0, 0, 24)
    ring.data.transform(Matrix.Translation((X1 - 0.006, 2.975, F + 1.33)) @ Matrix.Rotation(-1.5708, 4, "Y"))
    ring.parent = cal
    ring["keep"] = True


def walls(b, m):
    """Bookcase by the window, a picture, the standard lamp, rug, heavy curtains, and
    an aspidistra in the corner by the door."""
    case, zs = L.bookcase(b, m, X0, X0 + 0.32, 0.6, 1.7, F)
    keys = ["book1", "book2", "book3", "book4", "book5", "book6"]
    books = []
    for k, z in enumerate(zs):
        books += L.shelf_of_books(b, m, X0 + 0.01, 0.63, 1.62 - 0.1 * (k % 2), z, 0.3, keys, seed=k * 5)
    # CP54: the bookcase is a thing to look at; one guide holds her unfinished letter.
    node = b.interactive("interactive_bookcase", case + books)
    letter = b.sheet("OldLetter", m["airmail"], X0 + 0.3, X0 + 0.33, 1.2, 1.36, zs[1] + 0.18, rot=1.5708, curl=0.004)
    b.rotate(letter, -1.4, (X0 + 0.31, 1.28, zs[1] + 0.18), "Y")
    b.interactive("interactive_old_letter", letter).parent = node
    A.place(b, "fancy_picture_frame_01", "R404_Picture", (X0 + 0.012, 2.95, F + 1.6), turn=A.DEG * 90,
            width=0.62, ground=False)
    _, shade = L.standard_lamp(b, m, *LAMP, F, SHADE)
    shade.name = "R404_LampShade"
    shade["keep"] = True
    shade.visible_shadow = False  # the bake light sits inside: let it shine through
    b.box("Rug", m["rug"], -1.3, 1.3, 1.3, 3.1, F, F + 0.012, 0.005)
    rod = b.cyl("CurtainRod", m["brass"], 0, 0.3, -(W + 0.6), W + 0.6, 0.014, 12)
    b.rotate(rod, 1.5708, (0, 0.3, 0), "Y")
    rod.data.transform(Matrix.Translation((0, 0, H + 0.2)))
    b.curtain("Curtain", m["curtain"], -W - 0.5, -W + 0.2, 0.3, F + 0.04, H + 0.18, folds=7, depth=0.05)
    b.curtain("Curtain", m["curtain"], W - 0.1, W + 0.5, 0.3, F + 0.04, H + 0.18, folds=6, depth=0.05)
    # The aspidistra in the corner by the door (CC0, decimated).
    A.place(b, "potted_plant_02", "R404_Plant", (1.85, 3.95, F), turn=A.DEG * 30, height=0.95, decimate=0.12)


def post(b):
    ob = bpy.data.objects
    ob["interactive_sideboard_drawer"]["closed"] = to_gltf(OPEN, 0, 0)
    ob["interactive_radio"]["on_color"] = "#ffb35a"
    ob["interactive_radio"]["on_light"] = 0.35
    # CP60 (D89): the realtime key, the street's night through the window (RoomHost).
    b.parent["key_light"] = {"at": to_gltf(0.0, -0.6, 0.5), "color": "#a9b8d6", "intensity": 1.0}
    # CP45: the loud clock ticks once a second, about the dial's centre.
    ob["R404_ClockSecond"]["spin"] = {"axis": [1, 0, 0], "pivot": to_gltf(*CLOCK), "rate": 0.10472, "step": 1.0}


def lights(bpy, add_light):
    """Bake lights: the amber standard lamp (key), the street's sodium glow from below
    through the window, a faint cool sky, the hallway under the door."""
    lx, ly = LAMP
    add_light("Lamp", "POINT", (lx, ly, F + SHADE[0] + 0.12), 60.0, kelvin_rgb(2300), 0.12)
    add_light("Street", "AREA", (0.0, 0.3, -0.75), 16.0, kelvin_rgb(2100), 1.3, rotation=(2.6, 0, 0))
    add_light("Night", "AREA", (0.0, 0.26, 0.05), 12.0, kelvin_rgb(7000), 1.4, rotation=(1.5708, 0, 0))
    add_light("Hall", "AREA", ((DOOR[0] + DOOR[1]) / 2, DEPTH + 0.25, F + 0.3), 20.0, kelvin_rgb(2800), 0.6,
              rotation=(-1.5708, 0, 0))
