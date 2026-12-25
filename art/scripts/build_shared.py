"""The shared furniture and prop library as one Blender file (brief §15 C, CP51):
every piece of the real-rooms kit (kit/props.py, living.py, study.py) laid out on a
grid at real size, with the materials of the living room, for review and reuse in
Blender. The rooms build their pieces from the same functions.

    blender -b -P art/scripts/build_shared.py      (npm run art:shared)

Writes art/blender/shared_assets.blend. Nothing here ships to the site."""

import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import living as L  # noqa: E402
from kit import materials as M  # noqa: E402
from kit import props as P  # noqa: E402
from kit import study as S  # noqa: E402
from kit.furniture import Builder  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
M.CC0 = os.path.join(ROOT, "art", "textures", "cc0")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new("SHARED_ASSETS", None)
    bpy.context.scene.collection.objects.link(root)
    b = Builder("shared", root)
    from kit import room602

    m = room602.palette()  # the bedroom's materials, plus the few its kit lacks
    m.update({
        "upholstery": M.image("wool_boucle", 0.5, 0x55654C, 0.95, "Upholstery"),
        "cushion": M.image("wool_boucle", 0.4, 0x8A6A4A, 0.95, "Cushion"),
        "cosy": M.image("wool_boucle", 0.2, 0x8A3C2C, 0.95, "Cosy"), "lace": M.paper(0xEDE8DC),
        "porcelain": M.flat(0xEAE8E0, 0.25, "Porcelain"), "tea": M.flat(0x3A2214, 0.1, "Tea"),
        "dial": M.flat(0xE6DEC8, 0.5, "Dial"), "red": M.flat(0xA8221C, 0.6, "RedInk"),
        "paper": M.paper(0xE2DCCC), "print": M.paper(0x8A7860), "ink": M.flat(0x6A5A4A, 0.7, "Ink"),
        "frame": M.metal(0xA8A8A4, 0.3, "Silver"), "envelope": M.paper(0xD8D0BC), "map": M.paper(0xC8BC98),
        "green_glass": M.flat(0x1E5A3A, 0.15, "GreenGlass"), "lens": M.flat(0x9CA8B0, 0.05, "Lens"),
        "canvas": M.image("rough_linen", 0.4, 0x6A5E46, 0.95, "Canvas"),
        "leather": M.image("brown_leather", 0.3, 0x5A3A24, 0.6, "Leather"),
        "navy": M.image("wool_boucle", 0.3, 0x222A40, 0.9, "Navy"), "folder": M.flat(0x8A7A5A, 0.8, "Folder"),
    })
    pieces = [
        lambda x, y: P.bed(b, m, x, x + 1.4, y, y + 2.0, 0),
        lambda x, y: P.nightstand(b, m, x, x + 0.5, y, y + 0.46, 0, drawer_open=0.15),
        lambda x, y: P.desk(b, m, x, x + 1.1, y, y + 0.6, 0),
        lambda x, y: P.chair(b, m, x + 0.3, y + 0.3, 0),
        lambda x, y: P.wardrobe(b, m, x, x + 0.6, y, y + 1.2, 0),
        lambda x, y: P.lamp(b, dict(m, shade=m["cushion"]), x + 0.2, y + 0.2, 0),
        lambda x, y: P.radiator(b, m, x, x + 1.0, y, 0.15, 0.72),
        lambda x, y: L.armchair(b, m, x + 0.4, y + 0.4, 0),
        lambda x, y: L.tea_table(b, m, x + 0.4, y + 0.4, 0),
        lambda x, y: L.standard_lamp(b, dict(m, shade=m["cushion"]), x + 0.3, y + 0.3, 0),
        lambda x, y: L.sideboard(b, m, x + 0.5, x + 0.95, y, y + 1.5, 0, pulled=0.2),
        lambda x, y: L.bookcase(b, m, x, x + 0.32, y, y + 1.1, 0),
        lambda x, y: L.wall_clock(b, m, x + 0.2, y + 0.3, 1.2),
        lambda x, y: L.teapot(b, m, x + 0.2, y + 0.2, 0),
        lambda x, y: L.cup(b, m, x + 0.2, y + 0.2, 0, 0.6),
        lambda x, y: S.bankers_lamp(b, m, x + 0.2, y + 0.2, 0),
        lambda x, y: S.magnifier(b, m, x + 0.2, y + 0.2, 0),
        lambda x, y: S.sorting_case(b, m, x, x + 1.8, y, y + 0.34, 0, 1.1),
        lambda x, y: S.bag_and_cap(b, m, x + 0.3, y + 0.3, 1.0),
        lambda x, y: S.paper_stack(b, m, x + 0.2, y + 0.2, 0, 0.3, 0.1),
    ]
    for i, make in enumerate(pieces):
        make((i % 5) * 2.6, (i // 5) * 2.8)
    out = os.path.join(ROOT, "art", "blender", "shared_assets.blend")
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
    print(f"build_shared: {len(pieces)} pieces, {len(b.objects)} objects -> {os.path.relpath(out, ROOT)}")


main()
