# Real rooms: audit and implementation plan (CP49, 2026-12-25)

The owner's brief is `docs/08_REAL_ROOMS_BRIEF.md`. This document is its Checkpoint 1: what exists, why the rooms read as miniatures, and the plan for Checkpoints 2–7 (here **CP50–CP55**). Nothing in it changes a product invariant in `CLAUDE.md`.

**The owner's lead line governs every choice below:** the rooms must feel like real places, and exploring them must **not** feel like a conventional video game. So: no walking, WASD, crosshair, HUD, quest markers, objective lists, counters or "you found 3/12"; you stand in a room, look around, step to another spot, and notice things.

---

## 1. Audit: what exists today

The approved exploration direction (07, CP37–CP48) already built most of the *systems* the brief asks for. What it did not build is rooms that look real.

| Brief asks for | Today | Verdict |
|---|---|---|
| A building to start from, rooms behind windows | Exterior with bounded orbit (CP38); six apartments, the stairwell and the roof, each placed at its own window locator (`content/world/stage.ts`) | **Keep** |
| Clicking a window enters its room | Only today's window is pickable (`WindowPicking`, the reader). Rooms are entered from DOM links on `/` ("Inside the building") and room-to-room links | **Build** (CP50) |
| Room selection highlights its window | The archive list highlights its window (CP20, `highlight` store); the room directory does not | **Extend** (CP50) |
| A cinematic approach, the window illuminates, the camera enters | A Catmull-Rom flight to the window, then a fade to black and the room appears (`timelines/visit.ts`) | **Rework** (CP50): fly *through* the opening |
| Real, furnished rooms | Every object is an axis-aligned box or a plain cylinder with one flat colour (`kit/room*.py`, `kit.box()`); 3.5k–10k triangles per room against a 120k budget | **Rebuild** (CP51–CP53) — the core problem, §2 |
| Look around, move between viewpoints | 3–4 authored standpoints per room, look-around ±70°/±35°, drag/keys/touch (CP39, CP47) | **Keep, extend** (more corners, zoom) |
| Zoom into and inspect objects | `inspect` is only a kind of text; the camera never moves to an object | **Build** (CP51) |
| Look / inspect / read / toggle / open / listen / discover | `look`, `inspect`, `read`, `toggle`, `link`; drawers open through node states (`open`); no `open` or `listen` kind | **Extend** (CP51, CP54) |
| Multi-state and conditional objects | Conditions (`found`, `allFound`, date, parity, `all`) and effects (`reveal`, `setState`, `unlock`) in a pure engine with 100 % coverage (`src/world`) | **Keep, extend** (`visited`, locked states) |
| Stories per room, connections, 307 | Written and connected (602 the nurse, 404 Emeka and Grace, 811 the postman, 203 the photographer, 905 the listener, 307 Grace's room; the 905 → 404 → stairwell → 307 chain; daily echoes) | **Keep, deepen** (CP52–CP54) |
| A persistent journal | The notebook dialog, device-only progress, no counts (CP40) | **Keep, extend** (rooms visited) |
| Sound per room | None (off by default; no audio files) | **Build** (CP54): synthesised in the browser, §5 |
| Mobile, keyboard, no-WebGL, reduced motion | All covered by DOM twins and e2e (CP31, CP47, CP48) | **Keep** — every new thing gets its twin |
| On-demand loading, budgets | One room in memory, KTX2 + Meshopt, budgets measured (CP48: rooms ≤ 0.25 MB of 1.5 MB, ≤ 10k of 120k triangles) | **Keep** — plenty of room to spend |

## 2. Why the rooms read as miniatures

Looking at the CP41–CP47 captures (`art/review/cp4*/`), seven causes, roughly in order of weight:

1. **Everything is a box.** Beds, chairs, lamps, cups and books are rectangular blocks with sharp edges and no thickness detail. Real objects have bevels, curves, sag and wear; the eye reads perfect boxes as a scale model.
2. **No surface detail.** Each object has one flat colour multiplied by the lightmap: no wood grain, fabric weave, paper, plaster or floorboards. Without texture there is no sense of size: a flat red rectangle could be 10 cm or 10 m.
3. **Too few things, and none small.** A real room is full of small objects at human scale (switches, sockets, door frames, cables, a glass of water, slippers, a coat on a chair). Our rooms have 10–20 objects and almost nothing under 20 cm.
4. **The view out of the window is a model city.** Inside a room, the exterior building hides and the distant city layers (`City.tsx`, silhouette blocks with dotted windows) are all that is left behind the glass — literally a miniature city in the frame (602, 404).
5. **Lighting is thin and cold.** One or two bake lights per room, a dark blue world, no practical lamp pools with soft falloff; most of each frame is near-black.
6. **Wide lenses close to walls.** 62° vertical (up to 84° in portrait) from standpoints near the walls turns furniture into a small stage set.
7. **Text covers the scene.** The room text, the standpoint chips and the "Things here" list cover 30–40 % of a desktop frame, so the room is a backdrop to a web page.

## 3. Architecture for real rooms

### 3.1 Art pipeline (Blender, still scripted; `art/scripts/kit/`)

- **A furniture kit** (`kit/furniture.py`, `kit/props.py`): bevelled boxes, turned profiles (lathe: lamp bases, cups, bottles, legs), slatted and panelled parts, books with varied spines, picture frames, paper sheets with a slight curl, cables. Real dimensions from a reference table (bed 1.4 × 2.0 m, seat height 0.45 m, desk 0.75 m, switch at 1.05 m).
- **Soft furnishings by cloth simulation:** the duvet, sheets, throws and curtains are draped in Blender's cloth solver over their colliders (headless, a fixed number of frames, deterministic), then decimated. This is what makes an unmade bed read as a bed.
- **Procedural materials, baked to an albedo atlas:** wood grain, fabric weave, wallpaper, plaster, paper, leather, brass — node materials in Blender, baked (Cycles, colour only) into one atlas per room on the lightmap UV. The GLB carries it as the base colour texture; the baked lightmap stays separate, so a lamp toggle can still add light at runtime.
- **Richer bake lighting:** every lamp is a real light with a shade; window light from the night sky and the courtyard; bounce and soft shadows from Cycles; one colour identity per room (§6).
- **The view out of each window:** a backdrop rendered in Blender from the window's own position, in the full exterior scene (the building's other wing, the courtyard, the neighbour, the city), placed a few metres beyond the glass. The city layers stop drawing inside rooms. This restores continuity: what you see out of 602 is what you saw from the courtyard.
- **Room architecture:** door frames and doors, skirting and cornices, a ceiling rose or a pendant, radiators under windows, switches and sockets, floorboards or tiles — the same building, different rooms.
- **Budgets (07 §10):** each room ≤ 40k triangles (one GLB serves every tier, so no separate low mesh), albedo 2048² (1024² on low), lightmap 1024² (512² on low), backdrop 2048 × 1024 (1024 × 512 on low). Expected ≤ 1.2 MB on high and ≤ 0.6 MB on low per room, within 1.5 / 0.8 MB. `npm run art:payload` and `art:texmem` check it.

