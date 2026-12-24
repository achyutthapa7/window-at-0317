# 07 — Immersive Exploration Spec

Status: **direction approved by the owner (2026-12-24)**. This document is the final architecture and roadmap, presented for approval before implementation.
It extends the product docs 01–06. Where they conflict, this document wins, and the superseded points are listed in §12. Every product invariant in CLAUDE.md still holds.

Goal: a mysterious place people spend 15–30 minutes exploring, even when they did not come to read the daily story. *"I came to see what happens at 03:17, and I ended up exploring this building for much longer than I expected."*

---

## 1. What stays, what changes

**Unchanged (invariants):**
- One global release at 03:17 UTC, decided by server time; no future leakage.
- The current moment stays until the next release; the archive lives as windows.
- No accounts, profiles, likes, feeds, chat, points, badges or leaderboards.
- Moderation before publication.
- Story text is semantic DOM.
- A non-WebGL fallback, reduced motion, sound off by default.
- Editorial and fiction content is labelled.

**Changed:**
- The building is now the primary *place*, not a cinematic intro. Control is given within about 2 s of the scene appearing, with no forced flight.
- Three activities work together:
  - **A. Exploration:** the exterior, rooms, objects and secrets.
  - **B. The daily moment:** read it and respond.
  - **C. Discovery and return:** the world changes, and hidden details reward revisits.

## 2. Camera modes (a state machine, GSAP transitions between modes)

| Mode | Input | Bounds |
|---|---|---|
| `overview` | none (idle drift); "Explore" or any drag enters `orbit` | the establishing shot |
| `orbit` | drag or one finger: yaw a full 360°, pitch 2–55°; wheel or pinch: zoom; damped | radius 14–90 m around the building's centre line, camera height ≥ 1.2 m, never inside geometry (radius clamp per facade face), target clamped to the building volume |
| `approach` | tapping a meaningful window or entrance | guided Catmull-Rom flight (existing `approachPath`) |
| `room` | drag: look around (yaw ±70°, pitch ±35° around each standpoint); tap a standpoint marker or an object to move or inspect; damped | 2–4 authored **standpoints** per room, with interpolated moves between them; no walking through walls |
| `inspect` | an object lifts to the camera; drag rotates it (where allowed); Escape or back returns | per-object |
| `exit` | the Exit control, Escape, browser back | a guided flight back to the orbit pose you left |

- **Not free-fly:** there is no WASD and no pointer-lock. Rooms are *real 3D* (parallax, lighting, moving objects, inspectable items), not 360° photos.
- **Reset:** "Back to the building" returns to `overview` from any mode.
- **Reduced motion:** the same modes, with ≤ 250 ms cross-fades instead of flights.
- **Implementation:** a custom `ExploreRig`, not drei `OrbitControls`, to keep the clamps exact (D64).
- **URL is truth:**
  - `/` is the exterior (`overview` or `orbit`);
  - `/room/[slug]` is a room (shareable and bookmarkable);
  - `/m/[date]` is the reader, unchanged;
  - the notebook is a dialog with `?notebook`.

## 3. The building: complete in all directions (Blender)

- All four elevations are modelled to the facade-A standard:
  - **A** (street front): existing;
  - **B** (side): existing, extended;
  - **C** (rear): **new**, with a courtyard, balconies with clutter (bike, plants, laundry line), rear stair windows and a fire escape;
  - **D** (party wall with the neighbour): **new**, blind wall, weathering, a ghost sign.
- **Roof:** parapet, lift motor room, water tanks, antennas, a rooftop door and the **rooftop space** (§4).
- **Entrance:** lobby glazing, mailboxes, buzzer panel with apartment numbers (a clue surface), door.
- **Surroundings:**
  - the camera-side street (done);
  - the rear courtyard (bins, a tree, a lamp);
  - the neighbour rebuilt as a real low-detail building (it is seen from the side and rear now).
- **Slots:** facades C and D add story slots, so archive capacity grows (helps Q4).
- **Lighting:** still baked, per facade group. There are new lightmap groups for C, D, the roof and the courtyard.

## 4. Spaces (v1)

