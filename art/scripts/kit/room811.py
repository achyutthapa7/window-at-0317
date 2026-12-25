"""Room 811, the study with letters (07 §4; fiction), rebuilt as a real room (CP52,
docs/08 §5): mysterious and intellectual. A retired postman's study: a desk with a
green banker's lamp (off in the bake; the toggle lights it at runtime), bundles of
returned letters, a ledger, a sorting case of pigeonholes from the old depot, a
district map with pins, his bag and cap by the door, and paper everywhere."""

import bpy
from mathutils import Matrix

from . import assets as A
from . import living as L
from . import materials as M
from . import props as P
from . import study as S
from . import typewriter as T
from .furniture import merge_static
from .geometry import COLORS
from .night import kelvin_rgb
from .realshell import shell
from .roomshell import CEIL_Z, FLOOR_Z, H, W, to_gltf

PREFIX = "R811"
BLEND = "room-811-study"
X0, X1, DEPTH = -2.0, 2.0, 4.2
DOOR = (0.9, 1.7)
F = FLOOR_Z
TOP = F + 0.76  # desk top
COMPARTMENT = 0.28  # how far the hidden drawer is pulled out in the bake (CP54)
EXPOSURE = 1.0
SKY = 1.4

COLORS.update({"MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05)})


def palette():
    def cloth(c):
        return M.flat(c, 0.75, "Cloth")

    return {
        "wall": M.image("grey_plaster_02", 2.0, 0x68726A, 0.9, "Wall", 0.35),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xC8C8C0, 0.9, "Ceiling", 0.2),
        "floor": M.image("wooden_floor_02", 2.2, 0x4E3A2A, 0.45, "Floor"),
        "trim": M.flat(0xB8B4A8, 0.45, "Trim"), "door": M.flat(0x4A3E34, 0.5, "Door"),
        "dark_wood": M.image("natural_walnut_veneer", 0.9, 0x4A3224, 0.45, "Walnut"),
        "oak": M.image("oak_veneer_01", 0.9, 0x7A5A40, 0.5, "Oak"), "paint": M.flat(0xC8C2B2, 0.5, "Paint"),
        "brass": M.metal(0xB08C48, 0.35, "Brass"), "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"),
        "black": M.flat(0x1E1E20, 0.45, "Black"), "plastic": M.flat(0xD8D4C8, 0.4, "Plastic"),
        "green_glass": M.flat(0x1E5A3A, 0.15, "GreenGlass"), "envelope": M.paper(0xD8D0BC),
        "red": M.flat(0xA02620, 0.6, "RedInk"), "ledger": M.image("brown_leather", 0.25, 0x2E3A52, 0.6, "Ledger"),
        "page": M.paper(0xE6E0D2, lines=True), "paper": M.paper(0xE0DCD0), "folder": M.flat(0x8A7A5A, 0.8, "Folder"),
        "lens": M.flat(0x9CA8B0, 0.05, "Glass"), "map": M.paper(0xC8BC98), "canvas": M.image("rough_linen", 0.4, 0x6A5E46, 0.95, "Canvas"),
        "leather": M.image("brown_leather", 0.3, 0x5A3A24, 0.6, "Leather"), "navy": M.image("wool_boucle", 0.3, 0x222A40, 0.9, "Navy"),
        "rug": M.image("dirty_carpet", 1.2, 0x3C463E, 1.0, "Rug"), "blind": M.flat(0xC4BCA8, 0.8, "Blind"),
        "cream": M.paper(0xEAE2CC),
        "book1": cloth(0x3A3A2E), "book2": cloth(0x5A3A2A), "book3": cloth(0x2E3A4A), "book4": cloth(0x6A5A3A),
    }


def build(b):
    m = palette()
    b.room_prefix = PREFIX
    shell(b, m, X0, X1, DEPTH, DOOR, door_gap=0.012)
    P.radiator(b, m, -0.55, 0.55, 0.23, F + 0.15, F + 0.72)
    P.switch(b, m, 0.8, DEPTH, F + 1.05)
    desk(b, m)
    case(b, m)
    walls(b, m)
    merge_static(b)


