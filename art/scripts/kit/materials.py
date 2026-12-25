"""Procedural PBR materials for the real rooms (CP51, brief §15 B). Each preset is a
Blender node material (Principled BSDF) with procedural colour and roughness, built
in object space so it does not depend on UVs. The room build bakes the colour of
every material into one albedo atlas on the lightmap UV (build_room.py), so the GLB
carries ordinary glTF textures; roughness stays a per-material factor.

Presets take a base colour (sRGB hex) where it makes sense. Names are MAT_<Preset>_<n>
so two rooms never share a material by accident."""

import bpy

_count = {}


def _lin(hex_rgb):
    def ch(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (ch((hex_rgb >> 16) & 255), ch((hex_rgb >> 8) & 255), ch(hex_rgb & 255), 1.0)


def _new(kind, roughness=0.6):
    n = _count.get(kind, 0) + 1
    _count[kind] = n
    mat = bpy.data.materials.new(f"MAT_{kind}_{n}")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = roughness
    mat["roughness"] = roughness  # the export keeps it as the material's factor
    return mat, nt, bsdf


def _coord(nt, scale=1.0):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    return mp.outputs["Vector"]


def _ramp(nt, fac, stops):
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], _lin(stops[0][1])
    els[1].position, els[1].color = stops[-1][0], _lin(stops[-1][1])
    for pos, col in stops[1:-1]:
        e = els.new(pos)
        e.color = _lin(col)
    nt.links.new(fac, ramp.inputs["Fac"])
    return ramp.outputs["Color"]


def _noise(nt, vec, scale, detail=4.0, rough=0.5, distortion=0.0):
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = rough
    n.inputs["Distortion"].default_value = distortion
    nt.links.new(vec, n.inputs["Vector"])
    return n.outputs["Fac"]


def _mix(nt, a, b, fac, blend="MIX"):
    m = nt.nodes.new("ShaderNodeMix")
    m.data_type = "RGBA"
    m.blend_type = blend
    if isinstance(fac, float):
        m.inputs["Factor"].default_value = fac
    else:
        nt.links.new(fac, m.inputs["Factor"])
    nt.links.new(a, m.inputs[6])
    nt.links.new(b, m.inputs[7])
    return m.outputs[2]


def wood(light=0x8A6446, dark=0x5A3C28, grain=14.0, roughness=0.55, axis="X"):
    """Long grain along `axis` (object space): wave rings stretched by noise."""
    mat, nt, bsdf = _new("Wood", roughness)
    vec = _coord(nt)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(vec, sep.inputs["Vector"])
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    # Squash the grain along its length: rings run along the axis.
    a, b, c = {"X": ("Y", "Z", "X"), "Y": ("X", "Z", "Y"), "Z": ("X", "Y", "Z")}[axis]
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.08
    nt.links.new(sep.outputs[c], mul.inputs[0])
    nt.links.new(sep.outputs[a], comb.inputs["X"])
    nt.links.new(sep.outputs[b], comb.inputs["Y"])
    nt.links.new(mul.outputs[0], comb.inputs["Z"])
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "RINGS"
    wave.inputs["Scale"].default_value = grain
    wave.inputs["Distortion"].default_value = 6.0
    wave.inputs["Detail"].default_value = 3.0
    nt.links.new(comb.outputs["Vector"], wave.inputs["Vector"])
    col = _ramp(nt, wave.outputs["Fac"], [(0.0, dark), (0.55, light), (1.0, dark)])
    fine = _noise(nt, vec, 60.0, 6.0, 0.6)
    col = _mix(nt, col, _ramp(nt, fine, [(0.0, dark), (1.0, light)]), 0.18, "MULTIPLY")
    nt.links.new(col, bsdf.inputs["Base Color"])
    return mat


def boards(light=0x7A5A3E, dark=0x4E3624, width=0.14, length=1.2, roughness=0.5):
    """Floorboards: a brick texture as staggered planks, each tinted, with grain."""
    mat, nt, bsdf = _new("Boards", roughness)
    vec = _coord(nt)
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.37
    brick.inputs["Scale"].default_value = 1.0
    brick.inputs["Brick Width"].default_value = length
    brick.inputs["Row Height"].default_value = width
    brick.inputs["Mortar Size"].default_value = 0.003
    brick.inputs["Mortar Smooth"].default_value = 0.3
    brick.inputs["Color1"].default_value = _lin(light)
    brick.inputs["Color2"].default_value = _lin(dark)
    brick.inputs["Mortar"].default_value = _lin(0x2A1C12)
    nt.links.new(vec, brick.inputs["Vector"])
    grain = _noise(nt, vec, 18.0, 8.0, 0.6, 2.0)
    g = _ramp(nt, grain, [(0.2, 0x6A5038), (0.8, 0xB89878)])
    col = _mix(nt, brick.outputs["Color"], g, 0.35, "MULTIPLY")
    col = _mix(nt, col, brick.outputs["Color"], 0.4, "MIX")
    nt.links.new(col, bsdf.inputs["Base Color"])
    return mat


