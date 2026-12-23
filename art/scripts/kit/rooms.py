"""Eight small lived-in rooms for the interior atlas (guide §3, spec §8). Room space:
window centre at the origin, interior toward +Y, z up. No front wall: the shader's
box intersection supplies it. Plain, everyday, no text or logos."""

ROOM = {"x": 1.7, "zmin": -1.7, "zmax": 1.05, "depth": 4.0}

WALLS = [(0xD8, 0xCF, 0xBC), (0xB9, 0xC4, 0xB0), (0xAE, 0xB8, 0xC0), (0xD6, 0xC4, 0xA4),
         (0xE2, 0xDE, 0xD6), (0xC9, 0xA8, 0x7C), (0xC8, 0xB4, 0xAE), (0x9F, 0xB1, 0xAC)]
LAYOUTS = ["sofa", "bed", "kitchen", "desk", "sofa", "bed", "desk", "kitchen"]


def furnish(kit, i):
    """Furniture as boxes: key is "<object>|<material>" as in the building kit."""
    X, z0, D = ROOM["x"], ROOM["zmin"], ROOM["depth"]
    wall, floor, ceil = f"R_Walls|MAT_RoomWall{i}", "R_Floor|MAT_RoomFloor", "R_Ceil|MAT_RoomCeil"
    kit.box(wall, -X - 0.1, -X, 0, D, z0, ROOM["zmax"])
    kit.box(wall, X, X + 0.1, 0, D, z0, ROOM["zmax"])
    kit.box(wall, -X, X, D, D + 0.1, z0, ROOM["zmax"])
    kit.box(floor, -X, X, 0, D, z0 - 0.1, z0)
    kit.box(ceil, -X, X, 0, D, ROOM["zmax"], ROOM["zmax"] + 0.1)
    kit.box("R_Skirting|MAT_RoomTrim", -X, X, D - 0.02, D, z0, z0 + 0.08)
    fab, wood, dark = f"R_Soft|MAT_RoomFabric{i % 4}", "R_Wood|MAT_RoomWood", "R_Dark|MAT_RoomDark"
    layout = LAYOUTS[i]
    if layout == "sofa":
        kit.box(fab, -1.2, 0.9, D - 0.9, D - 0.05, z0, z0 + 0.45)
        kit.box(fab, -1.2, 0.9, D - 0.25, D - 0.05, z0 + 0.45, z0 + 0.85)
        kit.box(wood, -0.5, 0.3, D - 1.8, D - 1.3, z0, z0 + 0.4)
        kit.box(dark, 1.15, 1.65, D - 0.5, D - 0.05, z0, z0 + 1.9)  # bookcase
    elif layout == "bed":
        kit.box(fab, -1.6, -0.2, 1.6, D - 0.05, z0, z0 + 0.5)
        kit.box(wood, -1.6, -0.2, D - 0.12, D - 0.05, z0, z0 + 1.0)
        kit.box(wood, 0.0, 0.5, D - 0.45, D - 0.05, z0, z0 + 0.55)
        kit.box(dark, 0.9, 1.65, D - 0.6, D - 0.05, z0, z0 + 2.0)  # wardrobe
    elif layout == "kitchen":
        kit.box(wood, -1.65, 1.65, D - 0.6, D - 0.05, z0, z0 + 0.9)
        kit.box("R_Counter|MAT_RoomTrim", -1.65, 1.65, D - 0.62, D - 0.05, z0 + 0.9, z0 + 0.94)
        kit.box(wood, -1.65, 1.65, D - 0.35, D - 0.05, z0 + 1.5, z0 + 2.2)
        kit.box(wood, -0.6, 0.6, 1.4, 2.2, z0 + 0.72, z0 + 0.76)  # table top
        for x in (-0.55, 0.55):
            for y in (1.45, 2.15):
                kit.box(wood, x - 0.03, x + 0.03, y - 0.03, y + 0.03, z0, z0 + 0.72)
    else:  # desk
        kit.box(wood, -1.65, -0.3, D - 0.7, D - 0.05, z0 + 0.72, z0 + 0.76)
        kit.box(dark, -1.0, -0.6, D - 0.35, D - 0.3, z0 + 0.76, z0 + 1.15)  # monitor
        kit.box(fab, -1.1, -0.7, D - 1.3, D - 0.9, z0, z0 + 0.9)  # chair
        kit.box(dark, 0.5, 1.65, D - 0.4, D - 0.05, z0, z0 + 2.1)  # bookcase
    # Picture on a side wall and a lamp: everyday detail readable from outside.
    kit.box("R_Picture|MAT_RoomPicture", -X, -X + 0.03, 2.2, 3.0, 0.0, 0.55)
    return layout
