"""The real-rooms furniture and prop kit (CP51, brief §15): Blender objects with
bevelled edges, turned profiles, cloth-draped soft furnishings and real dimensions.
Each call makes one object in one of the room's collections:

- `Environment`: walls, floor, ceiling, doors, windows, static architecture;
- `Props`: static furniture and belongings;
- `Interactive`: one object per thing a visitor can notice (`interactive_<what>`).

Static objects are joined per material at the end (few draw calls); interactive ones
stay separate, so three.js finds them by name. Window-local space as roomshell.py:
the window opening is centred at the origin on the y = 0 wall, the room is +Y, z up.

Reference sizes (metres): bed 1.4 x 2.0, mattress top 0.55; nightstand 0.45 x 0.40 x
0.55; desk 1.10 x 0.60 x 0.75; chair seat 0.45; wardrobe 1.0 x 0.6 x 2.05; door
0.82 x 2.04; switch at 1.05; socket at 0.30; radiator 0.6 tall, 0.1 deep.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

COLLECTIONS = ("Environment", "Props", "Interactive", "Lights")


def collections():
    out = {}
    for name in COLLECTIONS:
        c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
        if c.name not in bpy.context.scene.collection.children:
            bpy.context.scene.collection.children.link(c)
        out[name] = c
    return out


from .cloth import Cloth  # noqa: E402


class Builder(Cloth):
    def __init__(self, room, parent):
        self.room = room
        self.parent = parent
        self.cols = collections()
        self.objects = []

    # --- primitives -------------------------------------------------------------------

    def _obj(self, name, bm, mat, col, smooth=False):
        mesh = bpy.data.meshes.new(name)
        bm.normal_update()
        bm.to_mesh(mesh)
        bm.free()
        mesh.materials.append(mat)
        if smooth:
            for p in mesh.polygons:
                p.use_smooth = True
        obj = bpy.data.objects.new(name, mesh)
        obj.parent = self.parent
        self.cols[col].objects.link(obj)
        if col == "Interactive":
            obj["room"] = self.room
            obj["interactive"] = True
        self.objects.append(obj)
        return obj

    def box(self, name, mat, x0, x1, y0, y1, z0, z1, bevel=0.0, col="Props", segments=2):
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts)
        bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts)
        if bevel > 0:
            b = min(bevel, (x1 - x0) / 2.1, (y1 - y0) / 2.1, (z1 - z0) / 2.1)
            bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=b, segments=segments,
                            affect="EDGES", profile=0.5, clamp_overlap=True)
        return self._obj(name, bm, mat, col, smooth=bevel > 0)

    def cyl(self, name, mat, cx, cy, z0, z1, r, seg=24, col="Props", bevel=0.0, r_top=None):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r,
                              radius2=r if r_top is None else r_top, depth=z1 - z0)
        bmesh.ops.translate(bm, vec=(cx, cy, (z0 + z1) / 2), verts=bm.verts)
        if bevel > 0:
            rim = [e for e in bm.edges if not e.is_manifold or abs(e.calc_face_angle(0)) > 0.8]
            bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
        obj = self._obj(name, bm, mat, col, smooth=True)
        self._autosmooth(obj)
        return obj

    def lathe(self, name, mat, profile, cx, cy, z, seg=32, col="Props"):
        """A turned object from a (radius, height) profile, bottom to top."""
        bm = bmesh.new()
        rings = []
        for r, h in profile:
            ring = []
            for i in range(seg):
                a = 2 * math.pi * i / seg
                ring.append(bm.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), z + h)))
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                bm.faces.new((a[i], a[j], b[j], b[i]))
        if profile[0][0] > 1e-4:
            bm.faces.new(list(reversed(rings[0])))
        if profile[-1][0] > 1e-4:
            bm.faces.new(rings[-1])
        obj = self._obj(name, bm, mat, col, smooth=True)
        self._autosmooth(obj)
        return obj

    def panel(self, name, mat, corners, col="Props", thickness=0.0):
        """A flat quad from four points (paper, a photograph, a note), with optional
        thickness along its normal."""
        bm = bmesh.new()
        vs = [bm.verts.new(c) for c in corners]
        f = bm.faces.new(vs)
        if thickness <= 0:
            # Both sides (CP56): the bake lights one face only, and a quad wound toward
            # its wall baked black in the browser. The back face sits 0.6 mm behind.
            bm.normal_update()
            n = f.normal.copy()
            bm.faces.new([bm.verts.new(v.co - n * 0.0006) for v in reversed(vs)])
        if thickness > 0:
            r = bmesh.ops.extrude_face_region(bm, geom=[f])
            n = f.normal.copy()
            moved = [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]
            bmesh.ops.translate(bm, vec=-n * thickness, verts=moved)
        return self._obj(name, bm, mat, col)

    # --- helpers ----------------------------------------------------------------------

    def _autosmooth(self, obj, angle=0.6):
        """Smooth curved faces, keep the hard edges hard (Blender 4.1+: by angle)."""
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        for e in bm.edges:
            if e.is_manifold and e.calc_face_angle(0) > angle:
                e.smooth = False
        bm.to_mesh(obj.data)
        bm.free()

    def _freeze(self, obj):
        """Replaces an object's mesh by its evaluated mesh (after the cloth)."""
        dg = bpy.context.evaluated_depsgraph_get()
        ev = obj.evaluated_get(dg)
        mesh = bpy.data.meshes.new_from_object(ev)
        old = obj.data
        obj.modifiers.clear()
        obj.data = mesh
        bpy.data.meshes.remove(old)

    def apply(self, obj):
        if not obj.modifiers:
            return obj
        self._freeze(obj)
        return obj

    def rotate(self, obj, angle, pivot, axis="Z"):
        """Rotates an object's mesh about a point (keeps the origin at 0)."""
        m = (Matrix.Translation(Vector(pivot)) @ Matrix.Rotation(angle, 4, axis)
             @ Matrix.Translation(-Vector(pivot)))
        obj.data.transform(m)
        return obj

    def interactive(self, name, objs):
        """One interactive object (brief §15 F) from one or more objects. A glTF node
        has one material here, so parts in other materials are joined per material
        and parented to it (kept apart from the static merge): picking walks up to the
        node, and they move with it. Returns the node."""
        objs = objs if isinstance(objs, list) else [objs]
        groups = {}
        for o in objs:
            groups.setdefault(o.data.materials[0].name if o.data.materials else "", []).append(o)
        first, *rest = groups.values()
        node = self.join(name, first)
        node.name = name
        for c in list(node.users_collection):
            c.objects.unlink(node)
        self.cols["Interactive"].objects.link(node)
        node["room"], node["interactive"] = self.room, True
        prefix = getattr(self, "room_prefix", "R")
        for k, g in enumerate(rest):
            part = self.join(f"{prefix}_{name[len('interactive_'):]}_part{k + 1}", g)
            part.parent = node
            part["keep"] = True
        return node

    def join(self, name, objs):
        """Joins objects into the first one (same collection), renamed `name`."""
        objs = [o for o in objs if o]
        if len(objs) < 2:
            if objs:
                objs[0].name = name
            return objs[0] if objs else None
        target = objs[0]
        gone = {o.as_pointer() for o in objs[1:]}
        self.objects = [o for o in self.objects if o.as_pointer() not in gone]
        for o in bpy.data.objects:
            o.select_set(False)
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = target
        bpy.ops.object.join()
        target.name = name
        target.data.name = name
        return target


def merge_static(builder):
    """Joins every Environment and Props object per material (one mesh each: few
    draw calls). Interactive objects, and objects marked `keep` (a moving part, a
    spinning fan), stay as they are."""
    groups = {}
    for o in list(builder.objects):
        if o.type != "MESH" or o.get("keep") or o.get("interactive"):
            continue
        if not any(o.name in c.objects for c in (builder.cols["Environment"], builder.cols["Props"])):
            continue
        mat = o.data.materials[0].name if o.data.materials else "none"
        col = "Environment" if o.name in builder.cols["Environment"].objects else "Props"
        groups.setdefault((col, mat), []).append(o)
    for (col, mat), objs in groups.items():
        builder.join(f"{builder.room_prefix}_{col}_{mat.replace('MAT_', '')}", objs)