### 3.1a Blender-first (brief §15, added by the owner on 2026-12-25)

Every room, every piece of furniture and every interactive object is made in **Blender**; three.js only renders, lights toggles and handles interaction. The pipeline is already Blender-first (scripted with Blender's Python API, so a room can be rebuilt exactly and reviewed in git); §15 adds these rules:

- **Files** (`art/blender/`, Git LFS): the exterior stays `building.blend`; one file per room, named for the room as well as its number: `room-602-bedroom.blend`, `room-404-living-room.blend`, `room-811-study.blend`, `room-203-memory-room.blend`, `room-905-radio-room.blend`, `room-307-hidden.blend` (and the stairwell and the roof); **`shared_assets.blend`** holds the furniture and prop library (`kit/furniture.py`, `kit/props.py`), built by `npm run art:shared`, so the same chair or book is reused across rooms.
- **Collections:** each room file has `Environment` (walls, floor, ceiling, architecture, static furniture), `Props` (static belongings) and `Interactive` (one object per discovery). Bake lights live in `Lights` and are not exported.
- **Interactive names:** interactive objects are named `interactive_<what>` with the room in a node extra, e.g. `interactive_bedside_clock` (`extras.room = "602"`, `extras.interactive = true`). The glTF export keeps object names and extras; `art:check` fails a build if any discovery's node is missing from its room's GLB, or if an `interactive_` object is not used by a discovery. The existing `R602_*` names are kept for static geometry; discovery data moves to the new interactive names as each room is rebuilt (device progress stores discovery ids, not node names, so nothing is lost).
- **Modelling standards:** real dimensions (a reference table in `kit/furniture.py`), wall thickness 0.1–0.15 m, real door and window openings with frames and reveals, bevelled edges (Bevel modifier, applied), cloth-simulated soft furnishings, procedural PBR materials (base colour, roughness, and normal where it shows) baked to textures on a designed UV atlas.
- **Lighting:** designed and previewed in Blender (Cycles); static light baked; toggles and lamps lit at runtime selectively.
- **Optimisation:** invisible faces removed (backs of furniture against walls, the undersides of things on the floor), sensible mesh separation (one mesh per material per collection, interactive objects alone), Meshopt geometry and KTX2 textures (existing `optimize.mjs`), a decimated **LOD** for any room over 40k triangles.
- **Loading:** one room's GLB and textures at a time (existing `RoomHost`); on leaving, geometries, materials and textures are disposed (existing `disposeRoom`, extended to the new textures).
- **QA in both renderers:** every build also writes a Blender reference render from each standpoint (`art/review/<cp>/<room>-blender-<standpoint>.png`, Cycles, same camera); the browser capture (`art:rooms`) is put side by side with it, and differences in materials, light, geometry or scale are fixed before a room is called done. The browser decides.

### 3.2 Runtime (`src/scene/**`)

- **RoomHost** gains the albedo and backdrop textures (one more KTX2 each, released with the room) and keeps the lightmap path, glow and node states.
- **Exterior picking** (`interaction/RoomWindows.tsx`): one invisible proxy per enterable window (apartments) or entrance (stairwell door, roof door). Hover: the window warms slightly and the cursor changes; the room's name shows in the existing hint line at the bottom, never on the facade. Click: the same route change as the DOM link (`/room/<id>`), so the URL stays the truth. Locked 307 has no proxy until it is open on this device.
- **Fly-through entry** (`timelines/visit.ts`): the room loads on intent (hover or focus prefetches), the building's pane for that slot hides, and the approach continues through the opening to a new `entry` standpoint just inside the window, looking into the room — no fade. The building stays drawn until the camera is inside, then hides. Leaving reverses it. Reduced motion keeps the ≤ 250 ms cross-fade.
- **Inspect** (`camera/inspectPose.ts`, pure, tested): choosing an object eases the camera to a pose framed on the object's bounds, clamped inside the room box (never through a wall), and back when the panel closes. Zoom: wheel and pinch narrow the field of view between 30° and the standpoint's own, within bounds.
- **Hover response:** a soft brightening of the object under the pointer (emissive lift on its own material), no outlines, no glowing markers (07 §5 "subtle").

### 3.3 Content and engine (`content/world/**`, `src/world/**`)

- **Kinds:** add `open` (a container; its node state `open`) and `listen` (plays a sound, always with a written transcript in the panel). Existing items keep their ids, so device progress survives.
- **Conditions:** add `visited` (a space has been entered on this device), so objects can change after visiting another room. Progress gains a `visited` list (ids and times only), migrated in place.
- **Locked states:** an item can carry `locked` (shown, with its locked text, until a condition holds), e.g. a drawer that opens once a key is found elsewhere.
- **Room audio config** (`content/world/sound.ts`): per space, a list of beds and one-shots with positions (node names) and levels; data only.
- The engine stays pure with 100 % coverage; every new kind and condition is unit-tested.

### 3.4 UI (`src/features/explore/**`)

Minimal, in the spirit of the lead line:
- **Top left:** "Fiction · Apartment 602" and the room's subtitle, nothing else. "About this room" opens the description.
- **Bottom:** the viewpoints as small chips, "Leave the room", and the sound toggle. The hint line (drag/tap) fades after first use, as on the exterior.
- **"Things here"** collapses behind a "Things here" button while the 3D room shows (keyboard and screen readers reach every item through it); in simple view it stays open, as today.
- **The panel** for an object: a narrow card at the side, typographic, fiction-labelled, closed by Escape, "Close" or tapping the room. No modal backdrop over the room.
- **Rooms explored:** the notebook gains a short list of the spaces entered on this device, by name — no counts, no percentages, no "unvisited" teasers.

## 4. The 307 chain (CP54)

Kept and deepened, not replaced: the brief's suggested chain (a number in the study, a clue in the radio room, an object in the memory room) is folded into the existing one so every room carries part of it:

1. **811 (study):** the unsent letter to "Apartment 307", and in the desk's hidden compartment a frequency written on the back of a stamp album page.
2. **905 (radio):** tuned to that frequency at seventeen past, the voice reads "one seven, zero three" (exists); the dial only finds it once the study's number is known.
3. **203 (memory room):** the album shows Grace and the photographer; one photograph shows the brass key on a nail in 404 — the object that appears in another room.
4. **404 (living room):** the drawer's key tag (exists), now needing the calendar and the radio's date.
5. **The stairwell:** the door of 307 opens. **307 itself** is the revelation: Grace's room, kept, with the light the whole building has been watching.

The recurring symbol across rooms: **a small drawn window with one lit pane**, on 602's sticky notes, 811's envelope, 203's contact sheet, 905's QSL card, 404's calendar and 307's door — easy to miss, never explained.

## 5. Sound (CP54)

- **Off by default** (invariant). A sound toggle in the room controls; the choice is remembered on the device. Nothing plays before the visitor turns it on (browsers also require a gesture).
- **Synthesised in the browser with the Web Audio API**, no audio files: clock ticks, room tone, rain on glass, radio static and a numbers voice made of tones, paper rustle. This needs no licence and no download, keeps payload at zero, and the owner's licensed audio (CP30) can replace any bed later through the same config.
- **Spatial where it helps:** a panner at the clock, the radio, the rain on the window.
- **Respects the device:** stops when the tab is hidden; reduced motion does not change sound; no autoplay ever.
- **Every `listen` item has a written transcript** (DOM), so nothing is lost with sound off.

## 6. Room identities

| Space | Identity | Palette and light | The view out |
|---|---|---|---|
| 602 bedroom | A night-shift nurse who cannot sleep: unmade double bed, a phone face up, sticky notes counting nights, a drawer of unused sleeping tablets and a hospital lanyard, photographs of a seaside | Cold: blue night through the window, the phone's white glow, one warm bedside lamp; grey-blue walls | Across the courtyard to the third floor (where 307's light is) |
| 404 living room | Emeka, a widower who still makes tea for two: sofa and two armchairs, a tea table, a wall of photographs, an old radio, shelves | Warm amber lamps, red curtains, dark wood; rain on the glass | The wet street at the front |
| 811 study | The retired postman and his letters: a desk with a typewriter, the sorting case, letters everywhere, a map | Green banker's lamp, brown wood, paper white; mysterious and intellectual | The back courtyard from high up |
| 203 memory room | The photographer: a darkroom corner, a wall of prints, albums, cameras | Mixed: red safelight and cool window light | The courtyard close, low |
| 905 radio room | The listener: a desk of receivers, valves, dials, QSL cards, a copper wire out of the window | Low: amber dial glow, teal shadows; unsettling | The roof line and the sky |
| 307 | Grace's room under dust sheets, two chairs at the window, the lamp | Pale, dusty, still; one amber lamp | Across to 602's lit window |
| Stairwell, roof | Shared spaces (CP43), brought to the same material standard in CP55 | — | — |

