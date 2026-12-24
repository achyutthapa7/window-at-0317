# Prototype Review — CP12 → Gate G1

Status: **pending owner review.** The owner asked for work to continue overnight, so Stage 2 continues while G1 stays open. Any polish the owner requests becomes its own checkpoint.

Screenshots: `art/review/cp12/` (home-desktop, home-mobile, window-open), plus `art/review/cp07`–`cp11` for earlier stages and the cross-fade frames.

## Guide §15 checklist

| # | Check | Result |
|---|---|---|
| 1 | Reads as a real building at night | **Mostly.** The brick, reveals, sills and lit interiors read well. The foreground street is a near-black band, and the neighbour reads as a flat black slab. |
| 2 | Current window found within 3 s | The warm spill below the sill marks it on desktop and mobile. **Not tested with real people:** the hallway test needs at least 2 viewers. |
| 3 | Facade detail around lit windows | Yes: bloom is off on the low tier and subtle on high, and the facade is not crushed to black. |
| 4 | Glass shows depth | Yes: interior mapping on the archive windows and a real room behind the hero window. |
| 5 | No neon, flares, particles or diorama look | Yes. |
| 6 | Frame rate on named devices | **Not verified.** Measured only on this Mac (table below). Real-device FPS is open (Q15). |
| 7 | Motion restful; reduced-motion and static paths | Yes: a 4 s opening; reduced motion uses a 250 ms fade; the no-WebGL and context-loss paths are covered by e2e tests. |
| 8 | No text over busy geometry | Yes: scrims on `/` and the quiet pages (CP11). |

## Performance and payload (local Mac, Playwright Chromium with GPU)

| Tier | DPR | Frame time | Draw calls | Payload |
|---|---|---|---|---|
| high | 1.5 | 13.86 ms | 61 | 4.2 MB |
| medium | 1.5 | 10.68 ms | — | — |
| low | 1.25 | 5.91 ms | 49 | 2.26 MB (low GLB 708 KB) |

LCP on `/` is 320 ms on desktop and 1.3 s on a Pixel 5 profile on slow 4G (see CP11). Lighthouse was not run.

## Deviations from `02_DESIGN_DIRECTION`

- **D57:** the DPR is capped at 1.5 (1.25 on the low tier) to fit the budget.
- **D61:** the poster images are pre-rendered from the live scene rather than painted.
- **Reflections:** the planned screen-space or cube reflections on the glass were dropped. The glass uses baked tint and a fresnel term.
- **Dressing:** only one hero room is dressed for the MVP (approved in CP02).

## Polish pass 1 (2026-12-24, after the review)

- **Neighbour:** its own texture with a dim brick fill, darker panes and 16% lit windows (`build_city.py`). It now reads as a building, not a black slab.
- **Foreground street:** a camera-side pavement and kerb, plus two lamps whose pools are baked (`kit/night.py`). The establishing shot now has foreground depth. The strip nearest the camera stays dark, which is plausible beyond the lamps' reach.
- The posters were re-rendered to match. Before/after: `art/review/cp12/establishing-polish.png`, `home-polish.png`.

## Polish pass 2: window close-up

- The facade **spill card** (a street-distance cue in front of the wall) fades out in the `open` state. It had been veiling the room and over-lighting the wall at the window shot.
- The hero point light moved 0.6 m deeper into the room.
- Result (`window-open-before.png` → `window-open-after.png`): the haze is gone, the wardrobe reads, and the surrounding brick is darker.
- The reveals' warm glow is **baked** in the facade lightmap, not from the live light: lowering the light from 0.35 to 0.2 cd changed them by only about 5/255. It is left as a Blender item.

## Polish pass 3: hero room

- The bookcase was one **solid box with the books inside it**. It is now an open case (back, sides, top, shelves), and the books read through the window.
- Walls and floor are darker. A dim second bake light (9 W, 2500 K) by the bookcase gives the room depth instead of flat frontal light.
- Result: `window-open-pass3.png`.
- **Pipeline fix:** Blender exits 0 when its Python fails, so a broken script silently re-packed stale output. All 6 Blender calls now pass `--python-exit-code 1`.

## Remaining Blender and art work (proposed polish checkpoint, on request)

1. ~~Foreground street~~ and 2. ~~Neighbour~~: done in polish pass 1.
3. Window close-up: the haze is fixed (pass 2). Room dressing improved in pass 3. Left: bake the hero slot's reveals without the lit-room glow, and give the frame a lightmap or AO (it is an unlit uPVC material, so it looks flat).
4. A screen recording of the opening, for the review.

## What is needed from the owner

- G1 sign-off, or a request for the polish checkpoint above.
- One Android phone and one iPhone, for FPS (Q15).
- Two people for the 3-second hallway test.
