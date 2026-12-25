"""Living-room and study pieces for the real rooms (CP52; shared_assets library, part
two): upholstered armchairs, a round tea table, cups and a teapot, a standard lamp, a
sideboard with a drawer, a wall clock, a wall calendar, shelves of books, a picture.
Same conventions as props.py: real sizes, `m` the room's materials, objects returned."""

import math


def armchair(b, m, cx, cy, f, facing=0.0, name="Armchair"):
    """A small upholstered armchair (0.76 wide, seat 0.44) facing -y before `facing`
    (radians about z): a deep seat cushion, a rounded back, rolled arms, wooden feet."""
    up, w = m["upholstery"], 0.38
    parts = [
        b.soft(f"{name}_Base", up, cx - w, cx + w, cy - 0.36, cy + 0.34, f + 0.12, f + 0.36, 0.25),
        b.soft(f"{name}_Seat", m["cushion"], cx - w + 0.11, cx + w - 0.11, cy - 0.38, cy + 0.2, f + 0.34, f + 0.46, 0.4, sag=0.01),
        b.soft(f"{name}_Back", up, cx - w + 0.04, cx + w - 0.04, cy + 0.18, cy + 0.38, f + 0.3, f + 0.92, 0.35),
    ]
    for s in (-1, 1):
        x0, x1 = (cx - w, cx - w + 0.13) if s < 0 else (cx + w - 0.13, cx + w)
        parts.append(b.soft(f"{name}_Arm", up, x0, x1, cy - 0.38, cy + 0.36, f + 0.3, f + 0.62, 0.45))
    feet = []
    for dx in (-w + 0.05, w - 0.05):
        for dy in (-0.3, 0.28):
            feet.append(b.cyl(f"{name}_Foot", m["dark_wood"], cx + dx, cy + dy, f, f + 0.13, 0.02, 10, r_top=0.016))
    for o in parts + feet:
        b.rotate(o, facing, (cx, cy, 0))
    return parts, feet


def tea_table(b, m, cx, cy, f, r=0.36, h=0.45, name="TeaTable"):
    w = m["dark_wood"]
    top = b.lathe(f"{name}_Top", w, [(0.0, 0.0), (r - 0.01, 0.0), (r, 0.006), (r, 0.024), (r - 0.01, 0.03), (0.0, 0.03)], cx, cy, f + h - 0.03, 40)
    stem = b.lathe(f"{name}_Stem", w, [(0.0, 0.0), (0.06, 0.0), (0.045, 0.06), (0.035, 0.2), (0.05, 0.3), (0.035, h - 0.06), (0.0, h - 0.04)], cx, cy, f + 0.02, 20)
    base = b.lathe(f"{name}_Base", w, [(0.0, 0.0), (0.2, 0.0), (0.2, 0.012), (0.08, 0.03), (0.0, 0.03)], cx, cy, f, 28)
    doily = b.sheet(f"{name}_Doily", m["lace"], cx - 0.16, cx + 0.16, cy - 0.16, cy + 0.16, f + h + 0.001, rot=0.4, nx=2, ny=2)
    return [top, stem, base], doily


def cup(b, m, cx, cy, z, fill, name="Cup"):
    """A cup on its saucer; `fill` 0..1 of tea (a separate object, its own material)."""
    saucer = b.lathe(f"{name}_Saucer", m["porcelain"], [(0.0, 0.0), (0.05, 0.0), (0.072, 0.008), (0.075, 0.012), (0.07, 0.012), (0.04, 0.006), (0.0, 0.006)], cx, cy, z, 28)
    body = b.lathe(f"{name}_Body", m["porcelain"], [(0.0, 0.008), (0.025, 0.008), (0.04, 0.02), (0.045, 0.06), (0.043, 0.065), (0.039, 0.06), (0.036, 0.024), (0.0, 0.02)], cx, cy, z, 28)
    handle = b.box(f"{name}_Handle", m["porcelain"], cx + 0.043, cx + 0.065, cy - 0.004, cy + 0.004, z + 0.028, z + 0.055, 0.004)
    tea = None
    if fill > 0:
        tz = z + 0.022 + 0.036 * fill
        tea = b.cyl(f"{name}_Tea", m["tea"], cx, cy, tz - 0.004, tz, 0.037 + 0.003 * fill, 24)
    return [saucer, body, handle], tea


def teapot(b, m, cx, cy, z, name="Teapot"):
    """A round teapot under a knitted cosy (the cosy hides most of it), the spout out."""
    cosy = b.lathe(f"{name}_Cosy", m["cosy"], [(0.0, 0.0), (0.1, 0.0), (0.112, 0.05), (0.108, 0.12), (0.08, 0.17), (0.03, 0.19), (0.0, 0.19)], cx, cy, z, 24)
    pom = b.soft(f"{name}_Pompom", m["cosy"], cx - 0.025, cx + 0.025, cy - 0.025, cy + 0.025, z + 0.185, z + 0.225, 0.5)
    spout = b.cyl(f"{name}_Spout", m["porcelain"], 0, 0, 0, 0.09, 0.014, 12, r_top=0.009)
    spout.data.transform(__import__("mathutils").Matrix.Translation((cx + 0.1, cy, z + 0.06)) @ __import__("mathutils").Matrix.Rotation(-0.8, 4, "Y"))
    return [cosy, pom], spout


