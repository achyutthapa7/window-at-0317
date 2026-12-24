"""Dimensions from docs/art/BUILDING_SPEC.md (approved 2026-12-23). Metres, Blender Z-up.

Facade A faces -Y (outer frame face at y = 0), facade B faces +X (x = WIDTH).
Origin: pavement level, bottom-left corner of facade A's outer face (spec §2).
"""

GROUND_H = 4.2
FLOOR_H = 3.0
FLOORS = 11
SLAB = 0.25
PARAPET_H = 1.1
ROOF_Z = GROUND_H + FLOORS * FLOOR_H  # 37.2, top of the roof slab
TOP_Z = ROOF_Z + PARAPET_H  # 38.3

BAY_A = 3.6
BAYS_A = 9
BAY_B = 3.4
BAYS_B = 4
WIDTH = BAY_A * BAYS_A  # 32.4
DEPTH = BAY_B * BAYS_B  # 13.6

BAND_H = 0.30  # slab-edge band
COLUMN_W = 0.35
INFILL_RECESS = 0.06  # brick sits behind the frame face
WALL_T = 0.25

WIN_W, WIN_H = 1.50, 1.60
SILL_ABOVE_FLOOR = 0.90
REVEAL = 0.22  # outer (infill) face -> window frame plane
SILL_PROJECT = 0.05

LOGGIA_BAYS_A = {2, 5, 8}
LOGGIA_BAYS_C = {3, 7}  # rear balconies (CP37, 07 §3)
FIRE_ESCAPE_BAY_C = 9  # steel escape stair down the rear's last bay
LOGGIA_DEPTH = 1.2
LOGGIA_PARAPET_H = 1.0
DOOR_W, DOOR_H = 0.9, 2.2

STAIR = {"x0": -4.2, "x1": 0.0, "y0": 0.8, "y1": 5.8, "extra": 2.4}


def floor_line(n: int) -> float:
    """z of floor line n (1..11): the band below residential floor n."""
    return GROUND_H + (n - 1) * FLOOR_H


def floor_level(n: int) -> float:
    """Finished floor of residential floor n (top of its slab)."""
    return floor_line(n) + SLAB
