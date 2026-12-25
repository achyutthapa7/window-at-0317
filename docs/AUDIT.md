# Audit: windows into real rooms (CP57, 2026-12-25)

The owner's master brief ("Window at 03:17 — Master Implementation Prompt", 2026-12-25) says the rooms built so far fail. This audit is its Checkpoint 1. It was made by inspecting the repository, the room GLBs and the browser captures, not by trusting the checkpoint log. Nothing was coded. It replaces nothing in `docs/ROOMS_AUDIT_AND_PLAN.md` (CP49); it explains why that plan's result still falls short.

Evidence used: `art/review/cp56/browser/*` (browser captures of every room and standpoint), `art/review/cp51/602-blender-*.jpg` (Cycles references), the shipped GLBs in `public/assets/models/`, `art/scripts/**`, `src/scene/**`, `content/world/**`, `src/server/release/**`.

---

## 1. What exists today (and works)

| Area | What is there | Verdict |
|---|---|---|
| Exterior | `building.glb` (11 floors, 4 facades, 242 window slots, baked), city, street, bounded orbit (CP37–CP38) | **Keep as is** (brief §1) |
| Window picking | `src/scene/building/RoomEntrances.tsx` + `scene/interaction/entrances.ts`: hover warms a window and names the room in the hint line; a click enters it. **Only 7 of 242 windows** (6 apartments + the stairwell door) | **Extend** to every window |
| Entry | `scene/timelines/visit.ts` + `interaction/flyThrough.ts`: the camera flies to the window, the casements open (`interiors/casements.ts`), it passes through the opening into an "Inside the window" standpoint; reverse on leaving. Unit-tested (path crosses the window plane inside the opening) | **Keep** |
| Spatial link | Each room GLB is placed at its window's locator (`content/world/stage.ts` `anchor`), so the interior is physically behind its window | **Keep** |
| Interior camera | 4–5 authored standpoints per room, look-around (±70° yaw, ±35° pitch), zoom (wheel, pinch, + / −), lean toward an opened thing (`camera/RoomCamera.tsx`, `inspectPose.ts`) | **Extend** (wider look, more spots) |
| Interaction engine | Pure engine `src/world` (100% coverage): kinds look / inspect / read / toggle / open / listen / link; conditions; reveal / setState / unlock; `locked`; `visited`; device-only progress (`w0317.found`) | **Keep** |
| Stories and 307 | Six rooms with stories, the 307 chain across rooms, the recurring pencil window, daily echoes (`content/world/**`) | **Keep, revise with the owner** |
| Journal | The notebook (things noticed, rooms entered), no counts | **Keep** |
| Daily release | Server-authoritative 03:17 UTC cycle (`src/shared/time/cycle.ts`), schedule picks a story slot with no repeats (`src/server/release/schedule.ts`, D35), moderation + audit, responses, archive, the hero window rig (`building/HeroRoom.tsx`) | **Keep** (brief §9 scheduling is already met) |
| Sound | Synthesised in the browser (`src/features/sound/sound.ts`, `content/world/sound.ts`), off by default, one toggle. **No audio files** | **Rework** (recorded CC0 sound) |
| Accessibility | DOM twins for every room and thing, simple view, reduced motion, keyboard (CLAUDE.md invariants) | **Keep** (see §6, conflict 1) |
| Pipeline | Scripted Blender: `build_room.py` + `kit/room<id>.py` + ~4,000 lines of kit code → bake → `optimize.mjs` (Meshopt + KTX2) → `check_rooms.ts`; per-room `.blend` files and `shared_assets.blend` | **Rework the modelling, keep the plumbing** |

What the listed scripts actually produce:
- `build_room.py`: one room. It runs the room's kit script, which creates every object **from code** (boxes, lathes, panels, cloth drops), bakes a lightmap and a colour atlas, and exports a GLB.
- `build_shared.py`: `shared_assets.blend`, the same code-made furniture, as a library.
- `render_interiors.py`: **not rooms.** It renders a 4 × 2 atlas of flat 512 px room pictures that the exterior windows show by interior mapping (fake parallax).
- `build_views.py`: `views.glb`, the neighbour facades seen through room windows. It is **emissive only, 3 draw calls**.
- `export_glb.py`, `bake_lightmaps.py`: the building's export and bake.
- `optimize.mjs`: Meshopt + KTX2 with hashed names.
- `check_rooms.ts`: checks that every discovery's node exists in its GLB. **It checks names, not quality.**

## 2. What is missing against the master brief

1. **Real-looking interiors** (brief §2): the central failure, see §3.
2. **Every window an entrance** (§1, §4): 235 of 242 windows do nothing.
3. **The daily moment inside its room** (§9): by design the moment never lands in an explorable room. Room windows are "never-story" slots (`stage.ts`), and the moment is read in a DOM reader beside the hero window rig.
4. **The real outside through the window** (§8): when you are inside, the building hides and a flat emissive backdrop of neighbour facades stands in (`Views.tsx`).
5. **Recorded, room-specific sound with crossfades and spatial audio** (§11): today it is synthesised tones only.
6. **A minimal immersive UI** (§5, §12): the room's title, description, 5 standpoint chips, controls, the header nav and the countdown cover about 35–40% of the desktop frame.