def desk(b, m):
    """The desk against the left wall: lamp, letters, the one letter apart, ledger."""
    P.desk(b, m, X0 + 0.02, -1.25, 0.45, 2.05, F, h=0.76)
    b.box("Pedestal", m["dark_wood"], X0 + 0.04, -1.32, 1.45, 2.0, F, TOP - 0.03, 0.004)
    for k in range(1, 3):
        z = F + 0.06 + k * 0.22
        b.box("PedestalDrawer", m["dark_wood"], -1.335, -1.32, 1.48, 1.97, z, z + 0.2, 0.004)
        b.box("PedestalPull", m["brass"], -1.35, -1.335, 1.69, 1.76, z + 0.09, z + 0.11, 0.003)
    # CP54: the lowest drawer has no pull (a hidden compartment, modelled open by
    # COMPARTMENT toward +x; closed at runtime by its `closed` extra until it is found).
    o, z = COMPARTMENT, F + 0.06
    drawer = [b.box("Compartment", m["dark_wood"], -1.335 + o, -1.32 + o, 1.48, 1.97, z, z + 0.2, 0.004),
              b.box("CompartmentBox", m["dark_wood"], -1.8 + o, -1.335 + o, 1.5, 1.95, z + 0.01, z + 0.02),
              b.box("CompartmentSide", m["dark_wood"], -1.8 + o, -1.335 + o, 1.5, 1.515, z + 0.02, z + 0.15),
              b.box("CompartmentSide", m["dark_wood"], -1.8 + o, -1.335 + o, 1.935, 1.95, z + 0.02, z + 0.15)]
    node = b.interactive("interactive_hidden_compartment", drawer)
    card = b.sheet("Postcard", m["envelope"], -1.62 + o, -1.48 + o, 1.6, 1.8, z + 0.021, rot=0.2, curl=0.003)
    slip = b.sheet("Slip", m["cream"], -1.7 + o, -1.6 + o, 1.72, 1.86, z + 0.024, rot=-0.3, curl=0.002)
    for p in (card, slip):
        p.parent = node
        p["keep"] = True
    A.place(b, "dining_chair_02", "R811_Chair", (-0.98, 1.22, F), turn=1.9, height=0.95, decimate=0.2)
    stand, shade = S.bankers_lamp(b, m, -1.75, 1.78, TOP)
    lamp = b.interactive("interactive_bankers_lamp", shade)
    for o in stand:
        o.parent = lamp
        o["keep"] = True
    envs, bands = [], []
    for i in range(6):
        x = -1.88 + (i % 3) * 0.19
        y = 0.58 + (i // 3) * 0.14 + S.rnd(i, 1) * 0.02
        e, band = S.bundle(b, m, x, y, TOP, 0.03 + S.rnd(i, 2) * 0.06, 0.08 * (S.rnd(i, 4) - 0.5))
        envs.append(e)
        bands.append(band)
    letters = b.interactive("interactive_letter_bundles", envs)
    tied = b.join("R811_LetterBands", bands)
    tied.parent = letters
    tied["keep"] = True
    b.interactive("interactive_letter_307", b.sheet("Letter307", m["cream"], -1.58, -1.4, 1.52, 1.64, TOP + 0.001, rot=0.2, curl=0.004))
    ledger = b.box("Ledger", m["ledger"], -1.66, -1.36, 1.08, 1.42, TOP, TOP + 0.02, 0.004)
    page = b.sheet("LedgerPage", m["page"], -1.65, -1.37, 1.09, 1.41, TOP + 0.021, curl=0.004)
    node = b.interactive("interactive_ledger", ledger)
    page.parent = node
    page["keep"] = True
    # CP54: the typewriter, a sheet still in it. CP60: modelled properly (kit/typewriter.py).
    b.interactive("interactive_typewriter", T.typewriter(b, m, -1.82, 1.2, TOP))
    ring, handle, lens = S.magnifier(b, m, -1.45, 0.92, TOP)
    mag = b.interactive("interactive_magnifier", ring)
    for o in (handle, lens):
        o.parent = mag
        o["keep"] = True


def case(b, m):
    """The pigeonhole case from the depot on its cabinet, left of the door."""
    b.box("CaseCabinet", m["dark_wood"], -1.7, 0.5, 3.86, 4.2, F, F + 0.85, 0.006)
    parts, held, labels = S.sorting_case(b, m, -1.7, 0.5, 3.86, 4.2, F + 0.85, F + 1.95)
    node = b.interactive("interactive_sorting_case", parts)
    for o in held + labels:
        o.parent = node
        o["keep"] = True


def walls(b, m):
    """The district map and its pins, the bag and cap by the door, paper everywhere,
    a shelf of reference books, the rug and a half-lowered blind."""
    sheet, pins = S.wall_map(b, m, X1 - 0.004, 0.8, 2.0, F + 1.15, F + 1.95)
    node = b.interactive("interactive_district_map", sheet)
    for p in pins:
        p.parent = node
        p["keep"] = True
    bag, hook, cap = S.bag_and_cap(b, m, X1, 2.8, F + 1.52)
    node = b.interactive("interactive_postbag", bag)
    for o in hook + cap:
        o.parent = node
        o["keep"] = True
    # CP60 (D89): a CC0 painted cabinet under the map, the depot's archive boxes by the case.
    A.place(b, "painted_wooden_cabinet", "R811_Cabinet", (X1 - 0.21, 1.4, F), turn=-A.DEG * 90, height=0.72,
            tex=1024)
    A.place(b, "cardboard_box_01", "R811_Box", (0.95, 3.75, F), turn=0.15, height=0.3, decimate=0.1)
    A.place(b, "cardboard_box_01", "R811_Box", (0.9, 3.72, F + 0.3), turn=-0.2, height=0.28, decimate=0.1)
    for i, (x, y, rot) in enumerate(((-1.8, 2.35, 0.1), (-1.8, 2.7, -0.2), (-1.45, 2.5, 0.4), (0.7, 3.55, 0.0),
                                     (1.6, 0.45, 0.3), (1.65, 2.15, -0.1), (X1 - 0.22, 1.4, 0.05))):
        z = F + 0.72 if i == 6 else F
        S.paper_stack(b, m, x, y, z, 0.12 + S.rnd(i, 7) * 0.35, rot)
    for i in range(9):  # loose sheets on the floor
        x, y = -0.6 + S.rnd(i, 8) * 1.8, 1.6 + S.rnd(i, 9) * 1.8
        b.sheet("Loose", m["paper"], x, x + 0.21, y, y + 0.297, F + 0.013 + 0.001 * i, rot=S.rnd(i, 2) * 3, curl=0.004)
    shelf_z = F + 1.35
    b.box("WallShelf", m["dark_wood"], X0, X0 + 0.24, 2.3, 3.4, shelf_z - 0.025, shelf_z, 0.004)
    L.shelf_of_books(b, m, X0 + 0.01, 2.32, 3.38, shelf_z, 0.22, ["book1", "book2", "book3", "book4"], seed=3)
    # CP60 (D89): the CC0 pieces of his study: the depot's wall clock over the case, a
    # factory pendant (off), a basket of letters by the desk and a plant on the sill.
    A.place(b, "wall_clock", "interactive_depot_clock", (-0.6, DEPTH - 0.014, F + 2.3), width=0.3, ground=False,
            drop=("glass",), col="Interactive")
    lamp = A.place(b, "hanging_industrial_lamp", "R811_Pendant", (0.1, 2.3, CEIL_Z), height=0.8, ground=False,
                   drop=("glass",), decimate=0.3)
    lamp.data.transform(Matrix.Translation((0, 0, CEIL_Z - max(v.co.z for v in lamp.data.vertices))))
    A.place(b, "wicker_basket_02", "R811_Basket", (-1.05, 2.35, F), turn=0.4, width=0.4, decimate=0.15)
    A.place(b, "potted_plant_04", "R811_Plant", (0.48, 0.14, -H), height=0.22, decimate=0.3)
    b.box("Rug", m["rug"], -0.9, 1.1, 1.5, 3.4, F, F + 0.012, 0.005)
    for k in range(14):  # the venetian blind, lowered a third of the way
        z = H - 0.05 - k * 0.04
        slat = b.box("BlindSlat", m["blind"], -W - 0.03, W + 0.03, 0.24, 0.28, z - 0.003, z, 0.001)
        b.rotate(slat, 0.35, (0, 0.26, z), "X")
    b.box("BlindRail", m["blind"], -W - 0.05, W + 0.05, 0.23, 0.29, H + 0.02, H + 0.07, 0.004)


def post(b):
    ob = bpy.data.objects
    # The shade glows its own green when lit, with a warm bulb under it.
    ob["interactive_bankers_lamp"]["on_color"] = "#5fbf7a"
    ob["interactive_bankers_lamp"]["on_light"] = 1.2
    ob["interactive_hidden_compartment"]["closed"] = to_gltf(-COMPARTMENT, 0, 0)
    # CP60 (D89): the realtime key, the cold night through the half-lowered blind.
    b.parent["key_light"] = {"at": to_gltf(0.0, -0.6, 0.4), "color": "#9fb4dc", "intensity": 1.4}


def lights(bpy, add_light):
    """Bake lights: only the cold night through the window (the lamp is off), a faint
    sky from above the street, and the hallway under the door."""
    add_light("Night", "AREA", (0.0, 0.26, 0.05), 45.0, kelvin_rgb(7200), 1.4, rotation=(1.5708, 0, 0))
    add_light("Sky", "AREA", (0.0, 0.3, 0.6), 10.0, kelvin_rgb(9000), 1.2, rotation=(1.2, 0, 0))
    add_light("Hall", "AREA", ((DOOR[0] + DOOR[1]) / 2, DEPTH + 0.25, F + 0.3), 18.0, kelvin_rgb(2800), 0.6,
              rotation=(-1.5708, 0, 0))
