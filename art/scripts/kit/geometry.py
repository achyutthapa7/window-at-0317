"""Box-based modular kit. Boxes are collected per material and emitted as ONE mesh
per material (few draw calls; spec §11). Everything is axis-aligned except cylinders
and beams (CP43)."""

import math
import os

import bmesh
import bpy
from mathutils import Vector

TEX = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "textures", "src"))
# Tiling texture sets (art/textures/LICENSES.md) and their physical size in metres.
TEXTURED = {
    "MAT_Brick": ("Bricks051", 1.25, 1.25),
    "MAT_Concrete": ("Concrete034", 2.2, 1.1),
    "MAT_ConcreteGround": ("Concrete034", 1.1, 0.55),
}

COLORS = {
    # Starting albedo values from BUILDING_SPEC §6 (refined in CP04).
    "MAT_Concrete": (0x8C, 0x8A, 0x84, 0.9),
    "MAT_ConcreteGround": (0x7E, 0x7C, 0x76, 0.92),
    "MAT_Brick": (0x7A, 0x4B, 0x3A, 0.85),
    "MAT_Steel": (0x2E, 0x3A, 0x36, 0.5),
    "MAT_Dark": (0x14, 0x15, 0x17, 0.95),  # recesses, shutters, interior voids
    "MAT_GlassPlaceholder": (0x1A, 0x20, 0x26, 0.15),  # replaced by real glass in CP06
    "MAT_Roofing": (0x4A, 0x49, 0x46, 0.95),
    "MAT_Pavement": (0x55, 0x53, 0x4F, 0.85),
    "MAT_Asphalt": (0x1C, 0x1D, 0x1F, 0.6),
    "MAT_Frame_Steel": (0x2E, 0x3A, 0x36, 0.5),
    "MAT_Frame_Upvc": (0xD9, 0xD6, 0xCF, 0.4),
    "MAT_Frame_Wood": (0x6B, 0x4A, 0x31, 0.5),
    # CP37: rear, courtyard and party wall.
    "MAT_GhostSign": (0x9A, 0x86, 0x6A, 0.9),  # faded painted lettering band on brick
    "MAT_Bark": (0x2A, 0x24, 0x1F, 0.95),
    "MAT_Leaves": (0x1E, 0x2A, 0x1C, 0.9),
    "MAT_Bin": (0x24, 0x3A, 0x2C, 0.6),
}
# Objects used only as bake emitters/occluders; export_glb.py drops them.
BAKE_ONLY = ("BLD_GlassPlaceholder", "BLD_LitPanes_")
# Emissive light sources: (linear rgb, strength). Interior panes are the static
# lived-in pattern (stand-ins until CP06's interior mapping).
EMISSIVE = {}


def register_emissive(name, rgb, strength):
    EMISSIVE[name] = (rgb, strength)


def srgb_to_linear(c: float) -> float:
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _image(path: str, color: bool):
    img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = "sRGB" if color else "Non-Color"
    return img


def material(name: str):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if name in EMISSIVE:
        rgb, strength = EMISSIVE[name]
        bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
        bsdf.inputs["Emission Strength"].default_value = strength
        return mat
    r, g, b, rough = COLORS[name]
    bsdf.inputs["Roughness"].default_value = rough
    if name not in TEXTURED:
        bsdf.inputs["Base Color"].default_value = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1)
        return mat
    # Textured: the albedo map is tinted toward the spec colour by the vertex colour
    # (COLOR_0, multiplied in by three.js), so the node graph stays glTF-exportable.
    asset = TEXTURED[name][0]
    base = os.path.join(TEX, asset, f"{asset}_1K-JPG_")
    color = nodes.new("ShaderNodeTexImage")
    color.image = _image(base + "Color.jpg", True)
    links.new(color.outputs["Color"], bsdf.inputs["Base Color"])
    rough_tex = nodes.new("ShaderNodeTexImage")
    rough_tex.image = _image(base + "Roughness.jpg", False)
    links.new(rough_tex.outputs["Color"], bsdf.inputs["Roughness"])
    normal_tex = nodes.new("ShaderNodeTexImage")
    normal_tex.image = _image(base + "NormalGL.jpg", False)
    nmap = nodes.new("ShaderNodeNormalMap")
    nmap.inputs["Strength"].default_value = 0.8
    links.new(normal_tex.outputs["Color"], nmap.inputs["Color"])
    links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def mean_linear(name: str):
    """Mean linear albedo of a material's colour map (for the vertex-colour tint)."""
    if name not in TEXTURED:
        return None
    asset = TEXTURED[name][0]
    img = _image(os.path.join(TEX, asset, f"{asset}_1K-JPG_Color.jpg"), True)
    px = img.pixels[:]
    n = len(px) // 4
    step = 97  # sample; exact mean is unnecessary
    acc = [0.0, 0.0, 0.0]
    count = 0
    for i in range(0, n, step):
        for c in range(3):
            acc[c] += srgb_to_linear(px[i * 4 + c] * 255.0)
        count += 1
    return [a / count for a in acc]


