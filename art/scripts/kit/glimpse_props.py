"""Hand-modelled props for the glimpse sets (CP61, D88's gap; fiction): the cat on a
sill, a chessboard mid-game, an upright piano, an iron, a transistor radio, a
birthday candle, glow stars and a kitchen counter. Window-local space as
roomshell.py (room +Y, z up); each returns its objects (Builder primitives)."""

import math

from mathutils import Matrix


def _ball(b, name, mat, cx, cy, cz, rx, ry, rz, seg=16):
    """An ellipsoid: a turned profile, scaled."""
    prof = [(0.0, -1.0)] + [(math.sin(a), -math.cos(a)) for a in (k * math.pi / 8 for k in range(1, 8))] + [(0.0, 1.0)]
    o = b.lathe(name, mat, prof, 0, 0, 0, seg)
    o.data.transform(Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((rx, ry, rz, 1.0)))
    return o


def cat(b, m, x, y, z, look=0.5):
    """A grey cat sitting, facing -y (out of the window), its head turned by `look`
    (radians, toward +x): haunches, chest, head, ears, tail curled round the paws."""
    fur, dark = m["fur"], m["fur_dark"]
    out = [_ball(b, "Cat", fur, x, y + 0.04, z + 0.07, 0.085, 0.1, 0.075),
           _ball(b, "Cat", fur, x, y - 0.01, z + 0.15, 0.06, 0.06, 0.1)]
    hx, hy, hz = x + 0.02 * math.sin(look), y - 0.04, z + 0.27
    head = [_ball(b, "Cat", fur, hx, hy, hz, 0.05, 0.048, 0.044),
            _ball(b, "Cat", fur, hx, hy - 0.035, hz - 0.012, 0.024, 0.02, 0.018)]
    for s in (-1, 1):
        ear = b.lathe("CatEar", dark, [(0.0, 0.0), (0.018, 0.0), (0.0, 0.04)], hx + s * 0.028, hy + 0.005, hz + 0.03, 6)
        head.append(ear)
    for o in head:
        b.rotate(o, look, (hx, hy, 0))
    for s in (-1, 1):  # front paws
        out.append(_ball(b, "Cat", fur, x + s * 0.03, y - 0.06, z + 0.012, 0.018, 0.03, 0.012))
    from .props import cable
    tail = cable(b, dark, [(x + 0.07, y + 0.1, z + 0.02), (x + 0.1, y + 0.02, z + 0.012), (x + 0.07, y - 0.06, z + 0.01),
                           (x - 0.01, y - 0.09, z + 0.01)], r=0.012, name="CatTail")
    return out + head + [tail]


