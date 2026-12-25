"""Denoise baked room lightmaps in place (CP56): `python3 art/scripts/denoise_lightmaps.py
<room>...` filters art/build/lightmaps-room-<room>/room-<room>.png (sRGB-encoded, see
kit/bake.encode) with kit/denoise.py. New bakes are filtered in build_room.py, so this
is only for lightmaps baked before the filter existed. Run optimize.mjs afterwards."""

import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from kit.denoise import denoise, linear_to_srgb, srgb_to_linear  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
for room in sys.argv[1:]:
    path = os.path.join(ROOT, "art", "build", f"lightmaps-room-{room}", f"room-{room}.png")
    v = np.asarray(Image.open(path).convert("RGB")).astype(np.float32) / 255.0
    out = linear_to_srgb(denoise(srgb_to_linear(v)))
    Image.fromarray(np.clip(out * 255.0 + 0.5, 0, 255).astype(np.uint8)).save(path)
    print(f"denoised {path}")
