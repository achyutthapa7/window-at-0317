"""CP64 (D92): the room beds, made from recorded CC0 sounds (fetch_sounds.py) with
Blender's audio library (aud): each bed layers a few sources, filtered and levelled,
cut to a loop of LOOP seconds whose end is crossfaded into its start, normalised to
TARGET dBFS, mono. The file holds the loop plus its first PAD seconds again, so a
player can loop any LOOP-long window starting before PAD: the encoder's priming
silence at the file's start is never inside the loop (sound.ts loops 0.5 s → 0.5 s +
LOOP). AAC (afconvert, macOS) at 48 kbit/s, hashed names, written to the sound manifest.

    blender -b -P art/scripts/make_sounds.py
"""

import hashlib
import json
import os
import subprocess
import sys

import aud
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ROOT = os.path.dirname(ROOT)
SRC = os.path.join(ROOT, "art", "sounds", "src")
TMP = os.path.join(ROOT, "art", "build", "sounds")
OUT = os.path.join(ROOT, "public", "assets", "sounds")
MANIFEST = os.path.join(ROOT, "src", "features", "sound", "sounds.manifest.json")
RATE = 32000
XFADE = 1.5
PAD = 1.0
TARGET = -24.0

# A layer: (source, gain dB, highpass Hz or 0, lowpass Hz or 0, offset s).
BEDS = {
    # The fan and the fridge next door; the street, far below, through closed glass.
    "602": (16, [("room_hum.ogg", 0, 0, 400, 0), ("traffic.ogg", -18, 0, 500, 4)]),
    # The loud wall clock over a quiet room.
    "404": (16, [("clock.wav", 0, 0, 0, 0), ("room_hum.ogg", -16, 0, 300, 0)]),
    # Rain on the window, the room quiet behind it.
    "811": (21.8, [("rain_window.wav", 0, 0, 0, 0), ("room_hum.ogg", -18, 0, 300, 0)]),
    # The safelight's transformer: the hum, low.
    "203": (16, [("room_hum.ogg", 0, 0, 220, 0)]),
    # Static on the set, even off.
    "905": (24, [("static.mp3", 0, 300, 4000, 2), ("room_hum.ogg", -14, 0, 300, 0)]),
    # A draught in an empty flat.
    "307": (18, [("wind.ogg", 0, 0, 700, 0)]),
    # The street through the door at the bottom of the stairs.
    "stairwell": (30, [("traffic.ogg", 0, 0, 700, 10), ("room_hum.ogg", -16, 0, 300, 0)]),
    # Wind across the roof, the city below.
    "rooftop": (30, [("wind.ogg", 0, 0, 0, 0), ("traffic.ogg", -6, 0, 1200, 20), ("crickets.mp3", -16, 0, 0, 0)]),
    # The room behind today's window: quiet, the street far off.
    "moment": (16, [("room_hum.ogg", 0, 0, 350, 0), ("traffic.ogg", -20, 0, 500, 30)]),
}


def layer(src, gain, hp, lp, offset, need):
    """A source decoded (aud: resampled, mono, filtered), repeated if shorter than the
    bed, from `offset`, `need` seconds long, at `gain` dB (numpy)."""
    s = aud.Sound(os.path.join(SRC, src)).resample(RATE, True).rechannel(1)
    if hp:
        s = s.highpass(hp)
    if lp:
        s = s.lowpass(lp)
    x = s.data()[:, 0].astype(np.float64)
    n0, n = int(offset * RATE), int(need * RATE)
    x = np.tile(x, (n0 + n) // len(x) + 1)[n0:n0 + n]
    return x * 10 ** (gain / 20)


def bed(length, layers):
    need = length + XFADE
    mix = sum(layer(*spec, need) for spec in layers)
    L, X = int(length * RATE), int(XFADE * RATE)
    # The loop: [X, L) after its last X samples (mix[L:L+X], fading out) crossfaded over
    # its first X (mix[0:X], fading in), so its end runs on into its start.
    ramp = np.linspace(0.0, 1.0, X)
    loop = np.concatenate([mix[:X] * np.sqrt(ramp) + mix[L:L + X] * np.sqrt(1 - ramp), mix[X:L]])
    rms = float(np.sqrt(np.mean(loop**2)) + 1e-9)
    scale = 10 ** (TARGET / 20) / rms
    peak = float(np.max(np.abs(loop))) * scale
    if peak > 0.85:  # headroom for the encoder (AAC overshoots a little)
        scale *= 0.85 / peak
    cycle = np.concatenate([loop, loop[: int(PAD * RATE)]]) * scale
    return aud.Sound.buffer(cycle.reshape(-1, 1).astype(np.float32), RATE)


def main():
    os.makedirs(TMP, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    for name, (length, layers) in BEDS.items():
        wav = os.path.join(TMP, f"{name}.wav")
        m4a = os.path.join(TMP, f"{name}.m4a")
        bed(length, layers).write(wav, RATE, aud.CHANNELS_MONO, aud.FORMAT_S16, aud.CONTAINER_WAV, aud.CODEC_PCM)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "48000", wav, m4a], check=True)
        data = open(m4a, "rb").read()
        file = f"bed-{name}.{hashlib.sha256(data).hexdigest()[:10]}.m4a"
        for old in os.listdir(OUT):
            if old.startswith(f"bed-{name}."):
                os.remove(os.path.join(OUT, old))
        with open(os.path.join(OUT, file), "wb") as f:
            f.write(data)
        manifest[name] = {"url": f"sounds/{file}", "loop": length}
        print(f"make_sounds: {name} {length}s {len(data) // 1024} KB")
    with open(MANIFEST, "w") as f:
        f.write(json.dumps(manifest, indent=2) + "\n")


try:
    main()
except Exception as e:  # Blender keeps running after a script error otherwise
    print("make_sounds failed:", e)
    sys.exit(1)
