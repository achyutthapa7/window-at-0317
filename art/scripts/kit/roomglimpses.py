"""The glimpse sets (CP61, D88's known gap; fiction): one small dressed room behind
each of the 12 glimpse windows (content/world/windows.ts GLIMPSE_SLOTS), in one GLB,
`npm run art:room glimpses`. Each set is built in window-local space, joined per
material, and parented to an empty `GLIMPSE_<id>` spaced SPACING metres apart along
x, so their bakes never see each other. The runtime (scene/building/GlimpseSet.tsx)
shows only the opened set, at its window's locator, with that empty moved to zero.

Mist on the pencil window's glass is named `GL_pencil_Glass*` (not baked; the
runtime gives it translucent materials)."""

import bpy

from . import glimpse_sets as S1
from . import glimpse_sets2 as S2
from . import materials as M
from .night import kelvin_rgb
from .realshell import shell
from .roomshell import CEIL_Z, FLOOR_Z

PREFIX = "GL"
BLEND = "glimpses"
WINDOW = False
LM_SIZE = 1024  # 12 small sets seen through glass: kept within the room budgets
ALBEDO_SIZE = 2048
SKY = 0.6
EXPOSURE = 1.0
SPACING = 6.0
X0, X1 = -1.7, 1.7
DOOR = (0.7, 1.5)
# id, its set, the wall's tint, its main light (x, y, z, energy, kelvin), lamp lit
SETS = (
    ("ironing", S1.ironing, 0xD8C9A8, (0.1, 1.3, CEIL_Z - 0.75, 60, 2900)),
    ("cat", S1.cat, 0x8E9A86, (-0.55, 2.1, FLOOR_Z + 0.95, 28, 2600)),
    ("chess", S1.chess, 0x9C8B7A, (0.0, 1.05, CEIL_Z - 0.95, 45, 2700)),
    ("stars", S1.stars, 0x9DB2C8, (0.0, 1.4, CEIL_Z - 0.75, 55, 3300)),
    ("piano", S1.piano, 0x5E6E5A, (0.5, S1.DEPTH - 0.4, FLOOR_Z + 1.55, 30, 2700)),
    ("suitcase", S1.suitcase, 0xB7A99A, (1.1, S1.DEPTH - 0.3, FLOOR_Z + 0.85, 30, 2700)),
    ("uniform", S2.uniform, 0xA9B4B0, (0.2, 1.4, CEIL_Z - 0.75, 50, 3500)),
    ("plants", S2.plants, 0xC9C2B0, (-0.9, S1.DEPTH - 0.4, FLOOR_Z + 1.3, 40, 4200)),
    ("pencil", S2.pencil, 0xC4C8C4, (0.2, 1.2, CEIL_Z - 0.75, 45, 3200)),
    ("numbers", S2.numbers, 0x7E8A9A, (0.1, 0.4, FLOOR_Z + 0.95, 6, 2400)),
    ("dancing", S2.dancing, 0xD9CBB0, (-0.2, 1.4, CEIL_Z - 0.75, 60, 3000)),
    ("candle", S2.candle, 0x6E625A, (-0.12, 0.95, FLOOR_Z + 0.85, 4, 1800)),
)


