"""Room 602, the sleepless bedroom (07 §4; fiction), rebuilt as the reference room
(CP51, docs/08 §5): a real bedroom at real scale, quiet and personal. Window-local
space (roomshell.py). Mira is a night-shift nurse who cannot sleep on her nights off:
cold phone glow, an unmade bed, the clock at 03:16, sticky notes counting nights.

Interactive objects are named `interactive_<what>` (brief §15 F); discoveries in
content/world/discoveries/602.ts point at them."""

import math

import bpy
from mathutils import Matrix

from . import materials as M
from . import assets as A
from . import props as P
from .furniture import merge_static
from .geometry import COLORS
from .night import kelvin_rgb
from .realshell import shell
from .roomshell import CEIL_Z, FLOOR_Z, H, W, to_gltf

PREFIX = "R602"
BLEND = "room-602-bedroom"
X0, X1, DEPTH = -2.1, 2.1, 4.4
DOOR = (-1.6, -0.8)
F = FLOOR_Z
NIGHT = F + 0.55  # nightstand top
FAN = (0.35, 2.6, CEIL_Z - 0.42)  # CP45: the ceiling fan over the bed's foot (hub centre)
DRAWER_OPEN = 0.2  # modelled open, closed at runtime by its `closed` extra
SKY = 1.4
EXPOSURE = 0.85  # a multiplier on the bake for the browser (build_room.py)
I = "Interactive"

