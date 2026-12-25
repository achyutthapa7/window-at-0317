"""Soft things for the real rooms' Builder (CP51): sheets of paper, cushions and
pillows, hanging curtains, and cloth dropped by Blender's solver (bedding, a cardigan
over a chair). Mixed into furniture.Builder; same conventions."""

import math

import bmesh
import bpy


class Cloth:
    def sheet(self, name, mat, x0, x1, y0, y1, z, rot=0.0, curl=0.0, col="Props", nx=6, ny=6):
        """A sheet of paper lying flat at height z, turned by `rot` (rad), with a curl."""
        bm = bmesh.new()
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        w, h = x1 - x0, y1 - y0
        grid = {}
        for i in range(nx + 1):
            for j in range(ny + 1):
                u, v = i / nx - 0.5, j / ny - 0.5
                lx, ly = u * w, v * h
                lz = curl * (abs(u) * 2) ** 2
                x = cx + lx * math.cos(rot) - ly * math.sin(rot)
                y = cy + lx * math.sin(rot) + ly * math.cos(rot)
                grid[i, j] = bm.verts.new((x, y, z + lz))
        for i in range(nx):
            for j in range(ny):
                bm.faces.new((grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]))
        obj = self._obj(name, bm, mat, col, smooth=True)
        sol = obj.modifiers.new("t", "SOLIDIFY")
        sol.thickness = 0.0015
        self.apply(obj)
        return obj

    def soft(self, name, mat, x0, x1, y0, y1, z0, z1, puff=0.25, col="Props", seed=0, sag=0.0):
        """A cushion or pillow: a subdivided box, rounded and slightly uneven."""
        obj = self.box(name, mat, x0, x1, y0, y1, z0, z1, bevel=min(x1 - x0, y1 - y0, z1 - z0) * puff,
                       col=col, segments=3)
        sub = obj.modifiers.new("s", "SUBSURF")
        sub.levels = 1
        sub.render_levels = 1
        if sag:
            tex = bpy.data.textures.new(f"{name}_noise", "CLOUDS")
            tex.noise_scale = 0.25
            disp = obj.modifiers.new("d", "DISPLACE")
            disp.texture = tex
            disp.strength = sag
            disp.texture_coords = "GLOBAL"
        self.apply(obj)
        return obj

    def curtain(self, name, mat, x0, x1, y, z0, z1, folds=7, depth=0.05, col="Props", gather=0.0):
        """A hanging curtain with soft folds; `gather` bunches it at x0."""
        bm = bmesh.new()
        nx, nz = folds * 8, 10
        grid = {}
        for i in range(nx + 1):
            for j in range(nz + 1):
                u = i / nx
                uu = u ** (1 + gather * 2)
                x = x0 + (x1 - x0) * uu
                fold = math.sin(u * math.pi * 2 * folds) * depth * (0.7 + 0.3 * (j / nz))
                grid[i, j] = bm.verts.new((x, y + fold, z0 + (z1 - z0) * j / nz))
        for i in range(nx):
            for j in range(nz):
                bm.faces.new((grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]))
        obj = self._obj(name, bm, mat, col, smooth=True)
        sol = obj.modifiers.new("t", "SOLIDIFY")
        sol.thickness = 0.006
        self.apply(obj)
        return obj

    def drape(self, name, mat, x0, x1, y0, y1, z, colliders, frames=40, res=48, col="Props",
              wrinkle=0.02, pinned=None, thickness=0.02, shape=None, stiffness=0.6,
              friction=5.0):
        """Cloth: a grid dropped onto `colliders` (objects) by Blender's cloth solver,
        frozen after `frames`. `pinned`: a function (x, y) -> bool for pinned vertices."""
        bm = bmesh.new()
        grid = {}
        for i in range(res + 1):
            for j in range(res + 1):
                x = x0 + (x1 - x0) * i / res
                y = y0 + (y1 - y0) * j / res
                dz = wrinkle * math.sin(x * 23.0 + y * 7.0) * math.cos(y * 17.0 - x * 5.0)
                if shape:
                    dz += shape(x, y)
                grid[i, j] = bm.verts.new((x, y, z + dz))
        for i in range(res):
            for j in range(res):
                bm.faces.new((grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]))
        obj = self._obj(name, bm, mat, col, smooth=True)
        if pinned:
            vg = obj.vertex_groups.new(name="pin")
            ids = [v.index for v in obj.data.vertices if pinned(v.co.x, v.co.y)]
            vg.add(ids, 1.0, "REPLACE")
        cloth = obj.modifiers.new("cloth", "CLOTH")
        s = cloth.settings
        s.quality = 6
        s.mass = 0.4
        s.tension_stiffness = 12
        s.compression_stiffness = 12
        s.bending_stiffness = stiffness
        s.air_damping = 2.0
        if pinned:
            s.vertex_group_mass = "pin"
        cloth.collision_settings.distance_min = 0.006
        cloth.collision_settings.use_self_collision = True
        cloth.collision_settings.self_distance_min = 0.006
        cloth.point_cache.frame_start = 1
        cloth.point_cache.frame_end = frames
        added = []
        for c in colliders:
            if not any(m.type == "COLLISION" for m in c.modifiers):
                c.modifiers.new("col", "COLLISION")
                c.collision.thickness_outer = 0.004
                c.collision.cloth_friction = friction
                added.append(c)
        scene = bpy.context.scene
        scene.frame_start, scene.frame_end = 1, frames
        for f in range(1, frames + 1):
            scene.frame_set(f)
        self._freeze(obj)
        for c in added:
            for m in [m for m in c.modifiers if m.type == "COLLISION"]:
                c.modifiers.remove(m)
        scene.frame_set(1)
        sol = obj.modifiers.new("t", "SOLIDIFY")
        sol.thickness = thickness
        sol.offset = 1.0
        dec = obj.modifiers.new("dec", "DECIMATE")
        dec.ratio = 0.55
        self.apply(obj)
        return obj
