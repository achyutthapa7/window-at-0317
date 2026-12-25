"""CC0 models in the real rooms (CP59, docs/09 §3, D89): furniture and props from Poly
Haven (art/models/cc0/<id>/, fetched by art/scripts/fetch_cc0.py, listed in
art/textures/LICENSES.md) imported into the room's .blend with their own PBR texture
sets (base colour, normal, ambient-occlusion/roughness/metal). Their materials are
marked `imported`, so the build keeps them as they are (no colour atlas) and bakes only
their light. Window-local space as roomshell.py (room +Y, z up).

    place(b, "desk_lamp_arm_01", "interactive_desk_lamp", (x, y, z), turn=0.4, col="Interactive")
"""

import math
import os

import bpy
from mathutils import Matrix, Vector

from . import cc0clean

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
MODELS = os.path.join(ROOT, "art", "models", "cc0")


def _import(asset_id):
    path = os.path.join(MODELS, asset_id, f"{asset_id}.gltf")
    if not os.path.exists(path):
        raise FileNotFoundError(f"{path}: run python3 art/scripts/fetch_cc0.py")
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path, import_shading="NORMALS")
    return [o for o in bpy.data.objects if o not in before]


def place(b, asset_id, name, at, turn=0.0, height=None, width=None, scale=1.0, col="Props",
          ground=True, tex=512, drop=(), decimate=None, main=None, origin=False, swap=None):
    """Imports a CC0 model, joins its meshes into one object named `name`, and puts the
    middle of its footprint at `at` (x, y) with its base at z = at[2] (`ground`), turned
    `turn` radians about z. `height` or `width` (metres) scales it to size uniformly;
    otherwise `scale`. `tex`: its textures' largest size (px; normal maps half that); `drop`: material names
    (substrings) whose faces are removed (a picture's glass); `decimate`: a triangle
    ratio. An interactive object in several materials is split per material (a glTF
    node has one material here): the part in `main` (a substring) keeps `name`, the
    others are parented to it. `origin`: the model's own z = 0 goes to at[2] (a clamp
    lamp: its clamp hangs below the desk top). `swap`: {substring: material}, a kit
    material in place of a model's own (a print's artwork carrying text). Returns the object (registered with the builder)."""
    new = _import(asset_id)
    meshes = [o for o in new if o.type == "MESH"]
    for o in new:  # bake parent transforms into the meshes, drop empties
        if o.type == "MESH":
            mw = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = mw
    for o in meshes:
        o.data.transform(o.matrix_world)
        o.matrix_world = Matrix.Identity(4)
    for o in new:
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)
    for o in bpy.data.objects:
        o.select_set(False)
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = meshes[0]
    obj.name = obj.data.name = name
    pts = [v.co for v in obj.data.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    size = hi - lo
    k = scale
    if height:
        k = height / size.z
    elif width:
        k = width / max(size.x, size.y)
    bz = 0.0 if origin else lo.z if ground else (lo.z + hi.z) / 2
    base = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, bz))
    m = (Matrix.Translation(Vector(at)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(k, 4)
         @ Matrix.Translation(-base))
    obj.data.transform(m)
    for p in obj.data.polygons:
        p.use_smooth = True
    if drop:
        _drop(obj, drop)
    if decimate:
        mod = obj.modifiers.new("Decimate", "DECIMATE")
        mod.ratio = decimate
        bpy.ops.object.modifier_apply(modifier=mod.name)
    swapped = False
    for i, mat in enumerate(obj.data.materials):
        for key, own in (swap or {}).items():
            if mat is not None and key in mat.name:
                obj.data.materials[i] = own
                own["swapped"] = swapped = True
    for mat in obj.data.materials:
        if mat is not None and not mat.get("imported") and not mat.get("swapped"):
            mat["imported"] = True
            mat.name = f"MAT_CC0_{mat.name}"
            _shrink(mat, tex)
    # A swapped part becomes its own object, so the room's colour atlas bakes it.
    many = len(obj.data.materials) > 1 and (swapped or col == "Interactive")
    parts = _split(obj) if many else [obj]
    if main:
        parts.sort(key=lambda o: main not in o.data.materials[0].name)
    node, rest = parts[0], parts[1:]
    for k, o in enumerate(rest):  # free `name` first, so the node never gets ".001"
        o.name = o.data.name = f"{name}_tmp{k}"
    node.name = node.data.name = name
    for o in parts:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        b.cols[col].objects.link(o)
        o.parent = b.parent
        b.objects.append(o)
    if col == "Interactive":
        node["room"], node["interactive"] = b.room, True
    prefix = getattr(b, "room_prefix", "R")
    for k, o in enumerate(rest):
        if col != "Interactive":  # a static part: merged per material like the rest
            o.name = o.data.name = f"{name}_part{k + 1}"
            continue
        o.name = o.data.name = f"{prefix}_{name[len('interactive_'):]}_part{k + 1}"
        o.parent = node
        o["keep"] = True
    return node


def _drop(obj, names):
    """Removes the faces in the materials named (substrings), then unused slots."""
    import bmesh

    bad = {i for i, m in enumerate(obj.data.materials) if m and any(n in m.name for n in names)}
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in bad], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    for i in sorted(bad, reverse=True):
        obj.data.materials.pop(index=i)


def _split(obj):
    """Separates an object per material; returns the parts."""
    for o in bpy.data.objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    before = set(bpy.data.objects)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="MATERIAL")
    bpy.ops.object.mode_set(mode="OBJECT")
    parts = [obj] + [o for o in bpy.data.objects if o not in before]
    for o in parts:  # each part keeps only its own material
        used = {p.material_index for p in o.data.polygons}
        for i in sorted(set(range(len(o.data.materials))) - used, reverse=True):
            o.data.materials.pop(index=i)
    return parts


def _shrink(mat, size):
    """Scales the material's images down to `size` px (once each) and packs them, so
    the export writes the smaller image."""
    for node in mat.node_tree.nodes:
        img = getattr(node, "image", None)
        if node.type != "TEX_IMAGE" or img is None or img.get("shrunk"):
            continue
        cc0clean.clean(img)  # no text or brand marks (LICENSES.md)
        w, h = img.size
        # Normal maps ship in UASTC (about 1 byte a pixel, optimize.mjs): half the size.
        size = size // 2 if "_nor" in img.name else size
        if max(w, h) > size:
            img.scale(size, max(1, round(h * size / w)))
            img.pack()
        img["shrunk"] = True


def footprint(obj):
    """(x0, x1, y0, y1, z0, z1) of an object's mesh, in its own (room) space."""
    pts = [v.co for v in obj.data.vertices]
    return (min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts),
            max(p.y for p in pts), min(p.z for p in pts), max(p.z for p in pts))


DEG = math.pi / 180
