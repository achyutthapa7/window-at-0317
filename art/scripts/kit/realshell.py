"""The real-rooms shell (CP51): walls, floor, ceiling, the window's reveal and sill,
skirting, a panelled door with its frame and handle, and a ceiling rose with a
pendant. Window-local space as roomshell.py (opening centred at the origin on the
y = 0 wall, room +Y, z up). All of it goes in the `Environment` collection."""

from .roomshell import CEIL_Z, FLOOR_Z, H, W, Y0


def shell(b, m, x0, x1, depth, door, door_gap=0.012):
    """`m` needs: wall, floor, ceiling, trim, door, brass. Returns the door objects."""
    E = "Environment"
    t = 0.12
    wall, f, c = m["wall"], FLOOR_Z, CEIL_Z
    b.box("Wall_Left", wall, x0 - t, x0, Y0, depth + t, f, c, col=E)
    b.box("Wall_Right", wall, x1, x1 + t, Y0, depth + t, f, c, col=E)
    d0, d1 = door
    dh = 2.04
    for a, e, z0, z1 in ((x0, d0 - 0.06, f, c), (d1 + 0.06, x1, f, c), (d0 - 0.06, d1 + 0.06, f + dh + 0.06, c)):
        b.box("Wall_Back", wall, a, e, depth, depth + t, z0, z1, col=E)
    # The front wall around the window, with a deep reveal (the wall is 25 cm thick).
    rev = 0.18
    for a, e, z0, z1 in ((x0, -W, f, c), (W, x1, f, c), (-W, W, f, -H), (-W, W, H, c)):
        b.box("Wall_Front", wall, a, e, Y0, Y0 + rev, z0, z1, col=E)
    b.box("Floor", m["floor"], x0, x1, Y0, depth, f - 0.05, f, col=E)
    b.box("Ceiling", m["ceiling"], x0, x1, Y0, depth, c, c + 0.05, col=E)
    # Sill: a painted board, slightly proud of the reveal.
    b.box("Sill", m["trim"], -W - 0.06, W + 0.06, Y0 + 0.02, Y0 + rev + 0.04, -H - 0.03, -H, 0.006, col=E)
    # Skirting on three walls (and either side of the door).
    k = 0.09
    b.box("Skirting", m["trim"], x0, x0 + 0.015, Y0 + rev, depth, f, f + k, 0.003, col=E)
    b.box("Skirting", m["trim"], x1 - 0.015, x1, Y0 + rev, depth, f, f + k, 0.003, col=E)
    b.box("Skirting", m["trim"], x0, d0 - 0.07, depth - 0.015, depth, f, f + k, 0.003, col=E)
    b.box("Skirting", m["trim"], d1 + 0.07, x1, depth - 0.015, depth, f, f + k, 0.003, col=E)
    b.box("Skirting", m["trim"], x0, -W, Y0 + rev, Y0 + rev + 0.015, f, f + k, 0.003, col=E)
    b.box("Skirting", m["trim"], W, x1, Y0 + rev, Y0 + rev + 0.015, f, f + k, 0.003, col=E)
    # Cornice: a small cove where the walls meet the ceiling.
    for a, e, y0, y1 in ((x0, x1, depth - 0.04, depth), (x0, x0 + 0.04, Y0 + rev, depth),
                         (x1 - 0.04, x1, Y0 + rev, depth), (x0, x1, Y0 + rev, Y0 + rev + 0.04)):
        b.box("Cornice", m["ceiling"], a, e, y0, y1, c - 0.04, c, 0.015, col=E)
    # The door: a frame (architrave) on the room side and a four-panel leaf, closed,
    # with a gap at the floor (the hallway light can show under it).
    arch = 0.06
    # The head runs across the full width over the two sides (no overlapping corners).
    for a, e, z0, z1 in ((d0 - arch, d0, f, f + dh), (d1, d1 + arch, f, f + dh),
                         (d0 - arch, d1 + arch, f + dh, f + dh + arch)):
        b.box("Architrave", m["trim"], a, e, depth - 0.02, depth, z0, z1, 0.006, col=E)
    # The jambs and head inside the wall's thickness, and the hallway's far wall behind
    # the door, so the gaps round the leaf show the lit hall, never the sky (CP55).
    lo, hi = min(d0, d1), max(d0, d1)
    for a, e, z0, z1 in ((lo - 0.012, lo, f, f + dh + 0.012), (hi, hi + 0.012, f, f + dh + 0.012),
                         (lo, hi, f + dh, f + dh + 0.012)):
        b.box("Door_Jamb", m["trim"], a, e, depth, depth + 0.14, z0, z1, col=E)
    b.box("Hall", m["ceiling"], lo - 0.6, hi + 0.6, depth + 0.6, depth + 0.62, f, f + dh + 0.4, col=E)
    b.box("Hall_Floor", m["ceiling"], lo - 0.6, hi + 0.6, depth, depth + 0.6, f - 0.02, f, col=E)
    leaf = [b.box("Door_Leaf", m["door"], d0, d1, depth + 0.03, depth + 0.07, f + door_gap, f + dh, 0.004, col=E)]
    w, mid = d1 - d0, (d0 + d1) / 2
    for z0, z1 in ((f + 0.15, f + 0.95), (f + 1.1, f + dh - 0.15)):
        for a, e in ((d0 + 0.09, mid - 0.04), (mid + 0.04, d1 - 0.09)):
            leaf.append(b.box("Door_Panel", m["door"], a, e, depth + 0.02, depth + 0.03, z0, z1, 0.012, col=E))
    hx = d1 - 0.07 if w > 0 else d0 + 0.07
    leaf.append(b.box("Door_Rose", m["brass"], hx - 0.025, hx + 0.025, depth + 0.012, depth + 0.03, f + 0.98, f + 1.08, 0.005, col=E))
    leaf.append(b.box("Door_Handle", m["brass"], hx - 0.11, hx + 0.01, depth - 0.01, depth + 0.012, f + 1.02, f + 1.04, 0.008, col=E))
    return leaf


def pendant(b, m, cx, cy, drop=0.55, name="Pendant"):
    """A ceiling rose, a cord and a fabric drum shade (off)."""
    c = CEIL_Z
    rose = b.lathe(f"{name}_Rose", m["ceiling"], [(0.0, 0.0), (0.075, 0.0), (0.075, -0.012), (0.04, -0.03), (0.0, -0.03)], cx, cy, c)
    cord = b.cyl(f"{name}_Cord", m["black"], cx, cy, c - drop, c - 0.03, 0.004, 8)
    shade = b.lathe(f"{name}_Shade", m["shade"], [(0.17, 0.0), (0.17, 0.2), (0.165, 0.2), (0.165, 0.005)], cx, cy, c - drop - 0.15)
    return [rose, cord, shade]