Every space is a separate GLB with its own baked lightmap and audio bed, loaded on demand. All stories are **fiction, written by the project and labelled "Fiction — part of the building"**, never presented as submissions. Their linking thread is §5.

| Space | Apt | Atmosphere | Environmental story (fiction) |
|---|---|---|---|
| 1. Sleepless bedroom | 602 | cold blue phone glow, an unmade bed, a clock at 03:16 | Mira, a night-shift nurse, cannot sleep on her days off. Sticky notes counting nights; a sleep diary; the window faces 307. |
| 2. Tea living room | 404 | amber lamp, a steaming cup gone cold, a ticking clock | Mr. Okafor sets two cups every evening since his wife died. A calendar with the 17th circled every month. |
| 3. Study with letters | 811 | a green banker's lamp, rain on the glass, paper everywhere | A retired postman keeps undelivered letters he could never return; one is addressed to "Apt 307". |
| 4. Photograph room | 203 | a red safelight, prints drying on lines | A photographer who documents the building's windows at night. One print shows a light in 307, which is "empty". |
| 5. Radio room | 905 | dark, dial glow, static | An old shortwave set tuned to a frequency where, at :17 past each hour, a faint recorded voice reads numbers. |
| Stairwell | — | timer lights that click off, peeling paint, mailboxes | Connects floors (a floor picker inside); graffiti tallies; 307's mailbox overflows. |
| Rooftop | — | wind, distant city, string lights, plants | A caretaker's garden; a bench facing the city; a telescope aimed at the building across the street. |
| **Hidden: 307** | 307 | warm, dusty, preserved as if paused at 03:17 | The apartment the whole building's stories orbit around (§5). Not reachable until the clue chain is complete. |

Each room has 6–10 discoverable things:
- 2–3 **look** items: noticed by careful observation, with no prompt;
- 3–5 **inspect** or **read** items: notes, letters, photos;
- 1–2 **toggle** items: the lamp, the radio dial, a drawer;
- 1 **link** clue that points to another space.

## 5. Discovery system and the 307 clue chain

**Data-driven:** `content/world/*.ts` (typed, versioned in git, reviewed like code; no CMS). Each entry:

```ts
{ id, space, node,           // GLB node name the item is attached to
  kind: "look" | "inspect" | "read" | "toggle" | "link",
  hint?: "subtle" | "none",  // never a glowing marker; "subtle" = cursor/focus affordance only
  when?: Condition,          // found(id) | allFound([...]) | afterRelease | dateRange | cycleParity
  content: { title, body, source: "fiction" },  // DOM text, never canvas
  effects?: Effect[] }       // reveal(id) | setState(node, state) | unlock(space)
```

- **The engine** (`src/world/discovery.ts`) is pure and fully unit-tested. It evaluates conditions against progress plus server-derived public context (the current cycle date and whether a release has happened). It never needs unreleased data.
- **Progress** is kept on the device in `localStorage` (`w0317.found`): found ids and timestamps only. There is no server copy and no account. Clearing it resets the world.
- **The notebook** is a DOM dialog ("Things you noticed"). It lists found items by space, in found order, and re-reads them. There is no count of the total, no percentage and no badges. Empty state: "You haven't noticed anything yet."

**The 307 chain (example; final text in CP40–CP44):**
1. Photograph room (203): a print shows a light in 307.
2. Study (811): an undelivered letter to 307, dated 17 March.
3. Stairwell: 307's mailbox is overflowing. Reading the letter makes a key-shaped mark visible in the dust.
4. Radio room (905): the numbers read at :17 decode to a *date*, which matches the circled date in 404.
5. Tea room (404): the calendar date plus the voice: the drawer opens, revealing a key tag "307".
6. With the key tag found, 307's door in the stairwell becomes enterable (the light under the door, as in the owner's reference). No button appears anywhere.

## 6. Daily 03:17 integration

- The release still lights the new current window (CP19 lighting) and archives the old one. "Today's window" is always one tap away.
- **Each release changes ≥ 1 connected object**, chosen deterministically from the public cycle date. Examples:
  - the stopped clock in 404 shows the release date;
  - a new print appears in 203;
  - the radio's numbers change.
  These are fiction "echoes"; they never expose moment content.
