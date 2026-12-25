"""Shared furniture and props for the real rooms (CP51; the shared_assets library).
Each function builds one piece with real dimensions at a placement (x, y: the piece's
centre or corner as documented; z: the floor or the surface it stands on) and returns
the objects it made, so a room can join, rename or mark them. `m` is a dict of the
room's materials (kit/materials.py presets)."""

import math


def bed(b, m, x0, x1, y0, y1, f, name="Bed"):
    """A low wooden bed, head at y1: frame, legs, slatted base, mattress, headboard.
    Returns (frame objects, mattress) so the room can drape bedding over it."""
    h_frame, h_mat = 0.32, 0.22
    frame = [
        b.box(f"{name}_SideL", m["oak"], x0, x0 + 0.05, y0, y1, f + 0.14, f + h_frame, 0.008),
        b.box(f"{name}_SideR", m["oak"], x1 - 0.05, x1, y0, y1, f + 0.14, f + h_frame, 0.008),
        b.box(f"{name}_Foot", m["oak"], x0, x1, y0, y0 + 0.05, f + 0.14, f + h_frame + 0.05, 0.01),
        b.box(f"{name}_Head", m["oak"], x0 - 0.02, x1 + 0.02, y1 - 0.06, y1, f + 0.14, f + 1.0, 0.015),
    ]
    for x in (x0 + 0.03, x1 - 0.03):
        for y in (y0 + 0.03, y1 - 0.03):
            frame.append(b.box(f"{name}_Leg", m["oak"], x - 0.03, x + 0.03, y - 0.03, y + 0.03, f, f + 0.16, 0.005))
    mattress = b.box(f"{name}_Mattress", m["sheet"], x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.06,
                     f + h_frame - 0.06, f + h_frame + h_mat - 0.06, 0.06, segments=4)
    return frame, mattress


def nightstand(b, m, x0, x1, y0, y1, f, h=0.55, drawer_open=0.0, name="Nightstand"):
    """A small cabinet with one drawer (modelled at `drawer_open` metres out, toward -y)
    and a shelf. Returns (static objects, drawer objects)."""
    t = 0.018
    w = m["oak"]
    stat = [
        b.box(f"{name}_Top", w, x0 - 0.01, x1 + 0.01, y0 - 0.01, y1, f + h - 0.025, f + h, 0.006),
        b.box(f"{name}_SideL", w, x0, x0 + t, y0, y1, f + 0.05, f + h - 0.025),
        b.box(f"{name}_SideR", w, x1 - t, x1, y0, y1, f + 0.05, f + h - 0.025),
        b.box(f"{name}_Back", w, x0, x1, y1 - t, y1, f + 0.05, f + h - 0.025),
        b.box(f"{name}_Shelf", w, x0 + t, x1 - t, y0 + 0.02, y1, f + 0.2, f + 0.2 + t),
        b.box(f"{name}_Base", w, x0, x1, y0, y1, f + 0.05, f + 0.05 + t),
    ]
    for x in (x0 + 0.02, x1 - 0.02):
        for y in (y0 + 0.02, y1 - 0.02):
            stat.append(b.cyl(f"{name}_Leg", w, x, y, f, f + 0.05, 0.012, 10))
    d = -drawer_open
    z0, z1 = f + h - 0.2, f + h - 0.035
    drawer = [
        b.box(f"{name}_DrawerFront", w, x0 + 0.005, x1 - 0.005, y0 - 0.01 + d, y0 + 0.008 + d, z0, z1, 0.004),
        b.box(f"{name}_DrawerBox", w, x0 + t + 0.004, x1 - t - 0.004, y0 + 0.008 + d, y1 - 0.04 + d, z0 + 0.01, z0 + 0.015),
        b.box(f"{name}_DrawerSideL", w, x0 + t + 0.004, x0 + t + 0.016, y0 + d, y1 - 0.04 + d, z0 + 0.01, z1 - 0.03),
        b.box(f"{name}_DrawerSideR", w, x1 - t - 0.016, x1 - t - 0.004, y0 + d, y1 - 0.04 + d, z0 + 0.01, z1 - 0.03),
        b.box(f"{name}_DrawerBack", w, x0 + t, x1 - t, y1 - 0.052 + d, y1 - 0.04 + d, z0 + 0.01, z1 - 0.03),
        b.cyl(f"{name}_Knob", m["brass"], (x0 + x1) / 2, y0 - 0.02 + d, (z0 + z1) / 2 - 0.006, (z0 + z1) / 2 + 0.006, 0.012, 12),
    ]
    for o in drawer[-1:]:
        b.rotate(o, math.pi / 2, ((x0 + x1) / 2, y0 - 0.02 + d, (z0 + z1) / 2), "X")
    return stat, drawer


