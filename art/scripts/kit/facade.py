"""Facade grammar (spec §4). Facades are built in local (u along the facade, d inward
from the frame face, z up) coordinates and mapped to world boxes."""

from . import spec as S

FRAME = "BLD_Frame|MAT_Concrete"
BRICK = "BLD_Infill|MAT_Brick"
TRIM = "BLD_Trim|MAT_Concrete"  # sills, lintels, parapets, loggia slabs
GLASS = "BLD_GlassPlaceholder|MAT_GlassPlaceholder"
RAIL = "BLD_Rails|MAT_Steel"

WALL_BACK = S.INFILL_RECESS + S.WALL_T  # 0.31
GROUND = "BLD_Ground|MAT_ConcreteGround"
# Facade C (rear, CP37) has its own lightmap group: its baked objects get a "C" suffix.
REAR_KEYS = {FRAME, BRICK, TRIM, RAIL, GROUND}


def rear_key(key: str) -> str:
    obj, mat = key.split("|")
    return f"{obj}C|{mat}"


class Facade:
    def __init__(self, kit, name: str, length: float, bay: float, bays: int):
        self.kit, self.name, self.length, self.bay, self.bays = kit, name, length, bay, bays

    def world(self, u0, u1, d0, d1):
        """Local → world. u runs left to right as seen from outside each facade."""
        if self.name == "A":  # faces -Y: u = x, d = y
            return (u0, u1, d0, d1)
        if self.name == "B":  # faces +X: u = y, d = -x
            return (S.WIDTH - d0, S.WIDTH - d1, u0, u1)
        if self.name == "C":  # faces +Y (rear): u = -x, d = -y
            return (S.WIDTH - u0, S.WIDTH - u1, S.DEPTH - d0, S.DEPTH - d1)
        return (d0, d1, S.DEPTH - u0, S.DEPTH - u1)  # D faces -X: u = -y, d = x

    def box(self, key, u0, u1, d0, d1, z0, z1):
        if self.name == "C" and key in REAR_KEYS:
            key = rear_key(key)
        x0, x1, y0, y1 = self.world(u0, u1, d0, d1)
        self.kit.box(key, x0, x1, y0, y1, z0, z1)

    def point(self, u, d):
        x0, _, y0, _ = self.world(u, u, d, d)
        return x0, y0

    def column_span(self, k):
        u = k * self.bay
        if k == 0:
            return 0.0, S.COLUMN_W
        if k == self.bays:
            return self.length - S.COLUMN_W, self.length
        return u - S.COLUMN_W / 2, u + S.COLUMN_W / 2

    def inner(self, bay):
        """u-range between the columns of bay (1-based)."""
        return self.column_span(bay - 1)[1], self.column_span(bay)[0]

    def wall(self, key, u0, u1, z0, z1, d0, d1, openings):
        """Solid wall with rectangular holes: openings = [(ua, ub, za, zb)]."""
        cuts = sorted({u0, u1, *[o[0] for o in openings], *[o[1] for o in openings]})
        cuts = [c for c in cuts if u0 <= c <= u1]
        for s, e in zip(cuts, cuts[1:]):
            mid = (s + e) / 2
            holes = sorted((o[2], o[3]) for o in openings if o[0] < mid < o[1])
            z = z0
            for za, zb in holes:
                self.box(key, s, e, d0, d1, z, za)
                z = max(z, zb)
            self.box(key, s, e, d0, d1, z, z1)

    def frame(self):
        top = S.TOP_Z
        for k in range(self.bays + 1):
            a, b = self.column_span(k)
            self.box(FRAME, a, b, 0, WALL_BACK, 0, top)
        for n in range(1, S.FLOORS + 2):  # floor lines F01..F11 + the roof line
            zl = S.floor_line(n)
            self.box(FRAME, 0, self.length, 0, WALL_BACK, zl - 0.05, zl + S.BAND_H - 0.05)
        # Roof parapet, flush with the frame.
        self.box(FRAME, 0, self.length, 0, WALL_BACK, S.ROOF_Z, top)

    def infill_zone(self, n):
        zl = S.floor_line(n)
        return zl + S.BAND_H - 0.05, S.floor_line(n + 1) - 0.05

    def glazing(self, pane, u0, u1, plane, z0, z1):
        """Unlit: the dark glass placeholder. Lit: an emissive interior pane 8 cm behind
        the frame plane, with no glass in front (stand-in until CP06)."""
        if pane is None:
            self.box(GLASS, u0, u1, plane, plane + 0.01, z0, z1)
        else:
            self.box(pane, u0, u1, plane + 0.08, plane + 0.09, z0, z1)

    def standard_bay(self, bay, n, pane=None):
        """One window in brick infill. Returns the slot's frame-plane centre (u, d, z)."""
        ua, ub = self.inner(bay)
        cu = (bay - 0.5) * self.bay
        w = S.WIN_W / 2
        z0 = S.floor_level(n) + S.SILL_ABOVE_FLOOR
        z1 = z0 + S.WIN_H
        zb, zt = self.infill_zone(n)
        d0, d1 = S.INFILL_RECESS, WALL_BACK
        lintel = (cu - w - 0.1, cu + w + 0.1, z1, z1 + 0.2)
        self.wall(BRICK, ua, ub, zb, zt, d0, d1, [(cu - w, cu + w, z0, z1), lintel])
        self.box(TRIM, *lintel[:2], d0, d1, *lintel[2:])
        self.box(TRIM, cu - w - S.SILL_PROJECT, cu + w + S.SILL_PROJECT, d0 - S.SILL_PROJECT, d0 + S.REVEAL, z0 - 0.06, z0)
        plane = d0 + S.REVEAL
        self.glazing(pane, cu - w, cu + w, plane, z0, z1)
        return cu, plane, (z0 + z1) / 2

    def loggia_bay(self, bay, n, pane=None):
        """Recessed balcony (spec §4.2): parapet + rail, back wall with window + door."""
        ua, ub = self.inner(bay)
        zl = S.floor_line(n)
        zb, zt = self.infill_zone(n)
        fl = S.floor_level(n)
        back0, back1 = S.LOGGIA_DEPTH, S.LOGGIA_DEPTH + S.WALL_T
        # Floor slab + ceiling slab of the loggia, side returns.
        self.box(TRIM, ua, ub, 0, back0, zl - 0.05, fl)
        self.box(TRIM, ua, ub, 0, back0, zt, zt + S.BAND_H)
        self.box(TRIM, ua, ua + 0.12, WALL_BACK, back0, zb, zt)
        self.box(TRIM, ub - 0.12, ub, WALL_BACK, back0, zb, zt)
        # Parapet with a thin painted-steel handrail and posts.
        ptop = fl + S.LOGGIA_PARAPET_H
        self.box(TRIM, ua, ub, 0, 0.15, fl, ptop)
        self.box(RAIL, ua, ub, 0.05, 0.10, ptop + 0.06, ptop + 0.10)
        u = ua + 0.3
        while u < ub - 0.2:
            self.box(RAIL, u - 0.015, u + 0.015, 0.06, 0.09, ptop, ptop + 0.06)
            u += 1.0
        # Back wall: the story window on the left, a glazed balcony door on the right.
        cw = ua + 0.95
        cd = ua + 2.45
        w = S.WIN_W / 2
        z0 = fl + S.SILL_ABOVE_FLOOR
        z1 = z0 + S.WIN_H
        door = (cd - S.DOOR_W / 2, cd + S.DOOR_W / 2, fl, fl + S.DOOR_H)
        self.wall(BRICK, ua + 0.12, ub - 0.12, fl, zt, back0, back1, [(cw - w, cw + w, z0, z1), door])
        self.box(TRIM, cw - w - S.SILL_PROJECT, cw + w + S.SILL_PROJECT, back0 - S.SILL_PROJECT, back0 + S.REVEAL, z0 - 0.06, z0)
        plane = back0 + S.REVEAL
        self.glazing(pane, cw - w, cw + w, plane, z0, z1)
        # A lit room also lights its balcony door (same room).
        self.glazing(pane, door[0], door[1], plane, door[2], door[3])
        self.last_door = (cd, plane, (door[2] + door[3]) / 2)  # balcony door centre
        return cw, plane, (z0 + z1) / 2
