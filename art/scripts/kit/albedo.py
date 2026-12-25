"""The real rooms' baked colour atlas (CP51, brief §15 E). Every baked object's
procedural material (kit/materials.py) is baked into one albedo image on the lightmap
UV, and each material is then rewritten as an ordinary glTF material: that image as
its base colour on TEXCOORD_1, its roughness as a factor, not metallic (the bake
carries the look; three.js lights a room with the lightmap alone). The runtime
multiplies it by the lightmap, as it always has."""

import os

import bpy
import numpy as np

from .lightmap import UV2


def bake_albedo(objs, size, out_png):
    img = bpy.data.images.new("ALBEDO", size, size, alpha=False)
    added = []
    for o in bpy.data.objects:
        o.select_set(False)
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers[UV2]
        o.select_set(True)
        for slot in o.material_slots:
            nt = slot.material.node_tree
            node = nt.nodes.new("ShaderNodeTexImage")
            node.image = img
            nt.nodes.active = node
            added.append((nt, node))
    bpy.context.view_layer.objects.active = objs[0]
    scene = bpy.context.scene
    samples = scene.cycles.samples
    scene.cycles.samples = 16  # colour only: anti-aliasing, no light transport
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=8, margin_type="EXTEND", use_clear=True)
    scene.cycles.samples = samples
    for nt, node in added:
        nt.nodes.remove(node)
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers["UVMap"] if "UVMap" in o.data.uv_layers else o.data.uv_layers[0]
    img.filepath_raw = out_png
    img.file_format = "PNG"
    img.save()
    return img


def rewrite_materials(objs, img):
    """Replaces each baked material's nodes: albedo (UV2) -> Principled, roughness."""
    done = set()
    for o in objs:
        for slot in o.material_slots:
            mat = slot.material
            if mat is None or mat.name in done:
                continue
            done.add(mat.name)
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            rough = bsdf.inputs["Roughness"].default_value if bsdf else 0.7
            nt = mat.node_tree
            nt.nodes.clear()
            out = nt.nodes.new("ShaderNodeOutputMaterial")
            p = nt.nodes.new("ShaderNodeBsdfPrincipled")
            p.inputs["Roughness"].default_value = rough
            p.inputs["Metallic"].default_value = 0.0
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = img
            uv = nt.nodes.new("ShaderNodeUVMap")
            uv.uv_map = UV2
            nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
            nt.links.new(tex.outputs["Color"], p.inputs["Base Color"])
            nt.links.new(p.outputs["BSDF"], out.inputs["Surface"])
    # No vertex colours on baked meshes: the atlas already holds tint and grime.
    for o in objs:
        for a in list(o.data.color_attributes):
            o.data.color_attributes.remove(a)


def stats(path):
    px = np.asarray(bpy.data.images.load(path).pixels[:]).reshape(-1, 4)
    print(f"albedo: {os.path.basename(path)} mean {px[:, :3].mean():.3f}")