def desk(b, m, x0, x1, y0, y1, f, h=0.75, name="Desk"):
    w = m["oak"]
    out = [b.box(f"{name}_Top", w, x0, x1, y0, y1, f + h - 0.03, f + h, 0.006)]
    for x in (x0 + 0.04, x1 - 0.04):
        for y in (y0 + 0.04, y1 - 0.04):
            out.append(b.box(f"{name}_Leg", w, x - 0.022, x + 0.022, y - 0.022, y + 0.022, f, f + h - 0.03, 0.004))
    out.append(b.box(f"{name}_Apron", w, x0 + 0.06, x1 - 0.06, y1 - 0.06, y1 - 0.04, f + h - 0.12, f + h - 0.03))
    return out


def chair(b, m, cx, cy, f, turn=0.0, name="Chair"):
    """A bentwood-style chair facing -y before `turn` (radians about z)."""
    w = m["dark_wood"]
    s = 0.21
    out = [b.box(f"{name}_Seat", w, cx - s, cx + s, cy - s, cy + s, f + 0.43, f + 0.46, 0.01)]
    for dx in (-s + 0.025, s - 0.025):
        for dy in (-s + 0.025, s - 0.025):
            top = f + 0.43 if dy < 0 else f + 0.9
            out.append(b.cyl(f"{name}_Leg", w, cx + dx, cy + dy, f, top, 0.015, 10, r_top=0.013))
    for z in (f + 0.62, f + 0.86):
        out.append(b.box(f"{name}_Rail", w, cx - s + 0.02, cx + s - 0.02, cy + s - 0.035, cy + s - 0.015, z, z + 0.05, 0.008))
    for o in out:
        b.rotate(o, turn, (cx, cy, 0))
    return out


def wardrobe(b, m, x0, x1, y0, y1, f, h=2.05, name="Wardrobe"):
    """A painted two-door wardrobe whose doors face +x (it stands on the left wall)."""
    p = m["paint"]
    out = [b.box(f"{name}_Body", p, x0, x1, y0, y1, f + 0.06, f + h, 0.008)]
    out.append(b.box(f"{name}_Plinth", p, x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, f, f + 0.06))
    mid = (y0 + y1) / 2
    for a, c in ((y0 + 0.01, mid - 0.003), (mid + 0.003, y1 - 0.01)):
        out.append(b.box(f"{name}_Door", p, x1, x1 + 0.012, a, c, f + 0.08, f + h - 0.03, 0.004))
    for y in (mid - 0.04, mid + 0.04):
        out.append(b.box(f"{name}_Handle", m["brass"], x1 + 0.012, x1 + 0.03, y - 0.006, y + 0.006, f + 1.0, f + 1.16, 0.004))
    return out


def lamp(b, m, cx, cy, z, name="DeskLamp"):
    """A small table lamp: weighted base, stem, cone shade (open below)."""
    base = b.lathe(f"{name}_Base", m["black"], [(0.0, 0), (0.075, 0), (0.075, 0.012), (0.06, 0.022), (0.0, 0.024)], cx, cy, z)
    stem = b.cyl(f"{name}_Stem", m["brass"], cx, cy, z + 0.02, z + 0.34, 0.007, 10)
    shade = b.lathe(f"{name}_Shade", m["shade"], [(0.11, 0.0), (0.105, 0.01), (0.065, 0.15), (0.06, 0.155)],
                    cx, cy, z + 0.25)
    return [base, stem, shade]


def clock(b, m, cx, cy, z, name="Clock"):
    """A bedside alarm clock facing +x (the bed): a rounded body and its red face."""
    body = b.box(f"{name}_Body", m["black"], cx - 0.04, cx + 0.04, cy - 0.08, cy + 0.08, z, z + 0.085, 0.015, segments=3)
    face = b.box(f"{name}Face", m["clock"], cx + 0.039, cx + 0.042, cy - 0.06, cy + 0.06, z + 0.02, z + 0.065)
    return body, face


def phone(b, m, cx, cy, z, rot=0.3, name="Phone"):
    body = b.box(f"{name}_Body", m["black"], cx - 0.037, cx + 0.037, cy - 0.077, cy + 0.077, z, z + 0.008, 0.006, segments=3)
    screen = b.box(f"{name}Screen", m["screen"], cx - 0.033, cx + 0.033, cy - 0.07, cy + 0.07, z + 0.008, z + 0.0085)
    for o in (body, screen):
        b.rotate(o, rot, (cx, cy, z))
    return body, screen


