"""An edge-aware filter for baked lightmaps (CP56). Cycles' bake has no denoiser, so a
1024² room lightmap at 128 samples keeps speckle in the dim, indirectly lit walls,
which reads as coloured grain in the browser. This is a small joint bilateral filter in
log luminance: it smooths grain inside a chart and keeps the edges of light pools,
shadows and charts (empty texels are black, far from any lit value, so they get no
weight). A 3×3 median goes first, for isolated fireflies. Pure numpy, so it also runs outside Blender (art/scripts/denoise_lightmaps.py)."""

import numpy as np

LUM = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)


def median3(rgb):
    """A 3×3 median per channel: removes the isolated bright or dark texels (sparse
    fireflies) that a bilateral filter would keep as detail."""
    h, w, _ = rgb.shape
    P = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), mode="edge")
    stack = [P[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] for dy in (-1, 0, 1) for dx in (-1, 0, 1)]
    return np.median(np.stack(stack), axis=0)


def denoise(rgb, radius=3, spatial=1.8, tonal=0.45, passes=2):
    """`rgb`: (h, w, 3) linear float array; returns a filtered copy."""
    out = median3(rgb.astype(np.float32))
    h, w, _ = out.shape
    for _ in range(passes):
        log = np.log(out @ LUM + 1e-3)
        pad = radius
        P = np.pad(out, ((pad, pad), (pad, pad), (0, 0)), mode="edge")
        L = np.pad(log, pad, mode="edge")
        acc = np.zeros_like(out)
        wsum = np.zeros((h, w), dtype=np.float32)
        for dy in range(-radius, radius + 1):
            for dx in range(-radius, radius + 1):
                ws = np.exp(-(dx * dx + dy * dy) / (2 * spatial * spatial))
                Ln = L[pad + dy:pad + dy + h, pad + dx:pad + dx + w]
                wt = ws * np.exp(-((Ln - log) ** 2) / (2 * tonal * tonal))
                acc += P[pad + dy:pad + dy + h, pad + dx:pad + dx + w] * wt[..., None]
                wsum += wt
        out = acc / wsum[..., None]
    return out


def srgb_to_linear(v):
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(v):
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(np.clip(v, 0, None), 1 / 2.4) - 0.055)