def chessboard(b, m, cx, cy, z, size=0.36):
    """A board of 64 squares, its frame, and pieces mid-game (pawns, a rook, a knight's
    block, the two kings and a queen): lathe profiles in two woods."""
    s = size / 8
    x0, y0 = cx - size / 2, cy - size / 2
    out = [b.box("BoardFrame", m["dark_wood"], x0 - 0.015, x0 + size + 0.015, y0 - 0.015, y0 + size + 0.015, z, z + 0.018, 0.003)]
    for i in range(8):
        for j in range(8):
            key = "square_light" if (i + j) % 2 else "square_dark"
            out.append(b.box("Square", m[key], x0 + i * s, x0 + (i + 1) * s, y0 + j * s, y0 + (j + 1) * s, z + 0.018, z + 0.02))
    pawn = [(0.0, 0.0), (0.012, 0.0), (0.012, 0.004), (0.006, 0.01), (0.005, 0.024), (0.009, 0.03), (0.0, 0.034)]
    king = [(0.0, 0.0), (0.015, 0.0), (0.015, 0.005), (0.008, 0.014), (0.006, 0.05), (0.011, 0.056), (0.004, 0.066), (0.0, 0.07)]
    queen = [(0.0, 0.0), (0.014, 0.0), (0.014, 0.005), (0.007, 0.014), (0.005, 0.044), (0.011, 0.05), (0.0, 0.058)]
    rook = [(0.0, 0.0), (0.013, 0.0), (0.013, 0.006), (0.009, 0.01), (0.009, 0.03), (0.012, 0.032), (0.012, 0.04), (0.0, 0.04)]
    zt = z + 0.02
    pieces = (("white", pawn, 1, 1), ("white", pawn, 2, 3), ("white", pawn, 4, 3), ("white", pawn, 6, 1), ("white", king, 6, 0),
              ("white", rook, 5, 0), ("white", queen, 3, 2), ("black", pawn, 1, 6), ("black", pawn, 3, 4), ("black", pawn, 5, 5),
              ("black", pawn, 6, 6), ("black", king, 6, 7), ("black", rook, 2, 7), ("black", queen, 4, 6))
    for key, prof, i, j in pieces:
        out.append(b.lathe("Piece", m["piece_" + key], prof, x0 + (i + 0.5) * s, y0 + (j + 0.5) * s, zt, 10))
    # a taken piece lying beside the board
    lying = b.lathe("Piece", m["piece_black"], pawn, 0, 0, 0, 16)
    lying.data.transform(Matrix.Translation((x0 + size + 0.05, cy, zt - 0.008)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    return out + [lying]


def piano(b, m, cx, y1, f):
    """An upright piano against the back wall (y1), keyboard toward -y: case, lid up,
    52 white keys and 36 black ones, the music desk, pedals."""
    w, d, h = 1.42, 0.58, 1.25
    x0, x1, y0 = cx - w / 2, cx + w / 2, y1 - d
    case = m["piano"]
    out = [b.box("PianoBody", case, x0, x1, y1 - 0.32, y1, f + 0.06, f + h, 0.008),
           b.box("PianoCheek", case, x0, x0 + 0.05, y0, y1, f + 0.06, f + 0.76, 0.006),
           b.box("PianoCheek", case, x1 - 0.05, x1, y0, y1, f + 0.06, f + 0.76, 0.006),
           b.box("PianoBed", case, x0 + 0.05, x1 - 0.05, y0 + 0.02, y1 - 0.3, f + 0.64, f + 0.7, 0.004),
           b.box("PianoFall", case, x0 + 0.05, x1 - 0.05, y1 - 0.36, y1 - 0.3, f + 0.72, f + 0.86, 0.004),
           b.box("PianoToe", case, x0 + 0.06, x1 - 0.06, y0 + 0.08, y0 + 0.12, f, f + 0.06, 0.004)]
    lid = b.box("PianoLid", case, x0, x1, y1 - 0.34, y1 - 0.31, f + h, f + h + 0.5, 0.006)
    b.rotate(lid, -0.3, (0, y1 - 0.32, f + h), "X")
    out.append(lid)
    kw = (w - 0.12) / 52
    for k in range(52):
        x = x0 + 0.06 + k * kw
        out.append(b.box("KeyWhite", m["ivory"], x + 0.0006, x + kw - 0.0006, y0 + 0.02, y0 + 0.17, f + 0.7, f + 0.72))
        if k % 7 not in (2, 6) and k < 51:
            out.append(b.box("KeyBlack", m["black"], x + kw * 0.68, x + kw * 1.32, y0 + 0.08, y0 + 0.17, f + 0.72, f + 0.735))
    out.append(b.box("MusicDesk", case, cx - 0.4, cx + 0.4, y1 - 0.38, y1 - 0.34, f + 0.88, f + 1.12, 0.003))
    for dx in (-0.08, 0.0, 0.08):
        out.append(b.box("Pedal", m["brass"], cx + dx - 0.015, cx + dx + 0.015, y0 + 0.02, y0 + 0.12, f + 0.04, f + 0.05, 0.003))
    return out


def iron(b, m, x, y, z, turn=0.0):
    """A clothes iron standing on its heel: the soleplate, the body, the handle."""
    sole = b.panel("IronSole", m["chrome"], [(x - 0.05, y, z), (x + 0.05, y, z), (x, y + 0.012, z + 0.2)], thickness=0.01)
    body = b.box("IronBody", m["iron"], x - 0.045, x + 0.045, y + 0.01, y + 0.06, z + 0.01, z + 0.16, 0.02)
    handle = b.box("IronHandle", m["black"], x - 0.012, x + 0.012, y + 0.06, y + 0.1, z + 0.03, z + 0.15, 0.01)
    out = [sole, body, handle]
    for o in out:
        b.rotate(o, turn, (x, y, 0))
    return out


def transistor(b, m, x, y, z):
    """A transistor radio on the sill, its aerial pulled out toward the glass (-y)."""
    out = [b.box("Transistor", m["plastic_red"], x - 0.11, x + 0.11, y, y + 0.06, z, z + 0.14, 0.012),
           b.box("TransistorGrille", m["chrome"], x - 0.09, x + 0.02, y - 0.002, y, z + 0.02, z + 0.12, 0.003),
           b.box("TransistorDial", m["dial"], x + 0.035, x + 0.09, y - 0.002, y, z + 0.05, z + 0.11, 0.003)]
    rod = b.cyl("Aerial", m["chrome"], 0, 0, 0, 0.42, 0.003, 6)
    rod.data.transform(Matrix.Translation((x + 0.09, y + 0.03, z + 0.14)) @ Matrix.Rotation(-0.75, 4, "X")
                       @ Matrix.Rotation(0.35, 4, "Y"))
    return out + [rod]


def candle(b, m, x, y, z, burnt=0.5):
    """A candle in a saucer, half burned down, a wick and a small flame (emissive)."""
    h = 0.18 * (1 - burnt) + 0.03
    out = [b.lathe("Saucer", m["ceramic"], [(0.0, 0.0), (0.06, 0.0), (0.07, 0.012), (0.066, 0.013), (0.0, 0.004)], x, y, z, 24),
           b.cyl("Candle", m["wax"], x, y, z + 0.004, z + 0.004 + h, 0.022, 18),
           b.cyl("Wick", m["black"], x, y, z + h, z + h + 0.012, 0.0012, 4)]
    flame = b.lathe("Flame", m["flame"], [(0.0, 0.0), (0.006, 0.006), (0.005, 0.016), (0.0, 0.03)], x, y, z + h + 0.012, 10)
    return out + [flame]


def stars(b, mat, x0, x1, y0, y1, z, n=16):
    """Glow-in-the-dark stars on a ceiling (five-pointed panels facing down)."""
    out = []
    for i in range(n):
        cx = x0 + (x1 - x0) * ((i * 0.618) % 1.0)
        cy = y0 + (y1 - y0) * ((i * 0.377 + 0.13) % 1.0)
        r = 0.035 + 0.02 * ((i * 7) % 3) / 2
        pts = []
        for k in range(10):
            a = k * math.pi / 5 + i
            rr = r if k % 2 == 0 else r * 0.45
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a), z))
        out.append(b.panel("Star", mat, pts))
    return out


