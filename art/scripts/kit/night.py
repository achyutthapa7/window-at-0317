"""Night fixtures (spec §7): the static lived-in window pattern, lamps, street.
Everything here is deterministic; the lit pattern is exported in slot extras so the
runtime (CP06) lights exactly the windows whose spill is baked."""

import math

from . import spec as S
from .slots import fnv1a

LIT_PERCENT = 25  # spec §7: 20-30% of slots
# Three temperature buckets (one material each, so 3 draw calls).
BUCKETS = {"warm": 2500, "mid": 2900, "cool": 3300}
STAIR_LIT_FLOORS = (2, 6, 9)  # timer lighting, about 3 landings
# Blender x, y: two on the pavement in front of facade A; two on the far (camera-side)
# pavement across the road, added at G1 review so the foreground is not a black band.
LAMPS = ((7.0, -5.2), (25.0, -5.2), (12.0, -25.6), (40.0, -25.6))
LAMP_H = 5.2


def lit_bucket(sid: str):
    """None when the slot is dark in the static pattern, otherwise its bucket."""
    h = fnv1a("lit:" + sid)
    if h % 100 >= LIT_PERCENT:
        return None
    return ("warm", "mid", "cool")[(h // 100) % 3]


def kelvin_rgb(k: float):
    """Approximate black-body colour (Tanner Helland), linear-ish 0..1."""
    t = k / 100.0
    r = 1.0 if t <= 66 else min(1.0, 1.292936 * (t - 60) ** -0.1332)
    g = 0.3900815 * math.log(t) - 0.6318414 if t <= 66 else 1.1298909 * (t - 60) ** -0.0755
    b = 1.0 if t >= 66 else (0.0 if t <= 19 else 0.5432068 * math.log(t - 10) - 1.1962541)
    srgb = [max(0.0, min(1.0, c)) for c in (r, g, b)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


def tiled(kit, key, x0, x1, y0, y1, z0, z1, tile):
    """Ground split into tiles so lightmap islands pack densely (a 150 m strip as one
    island wastes most of a square atlas)."""
    nx, ny = max(1, round((x1 - x0) / tile)), max(1, round((y1 - y0) / tile))
    for i in range(nx):
        for j in range(ny):
            ax, bx = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx
            ay, by = y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny
            kit.box(key, ax, bx, ay, by, z0, z1)


def street(kit):
    """Pavement along facades A and B, kerb, asphalt road, far ground (spec §6)."""
    pave, road, far = "BLD_Pavement|MAT_Pavement", "BLD_Road|MAT_Asphalt", "BLD_FarGround|MAT_Asphalt"
    tiled(kit, pave, -12, S.WIDTH + 12, -7.5, 0, -0.02, 0.0, 12)
    tiled(kit, pave, S.WIDTH, S.WIDTH + 12, 0, S.DEPTH + 10, -0.02, 0.0, 12)
    kit.box(pave, -12, S.WIDTH + 12, -7.65, -7.5, -0.15, 0.0)  # kerb
    tiled(kit, road, -60, S.WIDTH + 60, -22, -7.65, -0.17, -0.15, 12)
    # Camera-side pavement and kerb across the road (G1 review: foreground depth).
    kit.box(pave, -60, S.WIDTH + 60, -22.15, -22.0, -0.17, 0.0)  # kerb
    tiled(kit, pave, -60, S.WIDTH + 60, -28, -22.15, -0.02, 0.0, 12)
    # Far ground out to the sky sphere, so no edge shows (low lightmap density).
    for x0, x1, y0, y1 in ((-400, 400, -400, -28), (-400, -60, -28, 400), (S.WIDTH + 60, 400, -28, 400), (-60, S.WIDTH + 60, S.DEPTH + 10, 400)):
        tiled(kit, far, x0, x1, y0, y1, -0.17, -0.15, 100)


def lamps(kit):
    """Two pole lamps (geometry); their lights are added by the bake script."""
    for x, y in LAMPS:
        kit.cylinder("BLD_RoofProps|MAT_Steel", x, y, 0, LAMP_H, 0.07, segments=10)
        kit.box("BLD_RoofProps|MAT_Steel", x - 0.05, x + 0.05, y, y + 0.9, LAMP_H - 0.1, LAMP_H)
        kit.box("BLD_LampHeads|MAT_LampHead", x - 0.18, x + 0.18, y + 0.55, y + 1.05, LAMP_H - 0.2, LAMP_H - 0.1)
