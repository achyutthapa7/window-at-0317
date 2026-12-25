"""Shared Cycles bake helpers (building CP05, hero room CP08)."""

import os
import time

import bpy
import numpy as np

from .lightmap import UV2


def gpu_cycles(samples, seed=317):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "METAL"  # GPU only: CPU+GPU mixing was slower
        scene.cycles.device = "GPU"
    except TypeError:
        scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 6
    scene.cycles.seed = seed  # deterministic noise pattern


def flatten_normals():
    """Normal-map detail must not be baked: three.js does not apply normal maps to
    lightmap irradiance, so baked detail would only add blur and aliasing. Returns a
    function that restores them (CP59: imported models export their normal maps)."""
    saved = []
    for mat in bpy.data.materials:
        if mat.use_nodes:
            for node in mat.node_tree.nodes:
                if node.type == "NORMAL_MAP":
                    saved.append((node, node.inputs["Strength"].default_value))
                    node.inputs["Strength"].default_value = 0.0

    def restore():
        for node, strength in saved:
            node.inputs["Strength"].default_value = strength

    return restore


def bake_group(name, spec, size, samples):
    img = bpy.data.images.new(f"LM_{name}", size, size, float_buffer=True, alpha=False)
    objs = [bpy.data.objects[n] for n in spec["objects"] if n in bpy.data.objects]
    for o in bpy.data.objects:
        o.select_set(False)
    nodes_added = []
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers[UV2]
        o.select_set(True)
        for slot in o.material_slots:
            nt = slot.material.node_tree
            node = nt.nodes.new("ShaderNodeTexImage")
            node.image = img
            nt.nodes.active = node
            nodes_added.append((nt, node))
    bpy.context.view_layer.objects.active = objs[0]
    t0 = time.time()
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=6, margin_type="EXTEND", use_clear=True)
    for nt, node in nodes_added:
        nt.nodes.remove(node)
    print(f"bake: {name} {size}px {samples} spp in {time.time() - t0:.0f}s")
    return img, size


def encode(name, img, size, out_dir, smooth=False):
    """Normalise by the 99.7th-percentile luminance, sRGB-encode, save 8-bit PNG.
    `smooth`: filter the bake's grain first (kit/denoise.py; the real rooms, CP56)."""
    px = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    rgb = px.reshape(-1, 4)[:, :3]
    if smooth:
        from kit.denoise import denoise

        rgb = denoise(rgb.reshape(size, size, 3)).reshape(-1, 3)
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    scale = float(np.percentile(lum[lum > 1e-6], 99.7)) if np.any(lum > 1e-6) else 1.0
    v = np.clip(rgb / scale, 0, 1)
    v = np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(v, 1 / 2.4) - 0.055)
    out = bpy.data.images.new(f"LM_{name}_8bit", size, size, alpha=False)
    out.colorspace_settings.name = "Non-Color"  # values are already sRGB-encoded
    packed = np.ones((size * size, 4), dtype=np.float32)
    packed[:, :3] = v
    out.pixels.foreach_set(packed.ravel())
    out.filepath_raw = os.path.join(out_dir, f"{name}.png")
    out.file_format = "PNG"
    out.save()
    return scale