def standard_lamp(b, m, cx, cy, f, shade_z=(1.3, 1.58), name="StandardLamp"):
    base = b.lathe(f"{name}_Base", m["brass"], [(0.0, 0.0), (0.16, 0.0), (0.16, 0.01), (0.12, 0.035), (0.02, 0.05), (0.0, 0.05)], cx, cy, f, 32)
    stem = b.cyl(f"{name}_Stem", m["brass"], cx, cy, f + 0.04, f + shade_z[0] + 0.12, 0.011, 10)
    z0, z1 = shade_z
    shade = b.lathe(f"{name}_Shade", m["shade"], [(0.24, 0.0), (0.235, 0.01), (0.16, z1 - z0 - 0.01), (0.155, z1 - z0)], cx, cy, f + z0, 40)
    return [base, stem], shade


def sideboard(b, m, x0, x1, y0, y1, f, h=0.85, drawer=(0.62, 0.8), pulled=0.3, name="Sideboard"):
    """A sideboard against the right wall (its front faces -x): two doors under one
    long drawer, modelled pulled out by `pulled` (toward -x). Returns (body, drawer)."""
    w = m["dark_wood"]
    body = [b.box(f"{name}_Body", w, x0, x1, y0, y1, f + 0.08, f + h - 0.025, 0.006),
            b.box(f"{name}_Top", w, x0 - 0.015, x1, y0 - 0.015, y1 + 0.015, f + h - 0.025, f + h, 0.008)]
    for a, c in ((y0 + 0.01, (y0 + y1) / 2 - 0.004), ((y0 + y1) / 2 + 0.004, y1 - 0.01)):
        body.append(b.box(f"{name}_Door", w, x0 - 0.012, x0, a, c, f + 0.1, f + drawer[0] - 0.02, 0.004))
        body.append(b.cyl(f"{name}_DoorKnob", m["brass"], x0 - 0.02, (a + c) / 2 + (0.15 if a > y0 + 0.02 else -0.15) * 0, f + drawer[0] - 0.12, f + drawer[0] - 0.1, 0.012, 10))
    for y in (y0 + 0.04, y1 - 0.04):
        body.append(b.cyl(f"{name}_Leg", w, x0 + 0.05, y, f, f + 0.08, 0.02, 10))
        body.append(b.cyl(f"{name}_Leg", w, x1 - 0.05, y, f, f + 0.08, 0.02, 10))
    fx, d0, d1 = x0 - pulled, y0 + 0.04, y1 - 0.04
    z0, z1 = f + drawer[0], f + drawer[1]
    parts = [b.box(f"{name}_DrawerFront", w, fx - 0.02, fx, d0, d1, z0, z1, 0.004),
             b.box(f"{name}_DrawerBottom", w, fx, fx + 0.4, d0 + 0.02, d1 - 0.02, z0 + 0.01, z0 + 0.02)]
    for a, c in ((d0 + 0.02, d0 + 0.035), (d1 - 0.035, d1 - 0.02)):
        parts.append(b.box(f"{name}_DrawerSide", w, fx, fx + 0.4, a, c, z0 + 0.01, z1 - 0.03))
    parts.append(b.box(f"{name}_DrawerBack", w, fx + 0.385, fx + 0.4, d0 + 0.02, d1 - 0.02, z0 + 0.01, z1 - 0.03))
    parts.append(b.box(f"{name}_DrawerPull", m["brass"], fx - 0.04, fx - 0.02, (d0 + d1) / 2 - 0.06, (d0 + d1) / 2 + 0.06, (z0 + z1) / 2 - 0.008, (z0 + z1) / 2 + 0.008, 0.004))
    return body, parts


