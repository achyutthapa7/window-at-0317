"""Room 905, the radio room (07 §4; fiction), rebuilt as a real room (CP53, docs/08
§5): unsettling and mysterious. A dark room on the ninth floor: an old shortwave set on
a desk against the right wall, its dial dark until it is tuned (the toggle lights it at
runtime), headphones, a logbook and a notepad of numbers, cards from distant stations
on the wall, an aerial wire along the ceiling out of the window. Window-local space."""

import math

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
from .roomshell import CEIL_Z, FLOOR_Z, H, W, to_gltf

PREFIX = "R905"
BLEND = "room-905-radio-room"
X0, X1, DEPTH = -1.9, 1.9, 4.0
DOOR = (0.4, 1.2)
F = FLOOR_Z
TOP = F + 0.75
EXPOSURE = 1.0
SKY = 1.2

COLORS.update({"MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05)})


def palette():
    def card(c):
        return M.paper(c)

    return {
        "wall": M.image("grey_plaster_02", 2.0, 0x4C5058, 0.9, "Wall", 0.45),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xB0B0AC, 0.9, "Ceiling", 0.25),
        "floor": M.image("wooden_floor_02", 2.2, 0x40342C, 0.5, "Floor"),
        "trim": M.flat(0xA09C94, 0.45, "Trim"), "door": M.flat(0x3C3630, 0.5, "Door"),
        "wood": M.image("natural_walnut_veneer", 0.9, 0x523C2C, 0.45, "Walnut"),
        "dark_wood": M.image("natural_walnut_veneer", 0.9, 0x3A2A20, 0.45, "DarkWalnut"),
        "oak": M.image("oak_veneer_01", 0.9, 0x6A5240, 0.5, "Oak"), "paint": M.flat(0x5A5E62, 0.5, "Paint"),
        "bakelite": M.flat(0x3A2A1E, 0.35, "Bakelite"), "grille": M.image("rough_linen", 0.08, 0x2A2622, 0.9, "Grille"),
        "dial": M.flat(0xC8B890, 0.2, "DialGlass"), "steel": M.metal(0x707274, 0.4, "Steel"),
        "brass": M.metal(0xA88850, 0.35, "Brass"), "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"),
        "black": M.flat(0x1E1E20, 0.45, "Black"), "plastic": M.flat(0xD0CCC4, 0.4, "Plastic"),
        "wire": M.flat(0x30302C, 0.6, "Wire"), "valve": M.flat(0x8A9092, 0.1, "Valve"),
        "ledger": M.image("brown_leather", 0.25, 0x44302A, 0.6, "Ledger"), "paper": M.paper(0xE0DCD0, lines=True),
        "blanket": M.image("wool_boucle", 0.5, 0x3E4450, 0.95, "Blanket"), "sheet": M.image("cotton_jersey", 0.35, 0xB8BCC0, 0.95, "Sheet", 0.8),
        "rug": M.image("dirty_carpet", 1.2, 0x40363A, 1.0, "Rug"), "curtain": M.image("rough_linen", 0.6, 0x3E4450, 0.95, "Curtain"),
        "cushion": M.image("wool_boucle", 0.4, 0x3A3A3E, 0.95, "Cushion"), "leather": M.image("brown_leather", 0.3, 0x2A2220, 0.6, "Leather"),
        "card1": card(0xD6CCB2), "card2": card(0x6A86A8), "card3": card(0xA85A4A), "card4": card(0xC8C090),
        "book1": M.flat(0x44302A, 0.7, "Manual"), "book2": M.flat(0x2E3A44, 0.7, "Manual2"), "book3": M.flat(0x5A5040, 0.7, "Manual3"),
    }


def build(b):
    m = palette()
    b.room_prefix = PREFIX
    shell(b, m, X0, X1, DEPTH, DOOR, door_gap=0.012)
    P.radiator(b, m, -0.55, 0.55, 0.23, F + 0.15, F + 0.72)
    P.switch(b, m, 0.3, DEPTH, F + 1.05)
    radio(b, m)
    desk_things(b, m)
    room(b, m)
    merge_static(b)