COLORS.update({"MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5), "MAT_HeroGlass": (0x10, 0x14, 0x16, 0.05)})


def palette():
    def book(c):
        return M.flat(c, 0.7, "Cloth")

    return {
        "wall": M.image("grey_plaster_02", 2.0, 0x8E979C, 0.9, "Wall", 0.3),
        "ceiling": M.image("grey_plaster_02", 2.0, 0xD9D9D4, 0.9, "Ceiling", 0.2),
        "floor": M.image("wooden_floor_02", 2.2, 0x7A5A40, 0.45, "Floor"),
        "trim": M.flat(0xE2E0DA, 0.45, "Trim"),
        "door": M.flat(0xD1CDC4, 0.5, "Door"), "oak": M.image("oak_veneer_01", 0.9, 0x9A7452, 0.5, "Oak"),
        "dark_wood": M.image("natural_walnut_veneer", 0.9, 0x4A3526, 0.5, "Walnut"),
        "paint": M.flat(0xDAD8D1, 0.5, "Paint"),
        "brass": M.metal(0xA88850, 0.35, "Brass"), "chrome": M.metal(0xB8BCC0, 0.25, "Chrome"),
        "black": M.flat(0x1E1E21, 0.45, "Black"), "plastic": M.flat(0xE8E6E0, 0.4, "Plastic"),
        "sheet": M.image("cotton_jersey", 0.35, 0xC7CCD2, 0.95, "Sheet", 0.8),
        "duvet": M.image("rough_linen", 0.45, 0x52627A, 0.95, "Duvet"),
        "pillow": M.image("cotton_jersey", 0.35, 0xDCDEE0, 0.95, "Pillow", 0.8),
        "rug": M.image("dirty_carpet", 1.2, 0x5E504C, 1.0, "Rug"),
        "curtain": M.image("rough_linen", 0.6, 0x9AA3AE, 0.95, "Curtain"),
        "hoodie": M.image("cotton_jersey", 0.3, 0x3E4C40, 0.95, "Hoodie"),
        "shade": M.image("rough_linen", 0.3, 0xE4DAC6, 0.9, "Shade", 0.6), "note": M.paper(0xE8CF5E),
        "diary": M.image("brown_leather", 0.25, 0x6E2A2A, 0.6, "Leather"), "page": M.paper(0xEAE6DA, lines=True),
        "photo": M.paper(0x8FA6B8), "glass": M.flat(0xA0B0C0, 0.05, "Glass"),
        "ceramic": M.flat(0xE4E0D6, 0.3, "Ceramic"), "leaf": M.flat(0x4E6B3A, 0.7, "Leaf"),
        "pot": M.flat(0xA0583A, 0.8, "Terracotta"), "badge": M.paper(0xF0F0EC),
        "clock": M.emissive(0xFF3820, 3.0, "ClockFace"),
        "screen": M.emissive(0xB8D0FF, 6.0, "PhoneScreen"),
        "book1": book(0x3A4A62), "book2": book(0x7A3B30), "book3": book(0xC2B48E), "book4": book(0x2F3A34),
    }


def interactive(b, name, objs):
    return b.interactive(name, objs)


def build(b):
    m = palette()
    b.room_prefix = PREFIX
    shell(b, m, X0, X1, DEPTH, DOOR, door_gap=0.016)
    P.radiator(b, m, -0.55, 0.55, 0.23, F + 0.15, F + 0.72)
    P.switch(b, m, -0.62, DEPTH, F + 1.05)
    P.switch(b, m, 0.45, DEPTH, F + 0.3, name="Socket")
    bed(b, m)
    nightstand(b, m)
    desk(b, m)
    walls(b, m)
    fan(b, m)
    merge_static(b)


def bed(b, m):
    """The bed, head against the back wall, unmade: the duvet (cloth) pushed back."""
    frame, mattress = P.bed(b, m, 0.55, 1.95, 2.36, 4.38, F)
    top = F + 0.48
    pa = b.soft("Pillow", m["pillow"], 0.68, 1.22, 3.82, 4.24, top, top + 0.14, 0.4, sag=0.02)
    pb = b.soft("Pillow", m["pillow"], 1.32, 1.86, 3.9, 4.28, top, top + 0.12, 0.4, sag=0.02)
    b.rotate(pb, 0.35, (1.6, 4.1, 0))
    pillows = interactive(b, "interactive_pillows", [pa, pb])
    # Pushed back toward the pillows: a fold lifted across the bed before it falls.
    fold = lambda x, y: 0.16 * math.exp(-(((y - 3.35) / 0.14) ** 2)) * (1 + 0.3 * math.sin(x * 4.0))  # noqa: E731
    b.drape("Duvet", m["duvet"], 0.4, 2.1, 2.2, 3.65, top + 0.1, frame + [mattress, pillows],
            frames=40, res=40, wrinkle=0.008, thickness=0.03, shape=fold, stiffness=3.0)
    for dx in (0.0, 0.12):
        b.soft("Slipper", m["hoodie"], 0.32 + dx, 0.41 + dx, 2.7, 2.96, F, F + 0.05, 0.45)
    b.box("Rug", m["rug"], -0.45, 1.35, 1.15, 2.55, F, F + 0.012, 0.005)


def nightstand(b, m):
    """Nightstand (drawer modelled open), the clock facing the bed, the phone, water."""
    _, drawer = P.nightstand(b, m, -0.15, 0.35, 3.86, 4.32, F, drawer_open=DRAWER_OPEN)
    interactive(b, "interactive_nightstand_drawer", drawer)
    zb = F + 0.367
    badge = b.box("Badge", m["badge"], -0.05, 0.035, 3.7, 3.755, zb, zb + 0.003, 0.002)
    lanyard = b.box("Badge_Lanyard", m["badge"], 0.035, 0.2, 3.715, 3.73, zb, zb + 0.002)
    interactive(b, "interactive_id_card", [badge, lanyard])
    body, face = P.clock(b, m, 0.24, 4.16, NIGHT)
    interactive(b, "interactive_bedside_clock", face)
    body["keep"] = True
    body.name = "R602_ClockBody"
    pbody, screen = P.phone(b, m, 0.04, 3.98, NIGHT, rot=0.25)
    interactive(b, "interactive_phone", screen)
    pbody["keep"] = True
    pbody.name = "R602_PhoneBody"
    P.glass_of_water(b, m, -0.06, 4.2, NIGHT, name="R602_Glass_Water")["keep"] = True
    z = F + 0.22  # two paperbacks lying on the shelf under the drawer
    for k, (key, t) in enumerate((("book1", 0.03), ("book3", 0.025))):
        bk = b.box("Book", m[key], -0.03, 0.18, 3.92, 4.22, z, z + t, 0.003)
        b.rotate(bk, 0.15 * (k - 0.5), (0.07, 4.07, 0))
        z += t
    P.cable(b, m["black"], [(0.06, 4.06, NIGHT + 0.004), (0.2, 4.28, NIGHT + 0.004), (0.36, 4.33, NIGHT - 0.1),
                            (0.4, 4.37, F + 0.15), (0.45, 4.385, F + 0.3)])


def desk(b, m):
    """Desk under the window's left side (CC0 table), the chair turned out, the sleep
    diary open, the architect's lamp (CC0) bent over it, the encyclopedias (CC0)."""
    A.place(b, "wooden_table_02", "R602_Desk", (-1.52, 0.63, F), height=0.75, tex=512)
    dt = F + 0.75
    b.box("interactive_sleep_diary", m["diary"], -1.66, -1.36, 0.46, 0.68, dt, dt + 0.012, 0.003, col=I)
    b.sheet("interactive_diary_margin", m["page"], -1.65, -1.37, 0.47, 0.67, dt + 0.013, curl=0.006, col=I)
    # The lamp's head (its bulb) is the node: it glows, and the room's practical light
    # sits there; the arm is its part. Clamped to the desk's window edge, it leans over
    # the diary.
    A.place(b, "desk_lamp_arm_01", "interactive_desk_lamp", (-1.86, 0.36, dt), turn=-A.DEG * 75,
            height=0.55, col=I, tex=512, main="light", origin=True, decimate=0.4)
    P.mug(b, m, -1.2, 0.48, dt)
    A.place(b, "book_encyclopedia_set_01", "R602_Encyclopedias", (-1.93, 0.82, dt), turn=A.DEG * 90,
            width=0.32, tex=512, decimate=0.1)
    frame, image = P.frame_photo(b, m, -1.16, 0.78, dt, 0.13, 0.18)
    for o in (frame, image):
        b.rotate(o, math.pi + 0.3, (-1.16, 0.784, 0))
    interactive(b, "interactive_photograph", [image, frame])
    chair = P.chair(b, m, -1.5, 1.28, F, turn=0.45)
    b.drape("Hoodie", m["hoodie"], -1.78, -1.22, 1.22, 1.78, F + 0.95, chair, frames=34, res=26,
            wrinkle=0.02, thickness=0.012, pinned=lambda x, y: abs(y - 1.46) < 0.03 and abs(x + 1.5) < 0.18)
    notes = []
    for i in range(14):  # sticky notes above the desk, counting nights: a ragged grid
        row, col = divmod(i, 5)
        y = 0.4 + col * 0.11 + (0.02 if row % 2 else 0)
        z = dt + 0.34 + row * 0.11 + 0.01 * math.sin(i * 2.3)
        n = b.box("Note", m["note"], X0, X0 + 0.002, y, y + 0.076, z, z + 0.076)
        b.rotate(n, 0.06 * math.sin(i * 1.7), (X0, y + 0.038, z + 0.038), "X")
        notes.append(n)
    interactive(b, "interactive_sticky_notes", notes)


def walls(b, m):
    """The painted wardrobe (CC0) on the left wall, the shelf (CC0) on the right with
    her things, a framed print over the bed, the plant (CC0) on the sill, curtains
    drawn wide open."""
    A.place(b, "painted_wooden_cabinet_02", "R602_Wardrobe", (X0 + 0.3, 2.9, F), turn=A.DEG * 90,
            height=2.05, tex=1024)  # seen whole from the door: 1K colour, 512 normals
    sx = X1 - 0.13
    A.place(b, "Shelf_01", "R602_Shelf", (sx, 1.25, F), turn=-A.DEG * 90, height=1.85, tex=512)
    keys = ("book1", "book3", "book2", "book4", "book3", "book1")
    for k, (z, n, y0) in enumerate(((0.588, 9, 0.86), (0.837, 6, 1.12), (1.088, 11, 0.86))):
        # paperbacks on three of its boards (the model's boards at x 0.889), a little ragged
        spines = [(0.024 + 0.008 * ((i * 7 + k) % 3), 0.18 + 0.025 * ((i * 5 + k) % 4), keys[(i + k) % 6])
                  for i in range(n)]
        P.books(b, m, sx, y0, F + z, spines, depth=0.15, lean=0.18 if k == 1 else 0.0)
    A.place(b, "hanging_picture_frame_01", "interactive_print", (1.25, DEPTH - 0.006, F + 1.42),
            height=0.52, tex=512, drop=("glass",), ground=False, swap={"artwork": m["photo"]}, col=I)
    A.place(b, "potted_plant_04", "interactive_plant", (0.42, 0.14, -H), height=0.24, col=I, tex=512, decimate=0.6)
    rod = b.cyl("CurtainRod", m["black"], 0, 0.3, -(W + 0.65), W + 0.65, 0.012, 12)
    b.rotate(rod, math.pi / 2, (0, 0.3, 0), "Y")
    rod.data.transform(Matrix.Translation((0, 0, H + 0.2)))
    cl = b.curtain("Curtain", m["curtain"], -W - 0.6, -W + 0.05, 0.3, F + 0.06, H + 0.18, folds=6, depth=0.045)
    cr = b.curtain("Curtain", m["curtain"], W - 0.05, W + 0.6, 0.3, F + 0.06, H + 0.18, folds=6, depth=0.045)
    interactive(b, "interactive_curtains", [cl, cr])


def fan(b, m):
    """CP45, CC0 since CP59: the ceiling fan turning slowly over the bed's foot."""
    fx, fy, _ = FAN
    fan = A.place(b, "ceiling_fan", "R602_Fan", (fx, fy, CEIL_Z), width=1.1, tex=512, ground=False,
                   decimate=0.4)
    top = max(v.co.z for v in fan.data.vertices)
    fan.data.transform(Matrix.Translation((0, 0, CEIL_Z - top)))
    fan["keep"] = True


def post(b):
    """Parts that move or are picked with an interactive node, and the node extras."""
    ob = bpy.data.objects
    for child, parent in (("interactive_id_card", "interactive_nightstand_drawer"),
                          ("R602_ClockBody", "interactive_bedside_clock"), ("R602_PhoneBody", "interactive_phone")):
        ob[child].parent = ob[parent]
    ob["interactive_nightstand_drawer"]["closed"] = to_gltf(0, DRAWER_OPEN, 0)
    ob["interactive_desk_lamp"]["on_light"] = 0.7
    # CP59 (D89): the room's realtime key, the night through the window (RoomHost): it
    # gives the CC0 models' normal and roughness maps a light to answer.
    b.parent["key_light"] = {"at": to_gltf(0.0, -0.6, 0.55), "color": "#9fb4dc", "intensity": 1.6}
    # CP45: the fan turns about its down-rod: a lap in 8.5 s (07 §7: loops of 8 s or more).
    ob["R602_Fan"]["spin"] = {"axis": [0, 1, 0], "pivot": to_gltf(*FAN), "rate": 0.74}


def lights(bpy, add_light):
    """Bake lights: night through the window (sky and the city's glow) as a soft panel
    just inside the opening, the street's warm light from below on the ceiling, the
    phone's cold glow, the clock's red, the hallway under the door. Inside the glass:
    the bake's glass is opaque."""
    add_light("Night", "AREA", (0.0, 0.26, 0.05), 40.0, kelvin_rgb(7800), 1.4, rotation=(1.5708, 0, 0))
    add_light("Street", "AREA", (0.0, 0.3, -0.75), 12.0, kelvin_rgb(2200), 1.3, rotation=(2.6, 0, 0))
    add_light("Phone", "POINT", (0.04, 3.98, NIGHT + 0.06), 1.2, kelvin_rgb(9500), 0.03)
    add_light("Clock", "POINT", (0.32, 4.16, NIGHT + 0.045), 0.15, (1.0, 0.2, 0.1), 0.02)
    add_light("Hall", "AREA", ((DOOR[0] + DOOR[1]) / 2, DEPTH + 0.25, F + 0.3), 30.0, kelvin_rgb(2800), 0.6,
              rotation=(-1.5708, 0, 0))