def wall_clock(b, m, x, y, z, r=0.15, facing="-x", name="WallClock"):
    """A round wooden wall clock on a wall facing -x: case, dial, hands, second hand.
    Returns (case and dial, hands, second hand, the dial's centre)."""
    import mathutils

    turn = mathutils.Matrix.Rotation(-math.pi / 2, 4, "Y")  # the lathe's z axis -> -x
    def disc(nm, mat, profile, dx):
        o = b.lathe(nm, mat, profile, 0, 0, 0, 40)
        o.data.transform(mathutils.Matrix.Translation((x - dx, y, z)) @ turn)
        return o
    case = disc(f"{name}_Case", m["dark_wood"], [(0.0, 0.0), (r, 0.0), (r + 0.01, 0.02), (r, 0.045), (r - 0.012, 0.05), (0.0, 0.05)], 0.0)
    dial = disc(f"{name}_Dial", m["dial"], [(0.0, 0.0), (r - 0.015, 0.0), (r - 0.015, 0.002), (0.0, 0.002)], 0.05)
    hx = x - 0.054
    hands = [b.box(f"{name}_Hour", m["black"], hx - 0.002, hx, y - 0.005, y + 0.005, z - 0.005, z + 0.07),
             b.box(f"{name}_Minute", m["black"], hx - 0.004, hx - 0.002, y - 0.003, y + 0.11, z - 0.003, z + 0.003)]
    second = b.box(f"{name}_Second", m["red"], hx - 0.006, hx - 0.004, y - 0.0015, y + 0.0015, z - 0.02, z + 0.12)
    ticks = []
    for k in range(12):
        a = k * math.pi / 6
        t = b.box(f"{name}_Tick", m["black"], hx + 0.0005, hx + 0.002, y - 0.003, y + 0.003, z + r - 0.04, z + r - 0.025)
        b.rotate(t, a, (x, y, z), "X")
        ticks.append(t)
    return [case, dial] + ticks, hands, second, (hx - 0.005, y, z)


def calendar(b, m, x, y, z, w=0.36, h=0.52, name="Calendar"):
    """A paper wall calendar on a wall facing -x, with its month's grid drawn faintly."""
    page = b.panel(f"{name}", m["paper"], [(x, y - w / 2, z), (x, y + w / 2, z), (x, y + w / 2, z + h), (x, y - w / 2, z + h)])
    picture = b.panel(f"{name}_Picture", m["print"], [(x - 0.001, y - w / 2 + 0.02, z + h * 0.55), (x - 0.001, y + w / 2 - 0.02, z + h * 0.55),
                                                       (x - 0.001, y + w / 2 - 0.02, z + h - 0.02), (x - 0.001, y - w / 2 + 0.02, z + h - 0.02)])
    rows = []
    for r in range(5):
        zz = z + 0.04 + r * 0.05
        rows.append(b.box(f"{name}_Row", m["ink"], x - 0.0015, x - 0.001, y - w / 2 + 0.03, y + w / 2 - 0.03, zz, zz + 0.002))
    for c in range(8):
        yy = y - w / 2 + 0.03 + c * (w - 0.06) / 7
        rows.append(b.box(f"{name}_Col", m["ink"], x - 0.0015, x - 0.001, yy, yy + 0.002, z + 0.04, z + 0.24))
    return page, [picture] + rows


def shelf_of_books(b, m, x_wall, y0, y1, z, depth, keys, seed=0, lean_last=True, name="Books"):
    """Books standing along +y on a shelf at height z, spines facing +x (the shelf on a
    left wall): varied heights and thicknesses from `keys` (material keys)."""
    out, y, i = [], y0, seed
    while True:
        t = 0.022 + ((i * 7) % 5) * 0.008
        h = 0.19 + ((i * 5) % 4) * 0.03
        if y + t > y1:
            break
        key = keys[(i * 3) % len(keys)]
        d = depth - 0.02 - ((i * 11) % 3) * 0.015
        out.append(b.box(name, m[key], x_wall, x_wall + d, y, y + t, z, z + h, 0.003))
        y += t + 0.002
        i += 1
    if lean_last and out:
        b.rotate(out[-1], -0.25, (x_wall, y, z), "X")
    return out


def bookcase(b, m, x0, x1, y0, y1, f, h=1.9, shelves=4, name="Bookcase"):
    """An open bookcase against the left wall (open side +x). Returns (case, shelf zs)."""
    w = m["dark_wood"]
    t = 0.02
    out = [b.box(f"{name}_Side", w, x0, x1, y0, y0 + t, f, f + h, 0.003),
           b.box(f"{name}_Side", w, x0, x1, y1 - t, y1, f, f + h, 0.003),
           b.box(f"{name}_Back", w, x0, x0 + 0.01, y0, y1, f, f + h),
           b.box(f"{name}_Top", w, x0, x1 + 0.01, y0 - 0.01, y1 + 0.01, f + h - t, f + h, 0.004)]
    zs = []
    for k in range(shelves):
        z = f + 0.06 + k * (h - 0.1) / shelves
        out.append(b.box(f"{name}_Shelf", w, x0, x1, y0 + t, y1 - t, z, z + t))
        zs.append(z + t)
    return out, zs


def picture(b, m, x, y, z, w, h, name="Picture"):
    """A framed picture on a left wall (facing +x)."""
    fr = b.box(f"{name}_Frame", m["frame"], x, x + 0.025, y - w / 2, y + w / 2, z, z + h, 0.006)
    im = b.box(f"{name}_Image", m["print"], x + 0.025, x + 0.026, y - w / 2 + 0.04, y + w / 2 - 0.04, z + 0.04, z + h - 0.04)
    return fr, im
