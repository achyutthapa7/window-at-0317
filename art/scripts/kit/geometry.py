"""Box-based modular kit. Boxes are collected per material and emitted as ONE mesh
per material (few draw calls; spec §11). Everything is axis-aligned except cylinders."""

import math

import bmesh
import bpy

COLORS = {
    # Starting albedo values from BUILDING_SPEC §6 (refined in CP04).
    "MAT_Concrete": (0x8C, 0x8A, 0x84, 0.9),
    "MAT_ConcreteGround": (0x7E, 0x7C, 0x76, 0.92),
    "MAT_Brick": (0x7A, 0x4B, 0x3A, 0.85),
    "MAT_Steel": (0x2E, 0x3A, 0x36, 0.5),
    "MAT_Dark": (0x14, 0x15, 0x17, 0.95),  # recesses, shutters, interior voids
    "MAT_GlassPlaceholder": (0x1A, 0x20, 0x26, 0.15),  # replaced by real glass in CP06
    "MAT_Roofing": (0x4A, 0x49, 0x46, 0.95),
}


def srgb_to_linear(c: float) -> float:
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def material(name: str):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    r, g, b, rough = COLORS[name]
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1)
    bsdf.inputs["Roughness"].default_value = rough
    return mat


class Kit:
    def __init__(self):
        self.parts: dict[str, bmesh.types.BMesh] = {}

    def _bm(self, key: str) -> bmesh.types.BMesh:
        if key not in self.parts:
            self.parts[key] = bmesh.new()
        return self.parts[key]

    def box(self, key: str, x0, x1, y0, y1, z0, z1):
        """Axis-aligned box from min/max corners (any order)."""
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        if x1 - x0 < 1e-4 or y1 - y0 < 1e-4 or z1 - z0 < 1e-4:
            return
        bm = self._bm(key)
        v = [bm.verts.new((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([v[i] for i in f])

    def cylinder(self, key: str, cx, cy, z0, z1, r, segments=16):
        bm = self._bm(key)
        bottom, top = [], []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            bottom.append(bm.verts.new((x, y, z0)))
            top.append(bm.verts.new((x, y, z1)))
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new((bottom[i], bottom[j], top[j], top[i]))
        bm.faces.new(list(reversed(bottom)))
        bm.faces.new(top)

    def emit(self, parent) -> list:
        """One object per part key ("<OBJECT>|<MATERIAL>")."""
        objects = []
        for key, bm in self.parts.items():
            name, mat = key.split("|")
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            mesh = bpy.data.meshes.new(name)
            bm.to_mesh(mesh)
            bm.free()
            mesh.materials.append(material(mat))
            obj = bpy.data.objects.new(name, mesh)
            obj.parent = parent
            bpy.context.scene.collection.objects.link(obj)
            objects.append(obj)
        return objects
