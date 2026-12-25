"""Downloads the CC0 textures the real rooms use (CP51) from Poly Haven into
art/textures/cc0/<id>.jpg (1K or 2K diffuse only: the room bake keeps colour and
throws the rest away). Every id here is listed in art/textures/LICENSES.md.

    python3 art/scripts/fetch_cc0.py
"""
import json
import os
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "textures", "cc0")
# id: resolution. Floors and walls at 2K (seen large), the rest at 1K.
TEXTURES = {
    "wooden_floor_02": "2k", "grey_plaster_02": "2k", "rough_linen": "1k", "cotton_jersey": "1k",
    "dirty_carpet": "1k", "oak_veneer_01": "1k", "natural_walnut_veneer": "1k", "brown_leather": "1k",
    "wool_boucle": "1k",
}


UA = {"User-Agent": "w0317-art-fetch/1.0"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA))


def main():
    os.makedirs(OUT, exist_ok=True)
    for tid, res in TEXTURES.items():
        dst = os.path.join(OUT, f"{tid}.jpg")
        if os.path.exists(dst):
            continue
        with get(f"https://api.polyhaven.com/files/{tid}") as r:
            files = json.load(r)
        diff = files.get("Diffuse") or files.get("diffuse")
        with get(diff[res]["jpg"]["url"]) as r, open(dst, "wb") as f:
            f.write(r.read())
        print(f"fetch_cc0: {tid} {res} -> {os.path.relpath(dst, ROOT)}")


main()