def counter(b, m, x0, x1, y1, f, depth=0.6):
    """A kitchen run on the back wall (y1): base cupboards, worktop, wall cupboards."""
    y0 = y1 - depth
    out = [b.box("Base", m["paint"], x0, x1, y0 + 0.03, y1, f + 0.08, f + 0.88, 0.004),
           b.box("Plinth", m["black"], x0, x1, y0 + 0.08, y1, f, f + 0.08),
           b.box("Worktop", m["oak"], x0, x1, y0, y1, f + 0.88, f + 0.92, 0.004),
           b.box("WallUnits", m["paint"], x0, x1, y1 - 0.34, y1, f + 1.45, f + 2.15, 0.004)]
    n = max(1, round((x1 - x0) / 0.5))
    for k in range(n):
        a = x0 + k * (x1 - x0) / n
        e = a + (x1 - x0) / n
        out.append(b.box("Door", m["paint"], a + 0.01, e - 0.01, y0 + 0.015, y0 + 0.03, f + 0.1, f + 0.86, 0.004))
        out.append(b.box("Pull", m["chrome"], e - 0.07, e - 0.05, y0, y0 + 0.015, f + 0.7, f + 0.8, 0.003))
        out.append(b.box("Door", m["paint"], a + 0.01, e - 0.01, y1 - 0.355, y1 - 0.34, f + 1.47, f + 2.13, 0.004))
    return out
