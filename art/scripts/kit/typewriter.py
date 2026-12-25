"""811's typewriter (CP60, hand-modelled story object, D89): a 1950s portable on the
desk, its keyboard toward the typist (+x), a sheet still in the roller. Replaces the
CP54 box stack the audit called out (docs/AUDIT.md §2). Window-local space, metres.

    objs = typewriter(b, m, cx, cy, z)   # then b.interactive(name, objs)
"""

import math

from mathutils import Matrix

ROWS = (11, 11, 10, 9)  # keys per row, front to back


def _along_y(b, name, mat, x, y0, y1, z, r, seg=16):
    """A cylinder lying along +y (a roller, a knob)."""
    c = b.cyl(name, mat, 0, 0, 0, y1 - y0, r, seg)
    c.data.transform(Matrix.Translation((x, y0, z)) @ Matrix.Rotation(-math.pi / 2, 4, "X"))
    return c


def typewriter(b, m, cx, cy, z):
    """Body (black enamel), keys (cream caps on black stems), carriage, roller and its
    knobs, the return lever, the paper bail and the sheet. Returns its objects."""
    body, chrome, keys, paper = m["black"], m.get("chrome", m["brass"]), m["cream"], m["paper"]
    w = 0.30  # width along y
    y0, y1 = cy - w / 2, cy + w / 2
    out = [
        # the keyboard deck in front, the body rising behind it, the top cover
        b.box("TW_Deck", body, cx + 0.02, cx + 0.15, y0, y1, z, z + 0.03, 0.008),
        b.box("TW_Body", body, cx - 0.13, cx + 0.03, y0, y1, z, z + 0.075, 0.012),
        b.box("TW_Cover", body, cx - 0.1, cx + 0.03, y0 + 0.03, y1 - 0.03, z + 0.075, z + 0.085, 0.006),
        # rubber feet
        *[b.cyl("TW_Foot", body, cx + dx, cy + dy, z - 0.004, z, 0.01, 10)
          for dx in (-0.11, 0.13) for dy in (-w / 2 + 0.02, w / 2 - 0.02)],
    ]
    # Four stepped rows of round keys, each a stem and a cap with a chrome rim.
    for r, n in enumerate(ROWS):
        x = cx + 0.135 - r * 0.026
        kz = z + 0.032 + r * 0.011
        span = (n - 1) * 0.024
        for k in range(n):
            y = cy - span / 2 + k * 0.024 + (0.006 if r % 2 else 0.0)
            out.append(b.cyl("TW_Stem", body, x, y, kz - 0.012, kz, 0.002, 6))
            out.append(b.cyl("TW_Rim", chrome, x, y, kz, kz + 0.003, 0.0085, 14))
            out.append(b.cyl("TW_Key", keys, x, y, kz + 0.003, kz + 0.006, 0.0072, 14))
    out.append(b.box("TW_Space", chrome, cx + 0.152, cx + 0.162, cy - 0.09, cy + 0.09, z + 0.024, z + 0.03, 0.003))
    # The carriage across the back, wider than the body; the roller and its knobs.
    cz = z + 0.1
    out.append(b.box("TW_Carriage", chrome, cx - 0.12, cx - 0.08, y0 - 0.04, y1 + 0.04, z + 0.078, z + 0.088, 0.003))
    out.append(_along_y(b, "TW_Roller", body, cx - 0.1, y0 - 0.02, y1 + 0.02, cz, 0.019, 20))
    for ya, yb in ((y0 - 0.055, y0 - 0.02), (y1 + 0.02, y1 + 0.055)):
        out.append(_along_y(b, "TW_Knob", body, cx - 0.1, ya, yb, cz, 0.016, 16))
    # The return lever, up and out on the left of the carriage.
    lever = b.box("TW_Lever", chrome, cx - 0.085, cx - 0.075, y0 - 0.1, y0 - 0.03, cz + 0.004, cz + 0.01, 0.002)
    b.rotate(lever, 0.35, (cx - 0.08, y0 - 0.03, cz), "X")
    out.append(lever)
    out.append(_along_y(b, "TW_Bail", chrome, cx - 0.082, y0 + 0.01, y1 - 0.01, cz + 0.014, 0.003, 8))
    # The sheet: up from the roller, leaning back.
    out.append(b.panel("TW_Sheet", paper, [(cx - 0.095, y0 + 0.04, cz + 0.016), (cx - 0.095, y1 - 0.04, cz + 0.016),
                                           (cx - 0.15, y1 - 0.04, cz + 0.24), (cx - 0.15, y0 + 0.04, cz + 0.24)]))
    return out