def palette():
    flat, paper = M.flat, M.paper
    return {
        "floor": M.image("wooden_floor_02", 2.2, 0x7A5A40, 0.45, "Floor"),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xD9D6CE, 0.9, "Ceiling", 0.2),
        "trim": flat(0xE2E0DA, 0.45, "Trim"), "door": flat(0xD1CDC4, 0.5, "Door"),
        "brass": M.metal(0xA88850, 0.35, "Brass"), "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"),
        "black": flat(0x1E1E21, 0.45, "Black"), "oak": M.image("oak_veneer_01", 0.9, 0x9A7452, 0.5, "Oak"),
        "dark_wood": M.image("natural_walnut_veneer", 0.9, 0x4A3526, 0.5, "Walnut"),
        "paint": flat(0xDAD6CC, 0.5, "Paint"), "sheet": M.image("cotton_jersey", 0.35, 0xD8D8D4, 0.95, "Sheet", 0.8),
        "shade": M.image("rough_linen", 0.3, 0xE4DAC6, 0.9, "Shade", 0.6), "ceramic": flat(0xE4E0D6, 0.3, "Ceramic"),
        "photo": paper(0x8FA6B8), "glass": flat(0xA0B0C0, 0.05, "Glass"), "page": paper(0xEAE6DA, lines=True),
        "rug": M.image("dirty_carpet", 1.2, 0x6A5A50, 1.0, "Rug"),
        "shirt": M.image("cotton_jersey", 0.3, 0xEEEEEA, 0.95, "Shirt", 0.6),
        "shirt_blue": M.image("cotton_jersey", 0.3, 0xA8BCD4, 0.95, "Shirt", 0.6),
        "jar": flat(0x9AB0B0, 0.15, "Jar"), "pen_blue": flat(0x2A4A8A, 0.4, "Pen"), "pen_red": flat(0xA0302A, 0.4, "Pen"),
        "dead_leaf": flat(0x6A5638, 0.8, "DeadLeaf"), "leaf": flat(0x3E5E34, 0.7, "Leaf"),
        "fur": M.image("wool_boucle", 0.15, 0x8A8C8E, 1.0, "Fur", 0.7), "fur_dark": flat(0x5A5C5E, 0.9, "FurDark"),
        "square_light": flat(0xE2D2B0, 0.4, "Square"), "square_dark": flat(0x5A3E2A, 0.4, "Square"),
        "piece_white": flat(0xEDE6D6, 0.3, "Piece"), "piece_black": flat(0x23201E, 0.3, "Piece"),
        "book1": flat(0x3A4A62, 0.7, "Cloth"), "book2": flat(0x7A3B30, 0.7, "Cloth"), "book3": flat(0xC2B48E, 0.7, "Cloth"),
        "duvet_kid": M.image("rough_linen", 0.45, 0xD9A84E, 0.95, "Duvet"), "pillow": M.image("cotton_jersey", 0.35, 0xDCDEE0, 0.95, "Pillow", 0.8),
        "duvet": M.image("rough_linen", 0.45, 0x6A7A8E, 0.95, "Duvet"),
        "glow": M.emissive(0xD8F5B0, 1.6, "GlowStar"), "toy_red": flat(0xB0402E, 0.5, "Toy"),
        "rug_kid": M.image("dirty_carpet", 1.0, 0x5E7A9A, 1.0, "Rug"),
        "piano": M.image("natural_walnut_veneer", 0.9, 0x2E2018, 0.25, "Piano"), "ivory": flat(0xEDE8DA, 0.3, "Ivory"),
        "peg": flat(0xC9A878, 0.6, "Peg"), "passport": flat(0x5A1E22, 0.6, "Passport"),
        "jumper": M.image("wool_boucle", 0.25, 0x3A5A9A, 1.0, "Jumper", 0.8), "tunic": M.image("cotton_jersey", 0.3, 0x8FB5D0, 0.9, "Tunic", 0.7),
        "lanyard": flat(0x2E4A8A, 0.6, "Lanyard"), "badge": paper(0xF0F0EC), "grow": M.emissive(0xB070FF, 3.0, "Grow"),
        "mist": flat(0xC8CED4, 0.3, "Mist"), "mist_line": flat(0x60686E, 0.2, "MistLine"),
        "mist_clear": flat(0x30383E, 0.1, "MistClear"), "plastic_red": flat(0x9A2E2A, 0.4, "Plastic"),
        "dial": M.emissive(0xFFB060, 1.2, "Dial"), "fridge": flat(0xE6E4DC, 0.3, "Fridge"),
        "towel": M.image("cotton_jersey", 0.2, 0xC24A3A, 0.95, "Towel", 0.7), "card": paper(0xF2E8DA),
        "envelope": paper(0xE8DFC8, lines=True), "wax": flat(0xF2EEE2, 0.5, "Wax"),
        "flame": M.emissive(0xFFB050, 8.0, "Flame"), "iron": flat(0x6A8AA0, 0.35, "IronBody"),
    }


def build(b):
    base = palette()
    b.room_prefix = PREFIX
    for k, (gid, dress, wall, _) in enumerate(SETS):
        m = dict(base, wall=M.image("grey_plaster_02", 2.0, wall, 0.9, "Wall", 0.3))
        before = {o.as_pointer() for o in bpy.data.objects}
        shell(b, m, X0, X1, S1.DEPTH, DOOR)
        dress(b, m)
        group(b, gid, k, [o for o in bpy.data.objects if o.as_pointer() not in before and o.type == "MESH"])


def group(b, gid, k, objs):
    """Joins a set's objects per material (the mist panels by name) under its empty."""
    empty = bpy.data.objects.new(f"GLIMPSE_{gid}", None)
    bpy.context.scene.collection.objects.link(empty)
    empty.parent = b.parent
    empty.location = (k * SPACING, 0.0, 0.0)
    groups = {}
    for o in objs:
        key = o.name.split(".")[0] if "Glass" in o.name else (o.data.materials[0].name if o.data.materials else "none")
        groups.setdefault(key, []).append(o)
    for key, part in groups.items():
        label = key if "Glass" in key else key.replace("MAT_", "")
        joined = b.join(f"GL_{gid}_{label}", part)
        joined.parent = empty
        joined.matrix_parent_inverse.identity()
        joined["keep"] = True


def post(b):
    pass


def lights(bpy, add_light):
    """Each set's own light at its offset: the lamp or ceiling light that makes it a
    lit window, a little night through the glass."""
    for k, (gid, _, _, (x, y, z, energy, kelvin)) in enumerate(SETS):
        ox = k * SPACING
        add_light(f"{gid}_Lamp", "POINT", (ox + x, y, z), energy, kelvin_rgb(kelvin), 0.12)
        add_light(f"{gid}_Night", "AREA", (ox, 0.26, 0.05), 6.0, kelvin_rgb(7800), 1.4, rotation=(1.5708, 0, 0))
