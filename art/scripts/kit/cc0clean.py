"""No text, logos or brand marks in textures (art/textures/LICENSES.md, CP61). Some CC0
models carry them: a maker's engraving, a lens ring, a name on a strap, labels, travel
stickers. Each such region is painted out at import (assets._shrink, before scaling)
with the median colour of a thin ring just outside it, so every build is clean and the
downloaded files stay as fetched. Rectangles in the 1K image's pixels, from the top left
(x0, y0, x1, y1). Dial numbers and scale marks are kept: they read as markings, not words.
"""

import numpy as np

MASKS = {
    "Camera_01_body_diff": (
        (612, 556, 905, 694),  # the maker's name, town, country and serial on the top plate
        (396, 250, 452, 288),  # "DIN ASA" on the film dial
        (830, 424, 935, 452),  # "close - zu" round the rewind knob
        (830, 512, 935, 548),  # "open - auf"
    ),
    "Camera_01_lens_body_diff": (
        (10, 206, 610, 234),  # the lens's maker, model and serial
        (436, 46, 480, 68),  # "feet"
    ),
    "Camera_01_strap_diff": ((628, 840, 716, 872),),  # a name written on the strap
    "vintage_radio_transceiver_diff": (
        (302, 132, 372, 170),  # the maker's label plate
        (612, 655, 650, 676),  # "24V"
        (696, 660, 764, 684),  # "kHz"
    ),
    "vintage_radio_transceiver_accessories_diff": (
        (922, 822, 982, 856),  # the microphone's label
        (736, 990, 808, 1024),  # the speaker's label
    ),
    "vintage_electric_kettle_diff": ((750, 190, 856, 218),),  # "THERMOMETER" on the dial
    "vintage_suitcase_02_diff": (
        (540, 268, 812, 602),  # the travel stickers on the lid
        (38, 258, 88, 404),  # two stickers on the side
        (196, 122, 340, 178),
    ),
}


def clean(img):
    """Paints out the image's listed regions (once): the median of a 6 px ring round each."""
    # The glTF importer names an image by its file without the resolution ("_1k").
    rects = MASKS.get(img.name.rsplit(".", 1)[0].removesuffix("_1k"))
    if not rects or img.get("cleaned"):
        return
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    for x0, y0, x1, y1 in rects:
        # Scaled to this image's size, and flipped: Blender's rows start at the bottom.
        sx, sy = w / 1024, h / 1024
        c0, c1 = int(x0 * sx), int(x1 * sx)
        r0, r1 = h - int(y1 * sy), h - int(y0 * sy)
        R0, R1, C0, C1 = max(0, r0 - 6), min(h, r1 + 6), max(0, c0 - 6), min(w, c1 + 6)
        ring = np.ones((R1 - R0, C1 - C0), dtype=bool)
        ring[r0 - R0:r1 - R0, c0 - C0:c1 - C0] = False
        px[r0:r1, c0:c1] = np.median(px[R0:R1, C0:C1][ring], axis=0)
    img.pixels.foreach_set(px.ravel())
    img.pack()
    img["cleaned"] = True
