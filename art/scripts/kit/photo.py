"""CC0 photo textures for the real rooms (CP51, D83): Poly Haven and ambientCG images,
box-projected in object space and tinted toward a target colour. Split from
materials.py, which re-exports `image`."""

import os

import bpy

from kit import materials as M


def _mean(img):
    import numpy as np

    px = np.empty(len(img.pixels), dtype=np.float32)
    img.pixels.foreach_get(px)
    return px.reshape(-1, 4)[::7, :3].mean(axis=0)


def image(tid, tile=1.0, tint=None, roughness=0.6, kind="Image", strength=1.0):
    """A CC0 photo texture (art/textures/cc0/<tid>.jpg), box-projected in object space
    at `tile` metres per repeat. With `tint` (sRGB hex), the photo's own average colour
    becomes `tint` and only its detail is kept; `strength` < 1 flattens that detail (a
    painted wall keeps a little of the plaster's mottle). Without `tint`, the photo's
    colours are kept (wood, a rug)."""
    mat, nt, bsdf = M._new(kind, roughness)
    # "src:<Asset>": an ambientCG set already in art/textures/src (Bricks051, Concrete034).
    if tid.startswith("src:"):
        asset = tid[4:]
        path = os.path.join(M.CC0, "..", "src", asset, f"{asset}_1K-JPG_Color.jpg")
    else:
        path = os.path.join(M.CC0, f"{tid}.jpg")
    img = bpy.data.images.get(os.path.basename(path)) or bpy.data.images.load(path)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.projection = "BOX"
    tex.projection_blend = 0.25
    nt.links.new(M._coord(nt, 1.0 / tile), tex.inputs["Vector"])
    col = tex.outputs["Color"]
    if tint is not None:
        mean = _mean(img)
        if strength < 1.0:
            avg = nt.nodes.new("ShaderNodeRGB")
            avg.outputs[0].default_value = (*mean, 1.0)
            col = M._mix(nt, avg.outputs[0], col, strength)
        target = M._lin(tint)
        k = nt.nodes.new("ShaderNodeRGB")
        k.outputs[0].default_value = tuple(min(8.0, target[i] / max(mean[i], 1e-3)) for i in range(3)) + (1.0,)
        col = M._mix(nt, col, k.outputs[0], 1.0, "MULTIPLY")
    nt.links.new(col, bsdf.inputs["Base Color"])
    return mat
