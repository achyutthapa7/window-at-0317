"""Window frame kit (spec §4.3-4.4): one mesh per variant, modelled once around the
origin in window-local space (opening centre at 0, frame plane y = 0, outward -Y).
The runtime instances them at the slot locators (one InstancedMesh per variant)."""

from . import spec as S

VARIANTS = {
    # profile width, depth (m)
    "steel": (0.035, 0.05),
    "upvc": (0.065, 0.07),
    "wood": (0.055, 0.065),
}
TRANSOM = 0.35  # fixed top light (spec §4.3)


def frame(kit, variant: str):
    p, d = VARIANTS[variant]
    key = f"FRAME_{variant}|MAT_Frame_{variant.capitalize()}"
    w, h = S.WIN_W / 2, S.WIN_H / 2
    y0, y1 = -d / 2, d / 2
    kit.box(key, -w, w, y0, y1, h - p, h)  # head
    kit.box(key, -w, w, y0, y1, -h, -h + p)  # sill rail
    kit.box(key, -w, -w + p, y0, y1, -h, h)  # jambs
    kit.box(key, w - p, w, y0, y1, -h, h)
    zt = h - TRANSOM
    kit.box(key, -w, w, y0, y1, zt - p / 2, zt + p / 2)  # transom
    kit.box(key, -p / 2, p / 2, y0, y1, -h, zt)  # meeting stiles of the two casements
    # Casement sash frames (thinner, slightly proud of the outer frame).
    s = p * 0.6
    for a, b in ((-w + p, -p / 2), (p / 2, w - p)):
        kit.box(key, a, b, y0 - 0.01, y0 + 0.02, zt - p / 2 - s, zt - p / 2)
        kit.box(key, a, b, y0 - 0.01, y0 + 0.02, -h + p, -h + p + s)


def frames(kit):
    for variant in VARIANTS:
        frame(kit, variant)