def glass_of_water(b, m, cx, cy, z, name="Glass"):
    return b.lathe(f"{name}", m["glass"], [(0.0, 0), (0.032, 0), (0.034, 0.005), (0.038, 0.11), (0.036, 0.11)], cx, cy, z, 20)


def mug(b, m, cx, cy, z, name="Mug"):
    body = b.lathe(f"{name}", m["ceramic"], [(0.0, 0), (0.04, 0), (0.042, 0.008), (0.043, 0.095), (0.039, 0.095), (0.038, 0.012), (0.0, 0.012)], cx, cy, z, 24)
    handle = b.box(f"{name}_Handle", m["ceramic"], cx + 0.04, cx + 0.065, cy - 0.006, cy + 0.006, z + 0.025, z + 0.075, 0.005)
    return [body, handle]


def books(b, m, x, y0, z, spines, depth=0.17, lean=0.0, name="Books"):
    """A row of upright books along +y from y0 (spines face +x): (thickness, height, colour key)."""
    out, y = [], y0
    for t, h, key in spines:
        o = b.box(f"{name}", m[key], x - depth / 2, x + depth / 2, y, y + t, z, z + h, 0.002)
        out.append(o)
        y += t + 0.002
    if lean:
        last = out[-1]
        b.rotate(last, lean, (x, y, z), "X")
    return out


def frame_photo(b, m, x, y, z, w, h, facing="-y", name="Photo"):
    """A picture frame standing on a surface (or on a wall: `facing` +x/-x/-y)."""
    t = 0.012
    if facing == "-y":
        fr = b.box(f"{name}_Frame", m["black"], x - w / 2, x + w / 2, y, y + t, z, z + h, 0.003)
        ph = b.box(f"{name}Image", m["photo"], x - w / 2 + 0.012, x + w / 2 - 0.012, y - 0.001, y, z + 0.012, z + h - 0.012)
    else:
        s = 1 if facing == "+x" else -1
        fr = b.box(f"{name}_Frame", m["black"], x - t * (s < 0), x + t * (s > 0), y - w / 2, y + w / 2, z, z + h, 0.003)
        px = x + t * s if s > 0 else x - t
        ph = b.box(f"{name}Image", m["photo"], px, px + 0.001 * s, y - w / 2 + 0.012, y + w / 2 - 0.012, z + 0.012, z + h - 0.012)
    return fr, ph


def radiator(b, m, x0, x1, y, z0, z1, name="Radiator"):
    """A panel radiator against a wall at y (fins every 5 cm)."""
    out = [b.box(f"{name}_Panel", m["paint"], x0, x1, y, y + 0.05, z0, z1, 0.008)]
    x = x0 + 0.025
    while x < x1 - 0.02:
        out.append(b.box(f"{name}_Fin", m["paint"], x - 0.008, x + 0.008, y + 0.05, y + 0.09, z0 + 0.03, z1 - 0.03, 0.004))
        x += 0.05
    out.append(b.cyl(f"{name}_Valve", m["chrome"], x1 + 0.03, y + 0.05, z0 - 0.08, z0 + 0.06, 0.012, 10))
    return out


def switch(b, m, x, y, z, facing="-y", name="Switch"):
    """A wall switch plate (8 x 8 cm) on a wall facing `facing`."""
    if facing == "-y":
        return [b.box(f"{name}", m["plastic"], x - 0.04, x + 0.04, y - 0.01, y, z - 0.04, z + 0.04, 0.004),
                b.box(f"{name}_Rocker", m["plastic"], x - 0.015, x + 0.015, y - 0.016, y - 0.01, z - 0.025, z + 0.025, 0.003)]
    s = 1 if facing == "+x" else -1
    return [b.box(f"{name}", m["plastic"], x, x + 0.01 * s, y - 0.04, y + 0.04, z - 0.04, z + 0.04, 0.004),
            b.box(f"{name}_Rocker", m["plastic"], x + 0.01 * s, x + 0.016 * s, y - 0.015, y + 0.015, z - 0.025, z + 0.025, 0.003)]


def cable(b, mat, points, r=0.003, name="Cable"):
    """A cable through points (a curve with a round bevel, converted to a mesh)."""
    import bpy

    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = r
    curve.bevel_resolution = 2
    sp = curve.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, c in zip(sp.points, points):
        p.co = (*c, 1.0)
    sp.use_endpoint_u = True
    sp.order_u = 3
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    mesh.materials.clear()
    mesh.materials.append(mat)
    out = bpy.data.objects.new(name, mesh)
    out.parent = b.parent
    b.cols["Props"].objects.link(out)
    b.objects.append(out)
    return out