- Some discoveries have `when: afterRelease`, so visiting both before and after a release matters, but nothing ever requires being online at 03:17.
- All of this is server-authoritative: the client receives only the public cycle date and the released slot.

## 7. Life and atmosphere

- **Loops:**
  - curtains swaying (vertex shader on 3–5 windows);
  - interior lights switching on a slow schedule (instance states);
  - a TV flicker (exists);
  - a ceiling fan;
  - a ticking clock;
  - silhouettes crossing behind 2 curtains (a sprite card on a slow path);
  - rain on glass (a shader on room windows, high tier);
  - light fog (high and medium tiers).
- **Rules:** every loop is slow (≥ 8 s cycles) and never flashes. Each has a tier gate and a reduced-motion freeze. There are no particles beyond rain streaks on the glass.
- **Sound (CP30 extended):**
  - off by default, enabled only by the toggle;
  - an exterior city and rain bed;
  - per-room beds (ticking, radio static, rain on the roof);
  - spatial one-shots for some discoveries.
  - Licensed or CC0 audio only (the owner supplies it or approves the sources).

## 8. UI (contextual, minimal)

- **Always present:** the wordmark (home), "Today's window", Archive, Sound, and a menu holding Leave a moment, About, Simple view and Help.
- **Contextual:**
  - the orbit hint "Drag to look around" fades after the first drag;
  - a window or entrance hint on hover or focus;
  - in a room: Exit, a standpoint dots row, and the floor picker in the stairwell;
  - the notebook button appears after the first discovery.
- **Keyboard and assistive technology:**
  - every space and interactable has a DOM twin: a list of "things here" per room, keyboard-operable, which triggers the same effects;
  - orbit with the arrow keys and +/− for zoom;
  - Escape always goes up one mode.
  - **Simple view or no WebGL:** rooms become illustrated DOM pages with the same discoveries as text, so the clue chain is completable without WebGL.

## 9. Mobile

- One-finger orbit, pinch zoom, a two-finger drag that does nothing (no accidental pan).
- In rooms: tap a standpoint or object; drag to look.
- The low-tier room variants have half-resolution lightmaps, no rain shader, and fewer animated loops.
- Hints say "tap" or "drag" depending on the pointer type.
- Portrait-specific orbit radius and FOV; the safe-area-aware UI keeps controls away from the bottom gesture bar.

## 10. Performance strategy

**Loading:**
- The exterior loads first; the high-detail rear and roof stream in after first interaction.
- A room loads on intent: prefetch on approach or hover, then the full load.
- Only **one room** is in memory at a time, plus the exterior at reduced detail while inside. The exterior render is paused inside a room (frameloop on demand, plus room-only rendering).

**Budgets per tier** (guide §6 extended):

| Tier | Exterior | Room | Draw calls | Texture memory |
|---|---|---|---|---|
| high | ≤ 450k triangles | ≤ 120k triangles | ≤ 150 | ≤ 192 MB |
| medium | ≤ 300k | ≤ 80k | ≤ 110 | ≤ 128 MB |
| low | ≤ 150k | ≤ 40k | ≤ 70 | ≤ 64 MB |

**Rendering:**
- LOD per facade: 3 levels, chosen by orbit radius.
- Frustum culling per facade group.
- Instancing for windows, frames, balconies and props.
- KTX2 + Meshopt for all assets; baked lighting.
- Dynamic lights: at most 2 in a room (one key and one practical), and 1 outside (the current window).
- No real-time shadows except one optional contact shadow on high.

**Payload targets** (wire, first load): exterior ≤ 5 MB on high and ≤ 2.5 MB on low; each room ≤ 1.5 MB on high and ≤ 0.8 MB on low.
**Runtime:** the existing `FrameGuard` steps tiers down; the room variant follows the tier.

## 11. Architecture (modules)