## 3. Why the previous implementation failed

Looking at the CP56 captures (602, 404, 811, 905, 203), the rooms are better than the old box rooms but still read as a **kit of primitives**: a typewriter of stacked black boxes, letter bundles as white boxes, a radio as a box with two cream panels, a darkroom as empty frames on a red wall. The causes, by weight:

1. **All geometry is written in Python from a few primitive helpers** (`kit/furniture.py` `box(bevel)`, `lathe`, panels, `cloth`). Nothing is hand-modelled, sculpted or sourced. A script can place a bevelled box precisely, but it cannot make a typewriter, a valve radio or a pillow look real. This sets the ceiling.
2. **Texel density is far too low.** Each room's entire colour is baked into **one 2048² atlas on the lightmap UV** (`kit/albedo.py`). A wall, a book spine and a cup share that one image, so every surface gets only a few pixels per centimetre: blurry walls, blocky patches (811, 203). Each GLB carries exactly **one image** (checked), so no normal or roughness maps reach the browser, and surfaces have no relief or sheen.
3. **Too few, too large objects.** 17k–39k triangles and 40–120 nodes per room (checked). A believable bedroom needs hundreds of small things (cables, switches, clothes, papers, clutter), each with its own detail.
4. **Lighting is baked only and low-resolution** (1024² lightmaps, filtered, D86). It gives no specular response and muddy contact shadows, and a toggled lamp only changes an emissive value.
5. **The view out is a cardboard backdrop:** emissive neighbour facades a few metres out, with no depth, no own-building context and no courtyard.
6. **Composition:** standpoints often face a bare wall (602's doorway shows mostly an empty wall in the browser, unlike its Blender reference), and the UI covers the room.
7. **Self-graded verification.** CP56's criterion 4 ("every interior looks like a real furnished room") was evidenced by the existence of renders, not by a quality bar. Tests verify names, routes and states, never looks, so "done" was declared on placeholder-grade art. The master brief's §15 forbids exactly this.

## 4. Proposed architecture

### 4.1 Window → room (brief §1, §4)

- **One window registry** (`content/world/windows.ts`, typed data, generated from `BUILDING_SLOTS`). Per window it holds: id, room id (or tier), world position and normal (from the GLB locator), the entry pose (outside → through → inside standpoint) and the room asset reference. The pickable set comes from the registry, so no positions are hard-coded.
- **Three tiers**, because 242 fully authored rooms cannot be built at the quality bar (see question Q1):
  - **A, authored rooms:** fully explorable; entered by flying through the window, as now.
  - **B, glimpse windows:** hover, approach and a close look through the glass at a modelled interior (curtain, silhouette, an Easter egg), then back. No entry.
  - **C, ordinary windows:** a subtle hover response only.
- **Hover:** one shared raycast on the facade's window instances (exists), the warm `pointed` state (exists) and a cursor change; the room's name appears only in the hint line.
- **Entry stays physical:** the room sits at its window locator, and the flight passes through the opening (exists, tested).

### 4.2 Real rooms from Blender (brief §2, §3)

- **Sourced + modelled, not only scripted.** Furniture and props come from CC0 model libraries (Poly Haven models are CC0, glTF/.blend; this extends `fetch_cc0.py`, which already fetches CC0 textures) and are imported into each room's `.blend`. Story objects (the typewriter, the valve radio, the enlarger, 602's clock) are modelled to a higher standard in Blender. Scripts still assemble, name, bake and export, so builds stay repeatable and reviewable.
- **Materials:** a **PBR texture set per material** (base colour, normal, ORM) instead of one lightmap-UV colour atlas. Small items share trim sheets. Everything ships as KTX2 through `optimize.mjs`.
- **Lighting:** a Cycles-baked lightmap at a higher resolution for the static light, plus **a few realtime lights** per room (the lamps the visitor can toggle) so materials get specular light and a toggled lamp really lights the room.
- **Naming:** `interactive_*` nodes and extras are kept (exists); `check_rooms.ts` gains **quality gates**: texel density, minimum detail and textures present per material.
- **Budgets:** the room payload cap is 1.5 MB today. The rooms will need about **3–4 MB on the high tier** (low tier kept small by downscaled textures). This changes the approved guide budgets, so it is question Q4.

### 4.3 The outside through the window (brief §8)

- Keep the real exterior drawn while inside: the low-LOD building (`building-low.glb`, exists) with the visitor's own window slot cut away, the courtyard, the street and the city, so what you see out of 602 is the same world you orbited.
- For depth and atmosphere, add a **per-window backplate rendered in Blender from that window's position** (far city, sky), parallax-correct for small head movement. Rain on glass where the room has it (exists, `RainOnGlass.tsx`).
- Cost control: the exterior inside a room renders at low tier only, with no lightmapped hero window.