## 7. Checkpoints

| CP | Brief | Delivers | Verify |
|---|---|---|---|
| **CP49** | 1 — Audit | This document, the brief, the plan in `IMPLEMENTATION_PLAN.md` and `CHECKPOINT.md` | Owner reads it |
| **CP50** | 2 — Exterior to interior | Pickable room windows with hover; the directory highlights windows; the fly-through entry and exit; the minimal room UI | e2e: click a window in WebGL enters its room; hover and focus highlight; Back returns; reduced motion; simple view unchanged |
| **CP51** | 3 — The reference room | `shared_assets.blend` (the furniture and prop library); 602 rebuilt in `room-602-bedroom.blend` with collections, `interactive_*` objects, cloth, baked PBR textures, the window backdrop; inspect camera and zoom; new standpoints and items (drawer, photographs, the window detail) | Blender reference renders beside browser captures (§3.1a); the mood reference and guide §15; budgets; `art:check` for interactive names; e2e for inspect and every item |
| **CP52** | 4 — Remaining rooms (1) | 404 and 811 rebuilt, new items (letters, the radio in 404, the bookshelf, the hidden message under the table, the typewriter, the calendar) | as CP51 |
| **CP53** | 4 — Remaining rooms (2) | 203 and 905 rebuilt (albums, the photo wall, cameras; the receivers, switches, frequencies) | as CP51 |
| **CP54** | 5 — Discovery system | `open`, `listen`, `locked`, `visited`; the deepened chain; the recurring symbol; rooms explored in the notebook; sound; 307 rebuilt | Engine at 100 %; e2e: the chain with WebGL and in simple view, by keyboard; progress survives reloads and migration |
| **CP55** | 6 — Atmosphere and polish | Lighting and material passes per room; the stairwell and the roof to the same standard; transitions; mobile tuning | Captures desktop and portrait; budgets |
| **CP56** | 7 — Final QA | Every room, window, object, condition and path; the brief's 16 acceptance criteria with evidence | Full `check`, integration and e2e; the acceptance table in `CHECKPOINT.md` |

**Defaults taken (easy to change, for the owner's review):** the five rooms keep their numbers and stories; the chain is deepened rather than replaced; sound is synthesised, not recorded; "Things here" folds away while the 3D room shows; the room's name shows on hover in the hint line, not on the facade.

**What needs the owner:** the fiction review (new texts are drafts, as before); real devices (Q15); whether to swap synthesised sound for recorded audio later.
