"""Study pieces for the real rooms (CP52; shared_assets library, part three): a
banker's lamp, bundles of letters tied with bands, a ledger, a magnifier, a sorting
case of pigeonholes, a wall map with pins, a postman's bag and cap on a hook, and
paper stacks. Same conventions as props.py."""

import math

from mathutils import Matrix


def rnd(i, k):
    """Deterministic jitter in [0, 1) (no randomness in the build)."""
    return ((i * 73 + k * 151) % 97) / 97


def bankers_lamp(b, m, cx, cy, z, name="BankersLamp"):
    """Brass base and stem, the long green glass shade (its own node: the toggle)."""
    base = b.box(f"{name}_Base", m["brass"], cx - 0.09, cx + 0.09, cy - 0.07, cy + 0.07, z, z + 0.025, 0.01)
    stem = b.cyl(f"{name}_Stem", m["brass"], cx, cy, z + 0.02, z + 0.3, 0.008, 10)
    arm = b.cyl(f"{name}_Arm", m["brass"], 0, 0, -0.14, 0.14, 0.005, 8)
    arm.data.transform(Matrix.Translation((cx, cy, z + 0.31)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    shade = b.lathe(f"{name}_Shade", m["green_glass"], [(0.0, 0.0), (0.06, 0.0), (0.075, 0.02), (0.07, 0.05), (0.0, 0.055)], 0, 0, 0, 24)
    shade.data.transform(Matrix.Translation((cx, cy, z + 0.31)) @ Matrix.Diagonal((1.0, 2.1, 1.0, 1.0)))
    return [base, stem, arm], shade


def bundle(b, m, x, y, z, h, rot, name="Letters"):
    """A bundle of envelopes (h tall) with a red band across it."""
    env = b.box(f"{name}", m["envelope"], x - 0.08, x + 0.08, y - 0.05, y + 0.05, z, z + h, 0.003)
    band = b.box(f"{name}_Band", m["red"], x - 0.008, x + 0.008, y - 0.052, y + 0.052, z - 0.001, z + h + 0.002, 0.001)
    for o in (env, band):
        b.rotate(o, rot, (x, y, 0))
    return env, band


def magnifier(b, m, cx, cy, z, rot=0.6, name="Magnifier"):
    ring = b.lathe(f"{name}", m["brass"], [(0.04, 0.0), (0.048, 0.0), (0.048, 0.012), (0.04, 0.012)], cx, cy, z, 32)
    handle = b.cyl(f"{name}_Handle", m["dark_wood"], 0, 0, 0, 0.11, 0.009, 10)
    handle.data.transform(Matrix.Translation((cx + 0.048, cy, z + 0.006)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    lens = b.cyl(f"R811_Glass_Lens", m["lens"], cx, cy, z + 0.004, z + 0.008, 0.041, 28)
    for o in (ring, handle, lens):
        b.rotate(o, rot, (cx, cy, 0))
    return ring, handle, lens


def sorting_case(b, m, x0, x1, y0, y1, z0, z1, cols=6, rows=4, name="Case"):
    """Pigeonholes facing -y (against the back wall), on a low cabinet. Returns
    (case parts, letters still held, labels)."""
    w, t = m["dark_wood"], 0.012
    case = [b.box(f"{name}_Back", w, x0, x1, y1 - 0.02, y1, z0, z1)]
    for c in range(cols + 1):
        x = x0 + c * (x1 - x0) / cols
        case.append(b.box(f"{name}_Div", w, x - t, x + t, y0, y1, z0, z1, 0.002))
    for r in range(rows + 1):
        z = z0 + r * (z1 - z0) / rows
        case.append(b.box(f"{name}_Shelf", w, x0 - t, x1 + t, y0, y1, z - t, z + t, 0.002))
    held, labels = [], []
    for c in range(cols):
        for r in range(rows):
            xa, za = x0 + c * (x1 - x0) / cols, z0 + r * (z1 - z0) / rows
            labels.append(b.box(f"{name}_Label", m["paper"], xa + 0.08, xa + 0.28, y0 - 0.004, y0, za + 0.016, za + 0.04))
            n = (c * 5 + r * 3) % 7
            if n < 3:  # a few holes still hold letters, some leaning
                env = b.box(f"{name}_Held", m["envelope"], xa + 0.05, xa + 0.3, y0 + 0.05, y1 - 0.05, za + t, za + t + 0.012 * (n + 1), 0.002)
                b.rotate(env, 0.05 * (n - 1), (xa + 0.17, y0 + 0.15, za), "Z")
                held.append(env)
    return case, held, labels


def wall_map(b, m, x, y0, y1, z0, z1, pins=22, near=(1.32, 1.5), name="Map"):
    """A district map pinned to a right wall (facing -x), red pins, most near `near`."""
    sheet = b.panel(f"{name}", m["map"], [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)])
    heads = []
    for i in range(pins):
        close = i < 12
        y = (near[0] + rnd(i, 3) * 0.12) if close else (y0 + 0.05 + rnd(i, 4) * (y1 - y0 - 0.1))
        z = (z0 + near[1] - 1.15 + rnd(i, 5) * 0.12) if close else (z0 + 0.05 + rnd(i, 6) * (z1 - z0 - 0.1))
        heads.append(b.lathe(f"{name}_Pin", m["red"], [(0.0, 0.0), (0.006, 0.0), (0.007, 0.006), (0.0, 0.012)], 0, 0, 0, 10))
        heads[-1].data.transform(Matrix.Translation((x - 0.002, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, "Y"))
    return sheet, heads


def bag_and_cap(b, m, x, y, z, name="Bag"):
    """A canvas postman's bag hanging from a brass hook on a right wall, the cap on top."""
    bag = b.soft(f"{name}", m["canvas"], x - 0.15, x - 0.02, y - 0.18, y + 0.18, z - 0.75, z - 0.3, 0.3, sag=0.01)
    flap = b.soft(f"{name}_Flap", m["canvas"], x - 0.16, x - 0.13, y - 0.18, y + 0.18, z - 0.5, z - 0.3, 0.3)
    straps = [b.box(f"{name}_Strap", m["leather"], x - 0.05, x - 0.03, y + a - 0.02, y + a + 0.02, z - 0.32, z, 0.004) for a in (-0.12, 0.12)]
    hook = b.box(f"{name}_Hook", m["brass"], x - 0.06, x, y - 0.02, y + 0.02, z - 0.02, z + 0.02, 0.005)
    cap = b.lathe(f"{name}_Cap", m["navy"], [(0.0, 0.0), (0.1, 0.0), (0.105, 0.03), (0.095, 0.08), (0.0, 0.09)], x - 0.08, y, z + 0.0, 28)
    peak = b.box(f"{name}_Peak", m["black"], x - 0.24, x - 0.14, y - 0.07, y + 0.07, z, z + 0.008, 0.004)
    return [bag, flap] + straps, [hook], [cap, peak]


def paper_stack(b, m, x, y, z, h, rot, name="Paper"):
    """A stack of paper and folders, slightly uneven."""
    out, zz, k = [], z, 0
    while zz < z + h:
        t = 0.01 + 0.02 * rnd(k, int(x * 10) + 7)
        sheet = b.box(name, m["paper"] if k % 3 else m["folder"], x - 0.15, x + 0.15, y - 0.11, y + 0.11, zz, zz + t, 0.002)
        b.rotate(sheet, rot + 0.06 * (rnd(k, 3) - 0.5), (x, y, 0))
        out.append(sheet)
        zz += t
        k += 1
    return out