```
src/scene/
  exterior/      Building (facades A–D, roof, entrance), City, Courtyard, LOD
  interiors/     RoomHost (on-demand GLB + lightmap), standpoints, one file per room setup
  camera/        ExploreRig (modes), orbitMath (pure clamps), standpointMath, transitions (GSAP)
  interaction/   picking (raycast on tagged nodes), sequence (exists), highlight (exists)
  life/          loops (curtains, fan, clock, silhouettes), rain/fog (tier-gated)
  audio/         AudioBus (off by default), beds and one-shots, spatial panning
src/world/       (pure, no React, no three) discovery engine, conditions, effects, progress store, daily echoes
content/world/   spaces.ts, discoveries/<space>.ts: fiction text, typed
src/features/explore/  DOM: hints, ExitControl, Notebook dialog, room "things here" lists, FloorPicker
src/app/(experience)/room/[slug]/page.tsx   thin route; DOM twin + metadata
```

- **Boundaries hold:** `scene/**` contains no text and no fetching; content flows DOM → scene as ids only; the release DTO is unchanged.
- **Machine:** `experience/machine.ts` gains the views `room` and `inspect`. Camera mode comes from the URL plus local UI state.

## 12. Superseded points in docs 01–06 and the guide (owner-approved 2026-12-24)

- `02 §3` and the guide §7, "no orbit/free-fly": replaced by bounded orbit plus authored standpoints. Free-fly (WASD or pointer-lock) is **still** forbidden.
- `02`, cinematic arrival as the primary experience: the arrival is now ≤ 2 s and skippable, and control is given immediately.
- `03` flows: Flow A (home → today's window) remains one tap; new Flows H (explore exterior), I (enter a room), J (notebook), K (simple-view rooms).
- BUILDING_SPEC "one dressed hero room for MVP": replaced by §4's eight spaces. Facades C and D, the roof and the entrance become required.
- `01` non-goals: still no game mechanics, scores or social features. Discovery is not gamification (§5).

## 13. Roadmap (after G1; each checkpoint is testable and leaves the site runnable)

| CP | Title | Delivers / accept |
|---|---|---|
| CP37 | Complete building, all sides (Blender) | facades C and D, roof, entrance, courtyard, neighbour rebuild; baked; node checks; screenshots from 8 angles; budgets met |
| CP38 | ExploreRig: overview + bounded orbit | 360° drag and pinch, damping, clamps (unit-tested `orbitMath`), reset, keyboard orbit, hints; never inside geometry; e2e for gestures |
| CP39 | Interior framework + first room (602) | `/room/[slug]`, RoomHost on-demand loading, standpoints and look-around, enter and exit transitions, Exit and back; one room at a time in memory |
| CP40 | Discovery engine + notebook | `src/world` pure engine (conditions and effects, 100% unit coverage), progress store, notebook dialog, DOM twins; 602 content |
| CP41 | Rooms 404 + 811 | art, lighting, stories, discoveries, toggles (drawer, lamp) |
| CP42 | Rooms 203 + 905 | photo room (safelight), radio room (dial interaction, the :17 broadcast) |
| CP43 | Stairwell + floor picker + rooftop | shared spaces, the mailbox wall, the rooftop garden and telescope (views the neighbour) |
| CP44 | Apartment 307 + the clue chain | hidden room, end-to-end chain test (e2e: complete the chain with WebGL and in simple view) |
| CP45 | Life + atmosphere | loops, silhouettes, rain and fog, tier gates, reduced-motion freeze |
| CP46 | Daily-release world echoes | deterministic echoes per cycle; `afterRelease` discoveries; no leakage tests |
| CP47 | Mobile exploration pass | touch tuning, portrait framing, low variants, real-device check (Q15) |
| CP48 | Performance + accessibility pass → **Gate G1b** | budgets on named devices, axe, keyboard-only completion of the chain, screen reader spot check, owner review |
| CP30+ | Sound (extended) | needs licensed or CC0 audio from the owner |

Order: CP37 → CP38 → CP39 → CP40, then CP41–CP44 (can interleave), then CP45–CP48. Launch hardening (CP35–CP36) follows G1b.

**Owner inputs during the roadmap:**
- review the fiction texts (CP40–CP44);
- the audio sources;
- real-device testing (CP47);
- the G1 review of the current prototype, still pending: its findings feed CP37.
