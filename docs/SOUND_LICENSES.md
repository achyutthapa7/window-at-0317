# Sound licences

Every recorded sound in the product is **CC0 1.0** (public domain dedication). No attribution is required, but it is given here. Each licence was checked on its source page on 2026-12-26 (CP64, D92). Pixabay and Mixkit are not used: their licences restrict redistribution (audit Q5).

Sources are fetched by `python3 art/scripts/fetch_sounds.py` into `art/sounds/src/` (not committed). `make_sounds.py` (Blender's audio library) then builds the room beds into `public/assets/sounds/`: filtered, levelled, looped with a crossfaded seam, and encoded as AAC.

| Source (local name) | Author | Page | Licence | Used in |
| --- | --- | --- | --- | --- |
| Rain on Window Loop (`rain_window.wav`) | alxl | https://opengameart.org/content/rain-on-window-loop | CC0 (also offered as CC-BY 3.0/4.0, OGA-BY 3.0; used under CC0) | 811 |
| Ticking clock (`clock.wav`) | bart | https://opengameart.org/content/ticking-clock | CC0 | 404 |
| Static (`static.mp3`, ScatterNoise1) | xhunterko | https://opengameart.org/content/static | CC0 | 905 |
| wind whoosh loop (`wind.ogg`) | SketchMan3 | https://opengameart.org/content/wind-whoosh-loop | CC0 | 307, rooftop |
| High traffic road sounds (`traffic.ogg`) | IgnasD | https://opengameart.org/content/high-traffic-road-sounds | CC0 | 602, stairwell, rooftop, moment room (low-passed, far off) |
| 30 CC0 SFX loops: `ambient_01.ogg` (`room_hum.ogg`) | rubberduck | https://opengameart.org/content/30-cc0-sfx-loops | CC0 | 602, 404, 811, 203, 905, stairwell, moment room |
| Crickets Ambient Noise – loopable (`crickets.mp3`) | Wolfgang_ | https://opengameart.org/content/crickets-ambient-noise-loopable | CC0 | rooftop (faint) |

The one-shots (905's chimes and numbers) are still synthesised in the browser (`src/features/sound/sound.ts`), as is the fallback bed when a recording cannot load.