def plaster(color=0x9AA2A8, variation=0.06, roughness=0.9):
    """Painted plaster: a soft, low-frequency mottle around one colour."""
    mat, nt, bsdf = _new("Plaster", roughness)
    vec = _coord(nt)
    n = _noise(nt, vec, 3.0, 6.0, 0.55)
    lo = color
    hi = color
    r, g, b = (color >> 16) & 255, (color >> 8) & 255, color & 255
    k = int(255 * variation)
    lo = (max(0, r - k) << 16) | (max(0, g - k) << 8) | max(0, b - k)
    hi = (min(255, r + k // 2) << 16) | (min(255, g + k // 2) << 8) | min(255, b + k // 2)
    nt.links.new(_ramp(nt, n, [(0.3, lo), (0.7, hi)]), bsdf.inputs["Base Color"])
    return mat


def fabric(color=0x5A6678, weave=180.0, roughness=0.95, mottle=0.08):
    """Woven cloth: a fine two-way weave and a soft mottle."""
    mat, nt, bsdf = _new("Fabric", roughness)
    vec = _coord(nt)
    w1 = nt.nodes.new("ShaderNodeTexWave")
    w1.inputs["Scale"].default_value = weave
    w1.bands_direction = "X"
    nt.links.new(vec, w1.inputs["Vector"])
    w2 = nt.nodes.new("ShaderNodeTexWave")
    w2.inputs["Scale"].default_value = weave
    w2.bands_direction = "Y"
    nt.links.new(vec, w2.inputs["Vector"])
    m = nt.nodes.new("ShaderNodeMath")
    m.operation = "MULTIPLY"
    nt.links.new(w1.outputs["Fac"], m.inputs[0])
    nt.links.new(w2.outputs["Fac"], m.inputs[1])
    r, g, b = (color >> 16) & 255, (color >> 8) & 255, color & 255
    k = int(255 * mottle)
    lo = (max(0, r - k) << 16) | (max(0, g - k) << 8) | max(0, b - k)
    base = _ramp(nt, _noise(nt, vec, 5.0, 4.0, 0.5), [(0.2, lo), (0.8, color)])
    weave_c = _ramp(nt, m.outputs[0], [(0.0, 0x9A9A9A), (1.0, 0xFFFFFF)])
    nt.links.new(_mix(nt, base, weave_c, 0.35, "MULTIPLY"), bsdf.inputs["Base Color"])
    return mat


def flat(color, roughness=0.6, kind="Flat"):
    """One colour (plastics, painted metal, ceramic, rubber)."""
    mat, nt, bsdf = _new(kind, roughness)
    bsdf.inputs["Base Color"].default_value = _lin(color)
    return mat


def metal(color=0xB08D57, roughness=0.35, kind="Metal"):
    """Brass, steel, chrome. Not metallic in the bake: a metal has no diffuse colour,
    so its baked albedo would be black (three.js lights a room by its lightmap alone);
    a low roughness and its colour carry the look."""
    mat, nt, bsdf = _new(kind, roughness)
    bsdf.inputs["Base Color"].default_value = _lin(color)
    return mat


def paper(color=0xE6E0D2, roughness=0.85, lines=False):
    """Paper, slightly uneven; `lines` draws faint ruled lines (notes, a diary)."""
    mat, nt, bsdf = _new("Paper", roughness)
    vec = _coord(nt)
    col = _ramp(nt, _noise(nt, vec, 25.0, 3.0, 0.5), [(0.3, color - 0x0A0A0A), (0.7, color)])
    if lines:
        w = nt.nodes.new("ShaderNodeTexWave")
        w.wave_profile = "SAW"
        w.bands_direction = "Z"
        w.inputs["Scale"].default_value = 120.0
        nt.links.new(vec, w.inputs["Vector"])
        line = _ramp(nt, w.outputs["Fac"], [(0.0, 0xFFFFFF), (0.9, 0xFFFFFF), (0.97, 0x8CA0C0)])
        col = _mix(nt, col, line, 1.0, "MULTIPLY")
    nt.links.new(col, bsdf.inputs["Base Color"])
    return mat


def emissive(color, strength, kind="Glow"):
    """A screen, a clock face, a lamp shade lit from inside: glTF emissive."""
    mat, nt, bsdf = _new(kind, 0.5)
    bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    bsdf.inputs["Emission Color"].default_value = _lin(color)
    bsdf.inputs["Emission Strength"].default_value = strength
    mat["emissive"] = True
    return mat


CC0 = None  # set by build_room.py: the folder of the fetched CC0 textures


def is_emissive(mat):
    return bool(mat.get("emissive"))


def image(*args, **kw):
    """A CC0 photo texture; see kit/photo.py (kept there so this file stays short)."""
    from kit import photo

    return photo.image(*args, **kw)