def tint(name: str):
    """Grey vertex-colour multiplier matching the map's mean luminance to the spec colour.
    Grey keeps the texture's own hue (a per-channel ratio desaturated the brick)."""
    mean = mean_linear(name)
    if mean is None:
        return (1.0, 1.0, 1.0)
    r, g, b, _ = COLORS[name]
    lum = lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]  # noqa: E731
    target = lum((srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b)))
    k = min(1.0, target / max(lum(mean), 1e-4))
    return (k, k, k)


def _uv(co, normal, size):
    """World-space planar UVs in metres / tile size, by the face's dominant axis."""
    ax = max(range(3), key=lambda i: abs(normal[i]))
    u, v = ((co.y, co.z), (co.x, co.z), (co.x, co.y))[ax]
    return (u / size[0], v / size[1])


class Kit:
    def __init__(self, shade=None):
        """shade(material, x, y, z, box) -> brightness multiplier (grime, variation)."""
        self.parts: dict[str, bmesh.types.BMesh] = {}
        self.shade = shade or (lambda *_: 1.0)
        self.boxes: dict[str, list] = {}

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
        start = len(bm.faces)
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([v[i] for i in f])
        self.boxes.setdefault(key, []).append((start, (x0, x1, y0, y1, z0, z1)))

    def beam(self, key: str, p0, p1, w, h, up=(0.0, 0.0, 1.0)):
        """CP43: an oriented box from p0 to p1 with a w x h cross-section (w across,
        h along `up` as far as it is square to the axis): stair flights, rails,
        a telescope tube, cables, marks drawn on a wall."""
        a, b = Vector(p0), Vector(p1)
        d = b - a
        if d.length < 1e-4:
            return
        side = d.cross(Vector(up))
        if side.length < 1e-6:  # the axis is along `up`: any square side will do
            side = d.cross(Vector((1.0, 0.0, 0.0)))
        side = side.normalized() * (w / 2)
        lift = side.cross(d).normalized() * (h / 2)
        bm = self._bm(key)
        v = [bm.verts.new(p + sx * side + sz * lift) for p in (a, b) for sx in (-1, 1) for sz in (-1, 1)]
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
            self._attributes(key, mat, bm)
            mesh = bpy.data.meshes.new(name)
            bm.to_mesh(mesh)
            bm.free()
            mesh.materials.append(material(mat))
            obj = bpy.data.objects.new(name, mesh)
            obj.parent = parent
            if name.startswith(BAKE_ONLY):
                obj["bake_only"] = True
            bpy.context.scene.collection.objects.link(obj)
            objects.append(obj)
        return objects

    def _attributes(self, key, mat, bm):
        """UVs for textured materials; COLOR_0 = tint x grime for every mesh."""
        if mat in EMISSIVE:
            return
        bm.faces.ensure_lookup_table()
        size = TEXTURED.get(mat, (None, 1.0, 1.0))[1:]
        uv = bm.loops.layers.uv.new("UVMap")
        col = bm.loops.layers.float_color.new("Color")
        base = tint(mat)
        ranges = self.boxes.get(key, [])
        owner = {}
        for i, (start, box) in enumerate(ranges):
            end = ranges[i + 1][0] if i + 1 < len(ranges) else len(bm.faces)
            for f in range(start, end):
                owner[f] = box
        for face in bm.faces:
            box = owner.get(face.index)
            for loop in face.loops:
                co = loop.vert.co
                loop[uv].uv = _uv(co, face.normal, size)
                k = self.shade(mat, co.x, co.y, co.z, box)
                loop[col] = (base[0] * k, base[1] * k, base[2] * k, 1.0)
