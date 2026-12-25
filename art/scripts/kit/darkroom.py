"""Darkroom and radio-room pieces for the real rooms (CP53; shared_assets library, part
four): developing trays, an enlarger, a red safelight, prints on a drying line, a camera
on a tripod, chemical bottles; a valve radio, a chair, a lamp. Same conventions."""

import math

from mathutils import Matrix, Vector


def tray(b, m, x, y, z, w=0.42, d=0.34, name="Tray"):
    """A shallow developing tray with its chemistry (two materials: the tray, the
    liquid). Returns (tray, liquid)."""
    t = b.box(f"{name}", m["tray"], x, x + w, y, y + d, z, z + 0.012, 0.004)
    walls = [b.box(f"{name}_Wall", m["tray"], a, c, e, g, z, z + 0.05, 0.004)
             for a, c, e, g in ((x, x + w, y, y + 0.012), (x, x + w, y + d - 0.012, y + d),
                                (x, x + 0.012, y, y + d), (x + w - 0.012, x + w, y, y + d))]
    liquid = b.box(f"{name}_Chem", m["chem"], x + 0.012, x + w - 0.012, y + 0.012, y + d - 0.012, z + 0.012, z + 0.032)
    return [t] + walls, liquid


def enlarger(b, m, x, y, z, height=0.9, name="Enlarger"):
    """Baseboard, column and the head (lamp house, bellows, lens) facing down at the
    baseboard. Returns (static parts, the head: the toggle's node)."""
    base = b.box(f"{name}_Base", m["wood"], x - 0.32, x + 0.32, y - 0.22, y + 0.28, z, z + 0.03, 0.006)
    column = b.box(f"{name}_Column", m["steel"], x - 0.03, x + 0.03, y + 0.2, y + 0.26, z + 0.03, z + height, 0.006)
    arm = b.box(f"{name}_Arm", m["steel"], x - 0.03, x + 0.03, y + 0.02, y + 0.24, z + height - 0.32, z + height - 0.27, 0.005)
    head = b.box(f"{name}_Head", m["steel"], x - 0.12, x + 0.12, y - 0.12, y + 0.1, z + height - 0.3, z + height - 0.12, 0.02)
    lamp = b.lathe(f"{name}_LampHouse", m["steel"], [(0.0, 0.0), (0.09, 0.0), (0.09, 0.12), (0.05, 0.16), (0.0, 0.16)], x, y - 0.01, z + height - 0.12)
    bellows = b.lathe(f"{name}_Bellows", m["black"], [(0.08, 0.0), (0.07, 0.02), (0.08, 0.04), (0.07, 0.06), (0.08, 0.08), (0.07, 0.1)], x, y - 0.01, z + height - 0.42)
    lens = b.cyl(f"{name}_Lens", m["black"], x, y - 0.01, z + height - 0.48, z + height - 0.42, 0.035, 20)
    knob = b.cyl(f"{name}_Knob", m["black"], 0, 0, 0, 0.04, 0.02, 14)
    knob.data.transform(Matrix.Translation((x + 0.03, y + 0.23, z + height - 0.3)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    return [base, column, arm, lamp, bellows, lens, knob], head


def drying_line(b, m, x0, x1, y, z, n=7, offset=0.0, name="Line"):
    """A line across the room with `n` prints pegged on it (white border, dark image,
    one lit window in each). Returns (line, prints, borders and pegs)."""
    line = b.cyl(f"{name}", m["line"], 0, 0, x0, x1, 0.002, 6)
    line.data.transform(Matrix.Translation((0, y, z)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    prints, rest = [], []
    for i in range(n):
        x = x0 + 0.3 + i * (x1 - x0 - 0.6) / max(1, n - 1) + offset
        sway = 0.04 * math.sin(i * 1.7)
        border = b.panel(f"{name}_Border", m["print"], [(x, y, z - 0.27), (x + 0.2, y, z - 0.27), (x + 0.2, y, z - 0.01), (x, y, z - 0.01)])
        image = b.panel(f"{name}_Image", m["print_dark"], [(x + 0.015, y - 0.002, z - 0.24), (x + 0.185, y - 0.002, z - 0.24), (x + 0.185, y - 0.002, z - 0.04), (x + 0.015, y - 0.002, z - 0.04)])
        lit = b.panel(f"{name}_Window", m["print"], [(x + 0.06 + 0.02 * (i % 3), y - 0.003, z - 0.16), (x + 0.085 + 0.02 * (i % 3), y - 0.003, z - 0.16),
                                                     (x + 0.085 + 0.02 * (i % 3), y - 0.003, z - 0.13), (x + 0.06 + 0.02 * (i % 3), y - 0.003, z - 0.13)])
        peg = b.box(f"{name}_Peg", m["peg"], x + 0.085, x + 0.115, y - 0.008, y + 0.008, z - 0.04, z + 0.025, 0.003)
        for o in (border, image, lit, peg):
            b.rotate(o, sway, (x + 0.1, y, z), "Y")
        prints.append(image)
        rest += [border, lit, peg]
    return line, prints, rest


def tripod_camera(b, m, x, y, f, h=1.3, aim=0.0, name="Camera"):
    """A camera on a tripod at eye height, aimed toward -y (`aim` turns it about z).
    Returns (tripod parts, camera body and lens)."""
    legs = []
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.4
        foot = (x + 0.32 * math.cos(a), y + 0.32 * math.sin(a), f)
        leg = b.cyl(f"{name}_Leg", m["steel"], 0, 0, 0, 1, 0.011, 8)
        top = (x, y, f + h - 0.08)
        d = [top[i] - foot[i] for i in range(3)]
        ln = math.sqrt(sum(c * c for c in d))
        leg.data.transform(Matrix.Translation(foot) @ Matrix.Scale(ln, 4, (0, 0, 1)) @ Matrix.Identity(4))

        q = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4()
        leg.data.transform(Matrix.Translation(foot) @ q @ Matrix.Translation([-c for c in foot]))
        legs.append(leg)
    head = b.cyl(f"{name}_Head", m["black"], x, y, f + h - 0.1, f + h - 0.04, 0.04, 14)
    body = b.box(f"{name}_Body", m["black"], x - 0.08, x + 0.08, y - 0.05, y + 0.05, f + h - 0.04, f + h + 0.07, 0.01)
    top = b.box(f"{name}_Prism", m["black"], x - 0.03, x + 0.03, y - 0.035, y + 0.035, f + h + 0.07, f + h + 0.11, 0.008)
    lens = b.cyl(f"{name}_Lens", m["black"], 0, 0, 0, 0.11, 0.034, 20)
    lens.data.transform(Matrix.Translation((x, y - 0.05, f + h + 0.015)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    ring = b.cyl(f"{name}_Ring", m["chrome"], 0, 0, 0.1, 0.112, 0.036, 20)
    ring.data.transform(Matrix.Translation((x, y - 0.05, f + h + 0.015)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    cam = [body, top, lens, ring]
    for o in legs + [head] + cam:
        b.rotate(o, aim, (x, y, 0))
    return legs + [head], cam


def bottle(b, m, x, y, z, h=0.24, r=0.05, key="amber", name="Bottle"):
    return b.lathe(f"{name}", m[key], [(0.0, 0.0), (r, 0.0), (r, h * 0.7), (r * 0.4, h * 0.85), (r * 0.35, h), (0.0, h)], x, y, z, 20)


def valve_radio(b, m, x, y, z, name="Radio"):
    """A wooden valve radio facing -x (it stands against a right wall): cabinet, cloth
    grille, a lit dial strip and the tuning knob. Returns (cabinet parts, dial, knob)."""
    w = m["wood"]
    body = b.box(f"{name}_Cabinet", w, x - 0.26, x, y - 0.24, y + 0.24, z, z + 0.32, 0.03, segments=3)
    grille = b.box(f"{name}_Grille", m["grille"], x - 0.262, x - 0.258, y - 0.2, y + 0.2, z + 0.14, z + 0.29, 0.004)
    dial = b.box(f"{name}_Dial", m["dial_glow"], x - 0.262, x - 0.258, y - 0.18, y + 0.12, z + 0.05, z + 0.11, 0.003)
    knob = b.cyl(f"{name}_Knob", m["bakelite"], 0, 0, 0, 0.03, 0.022, 20)
    knob.data.transform(Matrix.Translation((x - 0.29, y + 0.17, z + 0.08)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    knob2 = b.cyl(f"{name}_Knob2", m["bakelite"], 0, 0, 0, 0.025, 0.018, 20)
    knob2.data.transform(Matrix.Translation((x - 0.285, y - 0.21, z + 0.08)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    return [body, grille, knob2], dial, knob
