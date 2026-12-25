"""CP64 (D92): fetches the recorded CC0 sounds the room beds are made from, from
OpenGameArt (each licence checked on its page, listed in docs/SOUND_LICENSES.md), into
art/sounds/src/ (not committed: the built beds are). Then run make_sounds.py in Blender.

    python3 art/scripts/fetch_sounds.py
"""

import io
import os
import urllib.request
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "art", "sounds", "src")
BASE = "https://opengameart.org/sites/default/files/"
UA = {"User-Agent": "art-fetch/1.0"}

# local name: (file on OpenGameArt, member of a zip or None)
SOURCES = {
    "rain_window.wav": ("rain_on_window_loop.wav", None),
    "clock.wav": ("ticking_clock.wav", None),
    "static.mp3": ("ScatterNoise1.mp3", None),
    "wind.ogg": ("wind%20woosh%20loop.ogg", None),
    "traffic.ogg": ("gatve%20Varniu_2.ogg", None),
    "crickets.mp3": ("crickets_1.mp3", None),
    "room_hum.ogg": ("sfx_loops.zip", "ambient_01.ogg"),
}


def main():
    os.makedirs(OUT, exist_ok=True)
    zips = {}
    for name, (remote, member) in SOURCES.items():
        dst = os.path.join(OUT, name)
        if os.path.exists(dst):
            continue
        if remote not in zips:
            req = urllib.request.Request(BASE + remote, headers=UA)
            zips[remote] = urllib.request.urlopen(req, timeout=60).read()
        data = zips[remote]
        if member:
            data = zipfile.ZipFile(io.BytesIO(data)).read(member)
        with open(dst, "wb") as f:
            f.write(data)
        print(f"fetch_sounds: {name} {len(data) // 1024} KB")


if __name__ == "__main__":
    main()