def radio(b, m):
    """The set on its desk against the right wall: cabinet, grille, dial (the toggle),
    needle, knobs, valves glowing faintly through the vents on top."""
    P.desk(b, m, 1.25, X1, 0.9, 2.7, F)
    w, x0, x1 = m["bakelite"], 1.45, 1.88
    cab = b.box("Set", w, x0, x1, 1.25, 2.15, TOP, TOP + 0.34, 0.025, segments=3)
    grille = b.box("SetGrille", m["grille"], x0 - 0.004, x0 + 0.002, 1.3, 1.55, TOP + 0.05, TOP + 0.28, 0.004)
    knobs = []
    for y in (1.68, 1.85, 2.02):
        k = b.cyl("Knob", m["black"], 0, 0, 0, 0.035, 0.026, 20)
        k.data.transform(Matrix.Translation((x0 - 0.035, y, TOP + 0.09)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
        knobs.append(k)
    set_ = b.interactive("interactive_radio_set", cab)
    for o in [grille] + knobs:
        o.parent = set_
        o["keep"] = True
    dial = b.box("Dial", m["dial"], x0 - 0.006, x0 + 0.002, 1.6, 2.1, TOP + 0.19, TOP + 0.29, 0.003)
    needle = b.box("Needle", m["black"], x0 - 0.008, x0 - 0.006, 1.84, 1.847, TOP + 0.19, TOP + 0.29)
    node = b.interactive("interactive_tuning_dial", dial)
    needle.parent = node
    needle["keep"] = True
    valves = [b.lathe("Valve", m["valve"], [(0.0, 0.0), (r, 0.0), (r, h * 0.75), (r * 0.6, h), (0.0, h)], 1.7, y, TOP + 0.34, 16)
              for y, r, h in ((1.4, 0.02, 0.08), (1.5, 0.022, 0.1), (1.62, 0.018, 0.07), (1.74, 0.02, 0.09))]
    b.interactive("interactive_valves", valves)


def desk_things(b, m):
    """Headphones, the logbook and the notepad of numbers, the cards on the wall, the
    aerial wire from the window along the ceiling and down to the set."""
    cups = [b.lathe("EarCup", m["black"], [(0.0, 0.0), (0.045, 0.0), (0.05, 0.02), (0.04, 0.04), (0.0, 0.04)], 1.36, y, TOP, 20) for y in (2.29, 2.54)]
    band = P.cable(b, m["leather"], [(1.36, 2.29, TOP + 0.04), (1.37, 2.33, TOP + 0.12), (1.37, 2.415, TOP + 0.15),
                                     (1.37, 2.5, TOP + 0.12), (1.36, 2.54, TOP + 0.04)], r=0.008, name="Headband")
    node = b.interactive("interactive_headphones", cups)
    band.parent = node
    band["keep"] = True
    log = b.box("Log", m["ledger"], 1.3, 1.44, 0.98, 1.22, TOP, TOP + 0.025, 0.004)
    b.interactive("interactive_logbook", log)
    pad = b.sheet("Pad", m["paper"], 1.29, 1.43, 1.0, 1.18, TOP + 0.026, rot=0.05, curl=0.003)
    b.interactive("interactive_notepad", pad)
    pencil = b.cyl("Pencil", m["card4"], 0, 0, 0, 0.16, 0.004, 6)
    pencil.data.transform(Matrix.Translation((1.32, 1.22, TOP + 0.03)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    cards = []
    for i in range(18):
        r, c = divmod(i, 6)
        y, z = 1.0 + c * 0.27 + (0.03 if r % 2 else 0), F + 1.25 + r * 0.2
        card = b.panel("Card", m[f"card{(i * 5) % 4 + 1}"], [(X1 - 0.003, y, z), (X1 - 0.003, y + 0.2, z), (X1 - 0.003, y + 0.2, z + 0.14), (X1 - 0.003, y, z + 0.14)])
        b.rotate(card, 0.05 * math.sin(i * 1.9), (X1, y + 0.1, z + 0.07), "X")
        cards.append(card)
    b.interactive("interactive_station_cards", cards)
    wire = P.cable(b, m["wire"], [(W - 0.05, 0.08, CEIL_Z - 0.06), (1.0, 0.07, CEIL_Z - 0.055), (1.62, 0.08, CEIL_Z - 0.06),
                                  (1.62, 1.0, CEIL_Z - 0.08), (1.62, 1.99, CEIL_Z - 0.06), (1.62, 2.0, TOP + 0.6), (1.62, 1.99, TOP + 0.34)],
                   r=0.003, name="Wire")
    b.interactive("interactive_aerial_wire", wire)


def room(b, m):
    """The chair facing the set, a low bookcase of manuals, the narrow bed, the rug,
    curtains half drawn."""
    # CP61 (D89): the CC0 pieces: his chair at the set, a toolbox under the desk, a
    # second (older) set on the bookcase, a wall lamp over the bed, the clock, a box.
    A.place(b, "SchoolChair_01", "R905_Chair", (0.95, 1.72, F), turn=A.DEG * 90, height=0.9)
    A.place(b, "metal_toolbox", "R905_Toolbox", (1.62, 2.4, F), turn=-A.DEG * 80, height=0.28, decimate=0.3)
    A.place(b, "vintage_radio_transceiver", "interactive_old_set", (X0 + 0.17, 1.05, F + 0.9), turn=A.DEG * 90,
            width=0.45, decimate=0.12, col="Interactive", main="transceiver")
    A.place(b, "industrial_wall_lamp", "R905_WallLamp", (X0 + 0.07, 3.0, F + 1.45), turn=A.DEG * 90, height=0.32,
            ground=False, drop=("glass",))
    A.place(b, "wall_clock", "R905_Clock", (-0.6, DEPTH - 0.014, F + 1.95), width=0.28, ground=False, drop=("glass",))
    A.place(b, "cardboard_box_01", "R905_Box", (X0 + 0.22, 1.92, F), turn=0.2, height=0.3, decimate=0.1)
    case, zs = L.bookcase(b, m, X0, X0 + 0.3, 0.5, 1.6, F, h=0.9, shelves=2)
    for k, z in enumerate(zs):
        L.shelf_of_books(b, m, X0 + 0.01, 0.53, 1.56, z, 0.28, ["book1", "book2", "book3"], seed=k * 4)
    frame, mattress = P.bed(b, dict(m, oak=m["dark_wood"]), X0 + 0.02, X0 + 0.9, 2.2, DEPTH - 0.02, F)
    b.drape("Blanket", m["blanket"], X0 - 0.05, X0 + 0.97, 2.15, 3.55, F + 0.62, frame + [mattress], frames=34, res=30,
            wrinkle=0.01, thickness=0.02, stiffness=2.0)
    b.soft("Pillow", m["sheet"], X0 + 0.12, X0 + 0.78, 3.6, 3.92, F + 0.48, F + 0.6, 0.4, sag=0.01)
    b.box("Rug", m["rug"], -0.9, 0.9, 1.0, 2.6, F, F + 0.012, 0.005)
    rod = b.cyl("CurtainRod", m["black"], 0, 0.3, -(W + 0.5), W + 0.5, 0.012, 12)
    b.rotate(rod, math.pi / 2, (0, 0.3, 0), "Y")
    rod.data.transform(Matrix.Translation((0, 0, H + 0.2)))
    b.curtain("Curtain", m["curtain"], -W - 0.4, -W + 0.25, 0.3, F + 0.05, H + 0.18, folds=6, depth=0.045)
    b.curtain("Curtain", m["curtain"], W - 0.1, W + 0.4, 0.3, F + 0.05, H + 0.18, folds=5, depth=0.045)


def post(b):
    ob = bpy.data.objects
    # Tuned, the dial glows amber and lights the desk: the only light in the room.
    ob["interactive_tuning_dial"]["on_color"] = "#ffad4d"
    ob["interactive_tuning_dial"]["on_light"] = 0.7
    # CP61 (D89): the realtime key, the night through the window.
    b.parent["key_light"] = {"at": to_gltf(0.0, -0.6, 0.5), "color": "#9fb4dc", "intensity": 1.2}


def lights(bpy, add_light):
    """Bake lights: only the night through the window (the set is off at entry) and a
    thin line of hallway light under the door."""
    add_light("Night", "AREA", (0.0, 0.26, 0.05), 40.0, kelvin_rgb(7800), 1.4, rotation=(1.5708, 0, 0))
    add_light("Street", "AREA", (0.0, 0.3, -0.75), 6.0, kelvin_rgb(2200), 1.3, rotation=(2.6, 0, 0))
    add_light("Hall", "AREA", ((DOOR[0] + DOOR[1]) / 2, DEPTH + 0.25, F + 0.3), 14.0, kelvin_rgb(3000), 0.6,
              rotation=(-1.5708, 0, 0))