### 4.4 Daily featured window (brief §9)

- The schedule already picks one window per UTC date, on the server, with no repeats. That is kept.
- **New:** the featured window's room becomes **explorable** (tier A, the "moment room": a real room asset placed at whichever slot is released, as the hero rig is today). The moment appears **as a physical object** chosen by its type (a letter on the desk, a photograph, a recording on a radio). Opening it shows the moment's text in DOM (invariant: semantic DOM, never canvas). Responses and the archive stay as they are.
- On the facade: the warm treatment exists (D-release lighting). Subtle curtain movement is added.

### 4.5 Sound (brief §11)

- Recorded **CC0** sounds from Freesound (CC0 filter) and OpenGameArt (CC0 only), listed with source, author and licence in `docs/SOUND_LICENSES.md`. Pixabay's and Mixkit's licences restrict redistribution, so they are avoided unless the owner accepts them (Q5).
- The existing sound module plays files: room beds with crossfades (the exterior fades out as the room fades in), spatial one-shots at nodes, volume and mute. Sound stays off by default with no autoplay (invariant). The synthesised sound stays as the fallback.

### 4.6 UI (brief §5, §12)

- Inside a room: the title (small, fiction-labelled), an exit control, the sound control and the notebook. Standpoints become **in-scene** (a small marker you look at), and the description and "Things here" stay reachable by keyboard and screen reader but are visually folded.
- On the exterior: no room menus in view. The DOM room directory stays, folded, for keyboard, screen readers and simple view (§6, conflict 1).

## 5. Implementation sequence and testing

| CP | Brief | Delivers | Gate |
|---|---|---|---|
| CP57 | 1 | This audit | Owner approval |
| CP58 | 2 | Window registry, tiers A/B/C, hover and click on every window, featured-window treatment, entry and exit for several windows | e2e: click 3 different windows in WebGL; unit tests for the registry; captures |
| CP59 ✅ | 3 | **602 rebuilt to the new bar** (sourced + modelled assets, PBR sets, realtime lamps, real outside view, sound) | **Owner signs off the captures before CP60**; Cycles reference beside the browser capture; quality gates; FPS on both tiers |
| CP60 ✅ –61 | 4 | 404, 811, 203, 905 (and 307) to the same bar; a Blender dressing set behind each glimpse window (added after CP58, D88) | Same as CP59, room by room |
| CP62 | 5 | Interactions, clues and 307 reworked against the new assets | Engine at 100%; the chain e2e, 3D and simple view |
| CP63 | 6 | The moment room, the moment as an object, contribution and responses checked | Timezone and boundary tests (exist), e2e of the moment object |
| CP64 | 7 | Sound files, crossfades, spatial audio, mobile and transition polish | Manual listening checklist; e2e that sound stays off by default |
| CP65 | 8 | Final QA | Lint, typecheck, unit, world coverage, `art:check`, `art:check:rooms`, build, full e2e, real-device notes |

**Testing strategy:**
- Keep every current test.
- Add the **visual gates** the old plan lacked: fixed-standpoint captures in the browser beside Cycles references, a written §15 checklist per room, quantitative checks (texel density, detail, payload, texture memory, FPS on the low tier), and the owner's sign-off on 602 before the other rooms are built.
- Fix the e2e load sensitivity seen on the owner's Mac (`docs/CHECKPOINT.md`, 2026-12-25).

## 6. Conflicts with the product invariants (flagged, not resolved)

1. **"No text buttons or apartment-number menus"** vs **"everything explorable must be reachable without WebGL and by keyboard (DOM twins)"**. Proposal: keep the DOM twins but fold them visually in 3D mode; they remain for keyboard, screen readers and simple view.
2. **"React to it"** (brief §9) vs **"no likes"**. Proposal: responses only (they exist and are moderated); no reaction counts.
3. **Sound sources**: Pixabay and Mixkit licences are not CC0 (see Q5).
4. **Budgets**: real rooms exceed the approved 1.5 MB per room (Q4).

## 7. Questions for the owner

- **Q1, every window:** are tiers A/B/C acceptable (about 6–8 authored rooms, about 10–15 glimpse windows, a hover response on the rest)? Or should more windows lead somewhere, accepting reused rooms?
- **Q2, rooms:** keep the current six stories (602 sleepless bedroom, 404 tea living room, 811 unsent-letters study, 203 memory room, 905 radio room, 307) as the brief's Rooms 01–05 + 307? They already match the brief's concepts.
- **Q3, the moment room:** one moment room that moves to whichever window is featured (recommended), or one of the authored rooms each day?
- **Q4, budgets:** may an authored room reach about 3–4 MB on the high tier?
- **Q5, sound:** CC0 only (recommended), or are Pixabay and Mixkit licences acceptable? Freesound downloads need a free Freesound account or API key from the owner.
- **Q6, assets:** may CC0 models (Poly Haven and similar) be used alongside hand modelling?
