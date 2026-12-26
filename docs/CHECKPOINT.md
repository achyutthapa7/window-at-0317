# Checkpoint Log — The Window at 03:17

Update this file at the end of **every** checkpoint (`06 §7`): completed work, changed files and why, checks run with **actual** results, known issues, decisions, and the exact next checkpoint.

---

## Current status

- **2026-12-26: dev-mode fix after the owner's review (`npm run dev`, after CP65).** The owner reported that clicking a window did nothing, and that `/room/404` showed the courtyard instead of the room. Both were real, and both happened only under `npm run dev`. React's development mode (StrictMode) mounts each component twice and runs `useMemo` setup twice; the e2e suite runs on a production build, so it never saw either.
  - **Rooms never appeared:** `RoomHost` cleared the room's GLB from the loader cache on unmount. The dev remount then reloaded it, unmounted it again, and so on forever, while the camera stood in an empty space. Freeing is now deferred and cancelled by an immediate remount (`src/scene/interiors/deferredFree.ts`, with 2 unit tests), in `RoomHost` and `GlimpseSet`.
  - **Windows never answered:** `WindowEntrances` filled a shared group inside `useMemo`. React kept one run's proxies while the group held the other run's, so the raycast targets were not in the scene. The group and its proxies are now built together in one pure step.
  - **Verified on the owner's dev server (port 3000):** clicking 404's window warms it, flies in and shows the room, and `/room/404` loads the room once. `entrances` and `glimpses` specs against the dev server: 7 passed.
  - **Checks:** `npm run check` ✅ 245 unit tests · production e2e (entrances, glimpses, room, moment-room and discovery on all three projects): 93 passed, 32 skipped, 1 failed. The failure was a WebKit click before hydration in the CP54 sound test; both sound tests now wait for hydration and passed 8 of 8 each.
- **2026-12-26: CP65 done (final QA of Stage 5d, CP58–CP65).** Stage 5d is complete. Nothing further is approved; the next stage needs the owner.
  - **Latest checks (one tree):** `npm run check` ✅ 243 unit tests + world coverage 100% · `npm run test:integration` ✅ 70/70 · `art:check` ✅ · `art:check:rooms` ✅ (9 rooms, 12 glimpse sets) · `npm run build` ✅ · full e2e (`npm run test:e2e`, all three projects) **375 passed, 87 skipped, 0 failed** (12.7 min) · payload within budget everywhere · low-tier texture memory 7.0 MB compressed, 55.7 MB worst case, of 64 MB.
  - **Owner review wanted:** listen to every room with sound on (no one has yet); look at the captures in `art/review/cp59`–`cp64`; D89–D92.
- **2026-12-26: CP64 done (recorded CC0 room sound with crossfades; one-shots panned toward where they were tapped; D92).** Next: CP65 — final QA.
  - **Latest checks:** `npm run check` ✅ 243 unit tests + world coverage 100% · room, moment-room and discovery specs on all three projects: 82 passed, 22 skipped, 1 failed (a WebKit navigation race in a room test, fixed; 6 of 6 since).
- **2026-12-26: CP63 done (the room behind today's window; the moment as a page on its table; D91).** Next: CP64 — sound and polish.
  - **Latest checks:** `npm run check` ✅ 243 unit tests + world coverage 100% · `art:check:rooms` ✅ (9 rooms; moment: 11 CC0 sets) · moment-room, release, a11y, smoke and room specs on all three projects: 138 passed, 30 skipped, 0 failed · moment-room, room, glimpses and entrances: 47 passed, 28 skipped, 0 failed (6.7 min).
- **2026-12-26: CP62 done (discoveries reworked against the new assets).** Next: CP63 — the moment room.
  - **Latest checks** (one tree with CP61, see below): `npm run check` ✅ 239 unit tests + world coverage 100% · `art:check:rooms` ✅ · glimpses, room, discovery and entrances specs on all three projects: 84 passed, 30 skipped, 0 failed (7.3 min), including the 3D 307 chain.
- **2026-12-26: CP61 done (203, 905 and 307 to the CC0 bar; a dressed set behind every glimpse window; D90).** Next: CP62.
  - **Latest checks:** as CP62 (verified together on one tree).
- **2026-12-25: CP60 done (404 and 811 rebuilt from CC0 models; 811's typewriter modelled; D89).** Next: CP61 — 203, 905 and 307 to the same bar, and the glimpse dressing sets.
  - **Latest checks:** `npm run check` ✅ 237 unit tests + world coverage 100% · `art:check:rooms` ✅ (404: 7, 602: 9, 811: 7 CC0 sets) · `room` + `discovery` specs (desktop-chromium): 28 passed, 2 skipped, 1 failed (the known load-sensitive 3D 307 chain).
- **2026-12-25: CP59 done (602 rebuilt from sourced CC0 models with their own PBR sets; D89).** Next: CP60 — Rooms 404 and 811 to the same bar (plus glimpse dressing). The owner asked for CP59 → CP65 without stopping; captures are kept for review.
  - **Latest checks:** `npm run check` ✅ 237 unit tests + world coverage 100% · `art:check:rooms` ✅ (602: 9 CC0 sets) · room, entrances, tiers and discovery specs: 74 passed, 32 skipped, 5 failed under load, each ✅ alone (one was a test regex, fixed).
- **2026-12-25: CP58 done (window interaction: every window answers; glimpses; D88).** Next: CP59 — The sleepless bedroom (602) to the new bar. The owner asked (2026-12-25) for CP59 → CP65 one after another without stopping, so the CP59 sign-off gate is waived; captures are kept for review.
  - **Latest checks:** `npm run check` ✅ 235 unit tests + world coverage 100% · full e2e 363 passed, 83 skipped, 1 failed (the known load-sensitive 3D 307 chain: the stairwell door's click lost under full load; ✅ alone in 1.2 min).
- **2026-12-25: CP57 done (audit for the owner's master brief), approved in full by the owner (D87).** The audit is `docs/AUDIT.md`: the rooms from CP51–CP56 still read as a kit of primitives (script-only modelling, one 2048² colour atlas per room, one texture per GLB, 17k–39k triangles, a flat window backdrop), only 7 of 242 windows can be entered, and the daily moment never lands in an explorable room. Six owner questions (Q1–Q6) and four invariant conflicts are listed there.
- **2026-12-25: e2e load fix on the owner's Mac (M1, 8 cores) after pulling CP49–CP56.**
  - Full e2e had 6 failures (5 desktop-chromium, 1 mobile-chromium), all in `discovery.spec.ts` and `room.spec.ts`; every one passed alone. Cause: the discovery spec rendered the live scene in every test, and with CP50's fly-in several parallel scenes dropped a trace to ~1 frame/s, so clicks never landed.
  - `tests/e2e/discovery.spec.ts`: the "Things here" flows now use the suite's default simple view; only the "with WebGL" group opts into the scene, and its 307 chain walks the early rooms in simple view and turns the scene back on for the stairwell and 307.
  - **Checks (macOS):** `npm run check` ✅ 222 unit tests + world coverage 100% · discovery spec ✅ 47 passed, 4 skipped · full e2e 356 passed, 81 skipped, 1 failed (the 3D 307 chain under full load; ✅ alone in 1.2 min). Known: that test is still load-sensitive on a laptop.
- **2026-12-25: CP51–CP56 done (real rooms: 602, 404 and 811, 203 and 905, the discovery system, atmosphere and polish, final QA), committed.** Stage 5c (`docs/08_REAL_ROOMS_BRIEF.md`) is complete; the brief's 16 acceptance criteria are in the CP56 entry with their evidence.
  - **Latest checks:** `npm run check` exit 0 (222 unit tests, content tests, world coverage 100 %) · `npm run test:integration` 70/70 · `npm run art:check:rooms` 8 rooms, every discovery node present · full e2e 340 passed, 81 skipped, 17 failed, of which 15 were the editor sign-in specs against a hand-started server on another port (the magic link pointed at port 3000), 1 an axe document-title check on mobile WebKit and 1 the 3D 307 chain under full load; those five spec files rerun with Playwright's own server: 102 passed, 6 skipped, 0 failed · payload and texture memory within budget on both tiers (table in CP56).
  - **Owner review wanted:** the new fiction (Grace on Ward 6, the pencil window, 811's typewriter letter, 404's bookcase letter, 307 after a visit), the rooms' look (`art/review/cp51`–`cp56`), and D83–D86.
- **2026-12-25: CP50 done (exterior to interior), committed.**
  - **Latest checks:** `npm run check` exit 0 (204 unit tests + world coverage); full Playwright suite 339 passed, 79 skipped, 2 failed on phones (203 enlarger: the reveal helper gave up before a slow fold-and-press finished), fixed and re-run 6 of 6 on both phone projects.
- **2026-12-25: new direction from the owner: real rooms** (`docs/08_REAL_ROOMS_BRIEF.md`). CP49 done: audit and plan (`docs/ROOMS_AUDIT_AND_PLAN.md`).
- **2026-12-25: macOS fixes after pulling CP44–CP48 onto the owner's Mac.**
  - `src/shared/analytics/Track.tsx` is now `TrackOnView.tsx` (and its test). Next to `track.ts`, `./Track` resolved to `track.ts` on macOS's case-insensitive disk, so typecheck failed there but not on Linux.
  - `tests/e2e/discovery.spec.ts` gains a `reveal()` helper. 203, 905 and the roof gain tonight's echo after hydration (CP46), so an early click was lost under full-suite load (2 desktop-chromium failures). The helper clicks until the hidden thing shows and never re-clicks a toggle.
  - **Checks (macOS):** `npm run check` ✅ 197 unit tests + world coverage 100% · full e2e ✅ 338 passed, 73 skipped, 0 failed (10.0 min).
- **2026-12-24: CP19 (continued): the previous window cools gradually at 03:17; Lighthouse on the exploration build.**
  - **Latest checks:** `npm run check` ✅ 197 unit tests + world coverage 100% · full e2e ✅ 338 passed, 73 skipped, 0 failed (14.8 min).
- **2026-12-24: CP33 (continued): analytics events wired, no transport yet (Q11); launch docs drafted** (`docs/ops/`: environment, release runbook, takedown, acceptance checklist).
  - **Latest checks:** `npm run check` ✅ 195 unit tests + world coverage 100% · full e2e ✅ 338 passed, 73 skipped, 0 failed (15.0 min).
- **2026-12-24: CP48 done (performance and accessibility pass); Gate G1b ⏳ pending owner review** (`docs/art/G1B_REVIEW.md`). The owner asked for work to continue through the remaining unblocked requirements without stopping.
  - **Latest checks:** `npm run check` ✅ 188 + world coverage 100% · `npm run test:integration` ✅ 70/70 · full e2e ✅ 338 passed, 73 skipped, 0 failed (13.5 min).
  - **Next:** the remaining unblocked items: CP33 analytics wiring (events and scene beacons, no transport until Q11), CP20 floor-band stepping on mobile, the hero window's frame and reveal bake (G1 polish).
- **2026-12-24: CP47 done (mobile exploration pass), committed** (`f4de5ed`).
  - **Latest checks:** `npm run check` ✅ 188 + world coverage 100% · full e2e ✅ 309 passed, 69 skipped, 0 failed; room, discovery and orbit specs rerun after the last camera fix ✅ 59 passed, 22 skipped.
- **2026-12-24: CP46 done (daily-release world echoes), committed** (`695e3dc`).
  - **Latest checks:** `npm run check` ✅ 186 + world coverage 100% · full e2e ✅ 308 passed, 67 skipped, 0 failed.
- **2026-12-24: CP45 done (life and atmosphere), committed** (`718a60a`).
  - **Latest checks:** `npm run check` ✅ 179 + world coverage 100% · full e2e 303 passed, 67 skipped, 2 failed under load (both mobile WebKit timeouts in untouched CP43/CP14 specs; each passed 3/3 alone).
- **2026-12-24: CP44 done (Apartment 307 + the clue chain), committed** (`c72154d`).
  - **Latest checks:** `npm run check` ✅ 170 + world coverage 100% · full e2e ✅ 305 passed, 67 skipped, 0 failed.
  - **Owner review wanted:** the fiction of all six rooms, the stairwell and the roof (`content/world/spaces.ts`, `content/world/discoveries/*.ts`), the ending in 307, and the room windows (D70, D71, D73).
  - Built on a Linux cloud machine from CP44 on (D73); pushed to `main` after each checkpoint, as the owner asked.
- **2026-12-24: CP43 done (stairwell, floor picker, rooftop), committed.**
- **2026-12-24: CP42 done (rooms 203 + 905), committed** (`9fedfc0`).
- **2026-12-24: CP41 done (rooms 404 + 811), committed** (`cc5fd59`).
- **2026-12-24: CP40 done (discovery engine + notebook), committed** (`52f7882`).
- **2026-12-24: CP39 done (room framework + 602), committed** (`7c377f8`).
- **2026-12-24: CP38 done (ExploreRig orbit), committed** (`0c7f54d`).
- **2026-12-24: CP37 done (complete building, all sides), committed** (`58ab106`).

- **2026-12-24: new direction approved by the owner: immersive exploration** (`docs/07_IMMERSIVE_EXPLORATION_SPEC.md`).
  - Docs updated: CLAUDE.md, IMPLEMENTATION_PLAN (Stage 5b, CP37–CP48 → Gate G1b), the guide §7 note, D64, and risks R-X1…R-X6 and Q-X1/Q-X2.
  - **⏸ Waiting for the owner to approve the final 07 architecture and roadmap before any implementation.** First checkpoint after approval: **CP37 — Complete building, all sides.**

- **2026-12-24: CP12 done; G1 ⏳ pending owner review.** The owner instructed work to continue past G1 without stopping.
  - Since G1: CP14 (shell + route sync + simple view), CP19 (release lighting), CP20 (archive windows, partial), CP31 and CP32 (scene parts).
  - Also done: the CP20 archive-wide shot and side-list layout, and G1 polish passes 1–2 (neighbour, foreground street, window close-up).
  - **Latest checks:** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 247 passed, 47 skipped.
  - Polish pass 3 (hero room) done. **Next:** the hero reveal bake and frame AO (minor); otherwise wait for the owner's G1 review. Then the G1 polish items, if the owner requests them.
  - **Blocked on the owner:** Q-CP20, Q15, the hallway test, CP30 audio, CP33 Sentry, CP35/36 hosting, CP34 texts.

- **2026-12-23 (later): CP02 approved by the owner.** Q14 approved; BUILDING_SPEC approved incl. §5.4 and one hero-room dressing for MVP. Blender 5.3.1 and Git LFS 3.8.1 are installed, so **the 3D track (CP03–CP12) is unblocked. Next checkpoint: CP03 — Blender blockout and modular kit (scripted).** → CP03–CP11 done; **next: CP12.**
- **Overnight run (2026-12-23), owner asleep.** Completed: CP26, CP27, CP28, CP29, CP32 (DOM part), CP33 (partial). Earlier today: CP24, CP25, CP31 (DOM part), CP34 (drafts).
- **⛔ STOPPED: every remaining checkpoint is blocked on the owner or a missing tool/account.**
  - ~~CP03–CP12: spec approval + Blender + Git LFS~~ resolved (see above).
  - CP30 sound: licensed audio. CP35/CP36: hosting (Q19), domain, production DB.
  - CP33 rest: Sentry DSN, analytics choice (Q11). CP26 production sign-in: GitHub OAuth app or email provider (Q16).
  - Owner reviews: CP34 texts, D47 (sign-in approach), D49 (slot rules from the unapproved spec §5.3).
- **Verification (latest, all actually run):** `npm run check` ✅ 77 unit tests · `npm run test:integration` ✅ 70/70 · `npm run test:e2e` ✅ 215 passed, 22 skipped by design.
- **Next checkpoint:** CP03; CP35 once hosting is chosen.
- Local: `npm run db:up && npm run db:reset && npm run operator:add -- you@example.com && npm run dev`. Sign in at `/editor/sign-in`; the magic link is printed in the dev server log.

---

## CP65: Final QA (2026-12-26)

**Done:**
- Ran every gate on one tree (below). The only change is to the QA tooling.
- **A texture-memory fix:** `art/scripts/texmem.mjs` counted each room's high model on the low tier as well. It now uses the low model that the CC0 rooms have had since CP59, and it also counts the glimpse sets, of which the exterior shows one at a time. The corrected low-tier figure is the exterior plus the largest space (the stairwell): 7.0 MB compressed, 55.7 MB worst case at RGBA8, of 64 MB. The rooms are 10.7–14.8 MB worst case on low, and the glimpse sets 6.7–10.0 MB. Before the fix the script printed 92 MB, which was wrong.
- **Moment room size:** `payload.mjs` does not visit it (it is not a `/room/` page). From its files it is 2.62 MB plus a 0.54 MB lightmap on high, and 1.26 MB plus 0.08 MB on low. That is about 3.2 MB and 1.3 MB, within the room budgets of 4.0 MB and 1.6 MB, though not measured on the wire.

**Checks (actual):**
- `npm run check` ✅: lint, typecheck, Prettier, 243 unit tests, 21 content tests, world coverage 100%.
- `npm run test:integration` ✅: 70 of 70, on the disposable database.
- `npm run art:check` ✅ (242 slots, generated slots current) · `npm run art:check:rooms` ✅: 203 has 6 CC0 sets, 307 6, 404 7, 602 9, 811 7, 905 7 and the moment room 11; all 12 glimpse sets are within budget.
- `npm run build` ✅ (inside `test:e2e`).
- **Full e2e** (`npm run test:e2e`; desktop-chromium, mobile-chromium, mobile-webkit): **375 passed, 87 skipped, 0 failed** (12.7 min). The skips are the suite's own per-project skips, such as WebGL-only tests on phones and keyboard-only tests on desktop.
- `npm run art:payload`, wire bytes:

  | Space | High | Low |
  |---|---|---|
  | exterior | 4.64 MB of 5.00 | 1.70 MB of 2.50 |
  | rooms | 0.58–3.05 MB of 4.00 | 0.31–1.13 MB of 1.60 |

- FPS cannot be measured in headless SwiftShader; it has not been measured on a real phone.

**Stage 5d against the audit (docs/AUDIT.md):**
- **Done:** every window answers (CP58); the six rooms are rebuilt from CC0 models with their own PBR sets, realtime keys and low-tier models (CP59–CP61); a dressed set stands behind every glimpse window (CP61); the discoveries were reworked against the new assets (CP62); today's moment has a room with the moment as a page on its table (CP63); recorded CC0 sound with crossfades and panned one-shots (CP64).
- **Not done:**
  - the owner's per-room sign-off and listening checklist;
  - standpoints as in-scene markers (audit §4.6; still the DOM chip row);
  - a moment "type" (letter, photograph, recording), which would need a moderated field (D91);
  - the real outside drawn from inside, tried and rejected in D89.
- **Not claimed:** production readiness for moderation, release reliability, accessibility on real assistive technology, or mobile performance on real devices.

**Next:** none approved. Stage 5d is complete; the owner chooses the next stage.

---

## CP64: Sound and polish (2026-12-26)

**Done (D92):**
- **Recorded beds** for the six rooms, the stairwell, the roof and the moment room, mixed from seven CC0 OpenGameArt recordings (`docs/SOUND_LICENSES.md`):
  - rain on a window, a ticking clock, radio static, wind, far traffic, a room hum and crickets;
  - built by `art/scripts/fetch_sounds.py` and `make_sounds.py` (Blender's `aud` plus numpy);
  - each loops for 16–30 s and is 82–188 KB (AAC, 48 kbit/s, mono).
- **Playback (`src/features/sound/beds.ts`):**
  - a buffer loop from 0.5 s to 0.5 s + its loop length, so the encoder's priming silence is never in the loop (the decoded seam correlates at 0.95–1.00);
  - a 1.8 s fade-in against a 1.2 s fade-out, which is the crossfade between rooms;
  - a file is fetched only once sound is on, and decoded once per page;
  - the CP54 synth is the fallback if a file fails.
- **Spatial one-shots:** a sound picked in the 3D room pans toward the side it was tapped on (±0.6); from a DOM button it is centred. `roomWorld.picked` now carries the tap.
- **Polish:** the moment room's description folds behind "About this room" in 3D, like the story rooms (`art/review/cp64/`).
- **Unchanged:** sound is off by default with no autoplay; the choice stays on this device; every meaningful sound also has its words on screen.

**Files:**
- Art: `art/scripts/fetch_sounds.py`, `make_sounds.py`; `public/assets/sounds/`; `.gitignore` (the downloaded sources).
- Sound: `src/features/sound/beds.ts`, `beds.test.ts`, `sounds.manifest.json`, `sound.ts`.
- Scene and UI: `src/scene/interaction/roomWorld.ts`, `src/scene/interiors/RoomInteraction.tsx`, `src/features/explore/ThingsHere.tsx` (the pan); `src/app/(experience)/m/[cycleDate]/inside/page.tsx` (the fold).
- Tests and docs: `tests/e2e/room.spec.ts` (a bed loads only once sound is on, plus the WebKit race fix); `docs/SOUND_LICENSES.md`.

**Known:**
- **No one has listened to the beds yet.** The automated checks are levels, peaks and seam correlation. The owner should listen to each room with sound on before launch (audit gate: manual listening checklist).
- On iPhone, the silent switch mutes Web Audio; nothing can override that.
- Standpoints are still the DOM chip row, not in-scene markers (audit §4.6); left for after CP65.

**Checks:** `npm run check` ✅ (243 unit tests, world coverage 100%) · room, moment-room and discovery on all three projects: 82 passed, 22 skipped, 1 failed. The failure was a WebKit navigation race in `room.spec.ts:98`, not a sound failure; it was fixed and passed 6 of 6.

**Next:** CP65 — final QA.

---

## CP63: The moment room (2026-12-26)

**Done (D91):**
- **A room behind today's window** (`kit/roommoment.py`, `room-moment`): an ordinary room at night, with no story and no fiction label.
  - It holds 11 CC0 sets: a round table, a painted chair, an arm lamp, an armchair, a side table, a vase, a shelf of books, a framed photograph, a plant and a clock, plus a mug and curtains.
  - It stands at whichever slot is current: its stage has no fixed anchor, and `Building` resolves it to the current slot.
  - While you are inside, the hero window rig steps aside. Rain is still drawn outside its window.
- **The moment as an object:** a written page with a pencil, on the table by the window under the lamp (`interactive_moment`).
  - Its words are never in the scene. Picking the page, or pressing "The page on the table", unfolds today's moment in the DOM (`MomentPage`) and moves focus to its heading; the camera leans in.
  - The panel links back to the moment's own page, which keeps the responses and the report link.
- **Route:** `/m/<date>/inside`, linked as "Step inside the room" from today's moment page only.
  - It reads the moment on the server: an archived date redirects to its own page, and an unknown or unreleased date is not found. So nothing reaches the room before its release.
  - It works without WebGL and by keyboard. Four standpoints: inside the window, the table, the armchair and the doorway.
- **Types:** a visit's room is now `VisitRoom = RoomId | "moment"`, with `stageOf()` giving its stage. Every story-space list (floor picker, entrances, discoveries, room pages) is unchanged.
- **Gates:** `art:check:rooms` counts the moment room like the others; its one interactive node is the page. `rooms.mjs` can capture it (`moment`; `REVIEW_BASE` picks the server).

**Files:**
- Art: `art/scripts/kit/roommoment.py`, `art/blender/room-moment.blend` and `public/assets/models/room-moment*` (the room); `art/scripts/check_rooms.ts` (the page is exempt from discovery mapping); `art/scripts/rooms.mjs` (moment capture).
- Stage and scene: `content/world/stage.ts` (`MOMENT_STAGES`, `VisitRoom`, `stageOf`); `src/scene/interaction/visit.ts`, `flyThrough.ts`, `src/scene/camera/RoomCamera.tsx`, `CameraRig.tsx`, `src/scene/interiors/RoomHost.tsx` and `src/scene/building/Building.tsx` (the visit type, the current-slot anchor and the hero step-aside).
- Route and page: `src/experience/machine.ts` (`insideMoment`) and `ExperienceShell.tsx` (the route and the wanted room); `src/app/(experience)/m/[cycleDate]/inside/page.tsx`; `src/features/reader/MomentPage.tsx` and `.module.css`; `MomentReader.tsx` (the link).
- Tests and licences: `machine.test.ts`, `flyThrough.test.ts`, `tests/e2e/moment-room.spec.ts`, `art/textures/LICENSES.md` (the reused models noted).

**Review:** `art/review/cp63/`: Cycles references (`moment-blender-*`) and browser captures, desktop and portrait, of all four standpoints. Draw calls are 34–58 at 1280×720 and 34–50 in portrait; triangles are 17k–48k. FPS cannot be measured in headless SwiftShader. The models are 2.55 MB (high) and 1.23 MB (low).

**Known:**
- The framed photograph is dim: the room's light is at the table.
- One object type for every moment (a page); moments are text and carry no type. A letter, photograph or recording by type would need a moderated field (open question, D91).

**Checks:** `npm run check` ✅ (243 unit tests, world coverage 100%) · `art:check:rooms` ✅ · e2e: moment-room, release, a11y, smoke and room on all three projects, 138 passed, 30 skipped, 0 failed; moment-room, room, glimpses and entrances, 47 passed, 28 skipped, 0 failed.

**Next:** CP64 — sound and polish.

---

## CP62: Discoveries against the new assets (2026-12-26)

**Done:**
- **Three CC0 pieces are now things to look at** (`inspect`, in the 07 §4 mix):
  - 602: the print over the bed (`interactive_print`): a plain print that came with the frame, with a pencilled note on the back from Ward 6;
  - 811: the depot clock (`interactive_depot_clock`; renamed because 404 already has `interactive_wall_clock`): stopped, labelled "Last collection 03:17";
  - 905: the older set on the bookcase (`interactive_old_set`): "First heard it on this one".
- **Texts checked against what the rooms now show.** 307's chairs now stand "one either side of a small table"; 203's camera, 307's sheets and 905's set still match.
- **The 3D 307 chain test** walks the whole chain in simple view, then loads 307 with the scene on. Before, a click on the software-rendered 3D stairwell was lost under full-suite load. It now passes in the full run.
- All fiction is still labelled; there is still no gamification.

**Files:** `content/world/discoveries/602.ts`, `811.ts`, `905.ts`, `307.ts`; `art/scripts/kit/room602.py`, `room811.py`, `room905.py` (the nodes); `tests/e2e/discovery.spec.ts`.

**Note:** the three nodes were built into the GLBs during CP61's rebuild of those rooms (one bake each instead of two), so the CP61 commit carries them.

**Checks:** see CP61 (one tree).

**Next:** CP63 — the moment room.

---

## CP61: 203, 905 and 307 to the bar; glimpse sets (2026-12-26)

**Done (D89, D90):**
- **203, the photograph room:** a CC0 stool, two chemical jugs, steel shelves, and the CC0 camera on its tripod (`interactive_camera`).
- **905, the radio room:** a CC0 school chair, a toolbox, a wall lamp, an older radio set, the clock and a box.
- **307, the room with the light:** a real sofa, cushions, a dresser and boxes under the dust sheets, two painted kitchen chairs (`interactive_two_chairs`) and the clock.
  - A sheet now starts above the tallest thing under it: the first build had the cushions poking through.
- Each room has a realtime key.
- **No text or brand marks in CC0 textures:** `kit/cc0clean.py` paints them out at import:
  - the camera maker's engraving, lens ring and a name on the strap;
  - the radio's label plates;
  - the kettle's dial word;
  - the suitcase's travel stickers.
- **The glimpse sets (D90):** 12 shallow rooms behind the glimpse windows, built and baked together and shipped one GLB each (`split_glimpses.mjs`). `GlimpseSet.tsx` shows one at its window while the glimpse is open, hides that window's pane, and frees the GLB when the glimpse closes; hovering starts the load.
  - A first single-file build was 6.0 MB, then 4.6 MB; it was rejected.
- **Glimpse texts:** five that described people who are not shown now describe what is there (D90); the plants text matches its set.
- **Correction to CP60:** its entry said 602 was rebuilt with the plain print. That rebuild actually happened here, in CP61.
- `place()` frees the node's name first, so a node never gets Blender's ".001".

**Files:**
- `art/scripts/kit/room203.py`, `room905.py`, `room307.py`, `assets.py`, `cc0clean.py` (new), `glimpse_props.py`, `glimpse_sets.py`, `glimpse_sets2.py`, `roomglimpses.py` (all new);
- `art/scripts/build_room.py` (per-room `LM_SIZE` / `ALBEDO_SIZE`), `optimize.mjs` (`KEEP`, `glimpse-*`), `split_glimpses.mjs`, `glimpses.mjs` (new), `check_rooms.ts`, `fetch_cc0.py`;
- `art/models/cc0/*` (16 more models), `art/textures/LICENSES.md`;
- `src/scene/building/GlimpseSet.tsx`, `glimpseScene.ts` (+ test), `Building.tsx`, `WindowEntrances.tsx`, `src/scene/assets.ts`, the manifest;
- `content/world/glimpses.ts`; `tests/e2e/glimpses.spec.ts`; `package.json` (`art:glimpses`).

**Sizes:**

| Room | High | Low | Lightmap |
| ---- | ---- | --- | -------- |
| 203 | 1.93 MB | 1.03 MB | 0.61 MB |
| 905 | 2.23 MB | 1.13 MB | 0.51 MB |
| 307 | 1.96 MB | 0.96 MB | 0.50 MB |

Glimpse sets: 0.37–1.61 MB each (low 0.21–0.86 MB), plus one shared 0.77 MB lightmap.

**Screenshots** (`art/review/cp61/`): every standpoint of 203, 905 and 307 (desktop and portrait, high), all 12 glimpses at the glass (`glimpse-00`…`11`), and the Cycles references.

**§15 review:**
- The three rooms read as real rooms ✅. Each glimpse shows its set behind real glass ✅; the pencil window's mist and drawing read.
- Draw calls: 36–194 per frame in the rooms, 41–105 in the glimpses; triangles drawn 9.6k–66k (SwiftShader, high). FPS cannot be measured here.
- ⚠️ The piano glimpse is dark; its sheet music does not read at the glass.

**Checks:**
- `npm run check` exit 0: 239 unit tests, world coverage 100%.
- `art:check:rooms` ✅: every room 6–9 CC0 sets; 12 glimpse sets within budget.
- Glimpses, room, discovery and entrances specs, all three projects (7.3 min): 84 passed, 30 skipped, 0 failed.

**Next:** CP62.

---

## CP60: Rooms 404 and 811 to the same bar (2026-12-25)

**Done (D89):**
- **404, the tea living room:**
  - CC0 armchairs, with her cardigan re-draped by cloth over the arm of hers (still `interactive_her_armchair`);
  - his side table with a vase, a framed landscape over it, and the plant by the door;
  - the realtime key.
- **811, the study with letters:**
  - CC0 pieces: the desk chair, the cabinet under the map, two archive boxes, the depot's wall clock, a factory pendant (off), a basket of letters and a plant on the sill;
  - the typewriter is now modelled properly (`kit/typewriter.py`: 41 round keys in four stepped rows, carriage, roller, knobs, return lever, bail, the sheet);
  - the realtime key.
- **`place(swap=…)`:** the 602 print's CC0 artwork carried brand-like text ("Ray Homes"), which the licence rules forbid. It is now a plain print, and 602 is rebuilt with it.
- All discoveries and their nodes in both rooms are unchanged.

**Files:** `art/scripts/kit/room404.py`, `room811.py`, `typewriter.py` (new), `assets.py`, `fetch_cc0.py`; `art/models/cc0/*` (11 more models); `art/textures/LICENSES.md`; `public/assets/models/room-404*`, `room-811*`, their lightmaps; `src/scene/assets.manifest.json`; docs.

**Blender assets:** `art/blender/room-404-living-room.blend`, `room-811-study.blend` rebuilt by `npm run art:room`.

**Sizes:**

| Room | High | Low |
| ---- | ---- | --- |
| 404 | 2.65 MB | 1.42 MB |
| 811 | 2.78 MB | 1.41 MB |

811 needed three builds: more decimation, then dropping its encyclopedias, to bring the low model within 1.5 MB.

**Screenshots** (`art/review/cp60/`): every standpoint of both rooms, desktop and portrait (high tier), and the Cycles references (`*-blender-*`).

**§15 review:**
- Both rooms read as real rooms ✅: the 404 armchairs have carved frames and upholstery, and 811's typewriter is recognisable at the desk standpoint.
- Draw calls 38–89 per frame; triangles drawn 13k–52k (SwiftShader, high). FPS cannot be measured here.
- ⚠️ Still procedural: 404's tea table, sideboard and standard lamp, and 811's paper stacks and banker's lamp. These are story objects kept from CP52–CP54.

**Checks:** `npm run check` exit 0 (237 unit tests, world coverage 100%). `art:check:rooms` ✅. `room` + `discovery` specs (desktop-chromium, 6.0 min): 28 passed, 2 skipped, 1 failed: the 3D 307 chain (known, load-sensitive; it passed alone after CP59).

**Next:** CP61 — 203, 905 and 307 to the same bar, and a dressing set behind each glimpse window.

---

## CP59: The sleepless bedroom, 602, to the new bar (2026-12-25)

**Done (D89):**
- **Sourced models.** `art/scripts/fetch_cc0.py` now also downloads CC0 models from Poly Haven (glTF, 1K) into `art/models/cc0/` (Git LFS for their `.bin` and images). `art/scripts/kit/assets.py` `place()` imports one into the room build, sizes it to real dimensions and places it, optionally decimating it, dropping a picture's glass, or splitting an interactive model per material.
- **602 rebuilt.** CC0 models now: the painted wardrobe, the desk, the architect's lamp (the interactive lamp; its bulb glows and carries the practical light), the shelf with her paperbacks on three boards, the encyclopedias, the print over the bed, the plant on the sill and the ceiling fan (it still turns). Hand-modelled story objects stay: the bed and its cloth, the clock at 03:16, the phone, the diary and the 14 sticky notes. All 12 discoveries and their nodes are unchanged.
- **PBR sets.** A CC0 model keeps its own base colour, normal and ORM textures; only its light is baked. Normal maps are no longer left at strength 0 after the bake.
- **Two models per rebuilt room:** high (2.8 MB) and low (1.4 MB: half-size textures, no normal maps), `rooms[id].modelLow` in the manifest; the low tier loads it.
- **Realtime key light** from the room root's `key_light` extra (the night through the window; high tier), next to the lamp's practical light.
- **Quality gates** in `art:check:rooms` for a rebuilt room: ≥ 6 CC0 materials with all three textures, no normal maps in the low model, byte limits. `art:payload` budgets raised to 4 MB / 1.6 MB a room (D87 Q4).
- **Tried and rejected:** drawing the real building while inside. Neighbouring bays' brick and glass stand inside the room (a room is wider than its bay). Kept the CP55 views; noted in D89.

**Files:** `art/scripts/fetch_cc0.py`, `kit/assets.py` (new), `kit/room602.py`, `kit/bake.py`, `build_room.py`, `optimize.mjs`, `check_rooms.ts`, `payload.mjs`; `art/models/cc0/*` (8 models); `art/textures/LICENSES.md`; `src/scene/assets.ts`, `assets.manifest.json`; `src/scene/interiors/RoomHost.tsx`, `roomSetup.ts`, `nodeStates.test.ts`; `public/assets/models/room-602*.glb`, its lightmaps; `tests/e2e/room.spec.ts` (accepts the low model's name); `.gitattributes`, `.prettierignore`; docs (D89).

**Blender assets:** `art/blender/room-602-bedroom.blend` rebuilt by `npm run art:room 602`.

**Screenshots** (`art/review/cp59/`): every standpoint, desktop and portrait (high tier), and the Cycles references (`602-blender-*`, rendered before the lamp was turned and the shelf filled).

**§15 review:**
- Reads as a real bedroom ✅. The wardrobe, shelf, desk and lamp have real wood grain, worn paint and normal detail. No floating or clipping objects in the five standpoints ✅. The view out is the CP55 neighbours ✅.
- Draw calls (SwiftShader, 1280×720, high): 38–77 per frame; 16k–56k triangles drawn. FPS cannot be measured here (software rendering); real devices remain Q15.
- ⚠️ Still procedural: the pillows (boxy), the hoodie on the chair (low-poly cloth) and the chair. The UI covers the left third (CP64 folds it).
- Sound: moved to CP64 (recorded CC0, D87 Q5).

**Checks:** `npm run check` exit 0 (237 unit tests, world coverage 100%). `art:check:rooms` ✅ 8 rooms, quality gates passed for 602 (9 CC0 sets). e2e `room`, `entrances`, `lab-tiers` and `discovery` specs (all projects, 10.7 min): 74 passed, 32 skipped, 5 failed on desktop-chromium:
- one real: the model-name regex in `room.spec` did not accept `room-602-low` (fixed);
- four ✅ alone with the same build: the 3D 307 chain, the fly-in to 404, the stairwell DOM twin and reduced-motion entry. These are load timeouts (the CC0 room is heavier to decode under software rendering).

**Next:** CP60 — Rooms 404 and 811 to the same bar, and glimpse dressing (D88 gap).

---

## CP58: Window interaction (2026-12-25)

**Done (D88):**
- **Every window answers.** A window registry (`content/world/windows.ts`) gives all 242 windows a role: today's window (opens the reader), archived windows (the archive), the six authored rooms (entered through the window, as in CP50), 12 glimpse windows (tier B), and plain windows (tier C: a glint and a line in the hint).
- **One picker** for all of them (`scene/building/WindowEntrances.tsx`, replacing `RoomEntrances`), from the GLB's `WIN_*` locators, never hard-coded positions; the hit planes are never drawn.
- **Glimpses:** the camera comes up to the glass of a lit window and holds, with a short fiction text (`content/world/glimpses.ts`); Escape or "Step back" returns it to the orbit facing that window. Keyboard and no-WebGL route: "Through other windows" in the home directory.
- **Hover:** the hint names the window; the window glints (shader `uHover`); the page text clears during a glimpse.
- **Featured window:** its curtains breathe slightly (none with reduced motion).
- **Capture tool:** `npm run art:windows -- art/review/cp58` (lab server).

**Files:** `content/world/windows.ts`, `glimpses.ts` (+ test); `src/scene/building/WindowEntrances.tsx` (was `RoomEntrances.tsx`), `GlimpseDirector.tsx`, `Building.tsx`, `Windows.tsx`, `windowInstances.ts`, `HeroWindow.tsx`; `src/scene/interaction/entrances.ts` (+ test), `glimpse.ts` (+ test); `src/scene/timelines/glimpse.ts`; `src/scene/camera/CameraRig.tsx`; `src/scene/materials/interiorMapping.ts`, `windowLight.ts` (+ test); `src/features/explore/ExploreControls.tsx`, `Glimpse.tsx`, `Glimpse.module.css`; `src/experience/ExperienceShell.tsx`; `src/app/(experience)/layout.tsx`, `page.tsx`, `page.module.css`; `tests/e2e/entrances.spec.ts`, `glimpses.spec.ts`; `art/scripts/windows.mjs`, `package.json`.

**Blender assets:** none in this checkpoint.

**Screenshots** (`art/review/cp58/`): the overview; hovering a plain dark window, a plain lit one, the cat's glimpse window and 404's window (each with its hint); the glint on a dark window; the camera at the cat's glass with the panel; back on the orbit.

**§15 review:**
- The hint and the glint answer every window ✅; the glint stays subtle (a dark window brightens from 16 to 27 mean in an 60 px crop) ✅.
- The glimpse flight reaches the glass without clipping, and the return lands on the orbit facing the window ✅.
- ❌ What is behind a glimpse's glass is the generic atlas room, not the scene its words describe (no cat, no chessboard). Planned: a Blender dressing set per glimpse window (CP60–CP61).
- Draw calls (SwiftShader, 1280×720): exterior 62–105 per frame, at a glimpse 30–62; the 243 hit planes add none. FPS cannot be measured here: headless Chromium renders in software even on the Mac's GPU (2–5 FPS); real devices remain Q15.

**Checks:** `npm run check` exit 0 (lint, typecheck, format, 235 unit tests, world coverage 100%, 21 tests). `entrances.spec` + `glimpses.spec` on all projects: 10 passed, 8 skipped. Full e2e (12.2 min): 363 passed, 83 skipped, 1 failed: the 3D 307 chain (`discovery.spec`), the same lost click on the stairwell door as before CP58; rerun alone ✅ (1.2 min).

**Next:** CP59 — The sleepless bedroom (602) to the new bar (docs/AUDIT.md §4.2): sourced + modelled assets, PBR texture sets, realtime lamps, the real outside view, its sound. (The sign-off gate was waived by the owner on 2026-12-25: continue through CP65 without stopping.)

---

## CP57: Audit for the master brief (2026-12-25)

**Done:** inspected the repository, the shipped room GLBs (triangles, nodes, materials, images per GLB), the Blender scripts and what each actually produces, the browser captures of every room (`art/review/cp56/browser/`) against the Cycles references (`art/review/cp51/`), the window picking, the entry, the view out, sound and the daily release. Written up in `docs/AUDIT.md`: what exists, what is missing, why the previous rooms fail (7 causes), the proposed architecture (window registry with tiers, sourced + modelled Blender rooms with PBR sets and realtime lamps, the real exterior through the window, the moment as an object in a moment room, CC0 recorded sound, a minimal UI), the sequence CP58–CP65 with gates, invariant conflicts and owner questions.

**Files:** `docs/AUDIT.md` (new), `docs/09_MASTER_BRIEF.md` (the brief, word for word), `docs/CHECKPOINT.md`, `docs/TECHNICAL_DECISIONS.md` (D87), `docs/IMPLEMENTATION_PLAN.md` (Stage 5d), `docs/CONTINUE_PROMPT.md`.

**Decision:** the owner approved the audit in full ("i give you my full approval"), with its recommended answers to Q1–Q6 (D87).

**Checks:** docs only; no code changed. Measured: room GLBs have 16.7k–39.4k triangles, 43–124 nodes and 1 image each; 242 window slots, 216 story-eligible, 7 enterable.

**Next:** CP58 — Window interaction (registry, tiers, every window responds, featured-window treatment).

---

## CP56: Final QA (2026-12-25)

**Done:**
- **Every room in the browser** (`art/review/cp56/browser/`, desktop and portrait, every standpoint, high tier) beside its Blender reference render (`art/review/cp51`–`cp55`; review images from CP51 on are JPEG, to keep the repository small). What the comparison found and fixed: grain and coloured blocks on dim walls (D86: a lightmap filter and UASTC lightmaps), 404's calendar and 905's station cards baking black (a quad wound toward its wall; `Builder.panel` is now two-sided), the sky showing round every door (a hallway behind it), dark corners on architraves, 307's dust sheets sliding off, the roof's box plants.
- **New tests:** a room loads only its own interior and + / − zoom without errors (`room.spec`); after a night in 307, 602 and 404 change (`discovery.spec`); 203's trays are a thing to notice (every `interactive_*` node is used).

### Brief §13: acceptance criteria (CP56)

| # | Criterion | Evidence |
|---|---|---|
| 1 | Every existing room can be entered independently | Each of 602, 404, 811, 203, 905, the stairwell and the roof has its own URL and DOM twin (`room.spec`: "Apartment 602 is labelled fiction…", "rooms 404, 811, 203 and 905…", "the stairwell and the roof…"); in 3D "a direct link enters the room" |
| 2 | Every room has an exterior window or entrance | Each room's window locator in `content/world/stage.ts`; `entrances.spec` "the directory warms a room's window"; the stairwell and the roof through the stairs and the floor picker |
| 3 | Clicking a window takes you into its interior | `entrances.spec` "pointing at a window names it; clicking it flies in through the window" (CP50) |
| 4 | Every interior looks like a real furnished room | Blender reference renders (`art/review/cp51`–`cp55`) and browser captures of every standpoint (`art/review/cp56/browser`) |
| 5 | Each room has a distinct identity | Palettes and light per room (D83): 602 cool blue night, 404 warm lamp and tea, 811 green banker's lamp, 203 safelight red, 905 amber dial, 307 one warm lamp in dust |
| 6 | Each room has its own narrative | `content/world/spaces.ts`, `content/world/discoveries/*.ts` (fiction, labelled) |
| 7 | Multiple interactive objects per room | Content test: 6–14 things per room, each on its own `interactive_*` node, checked against the GLB by `npm run art:check:rooms` |
| 8 | Inspect, read, open, toggle, listen | Kinds `look`, `inspect`, `read`, `toggle`, `open`, `listen`, `link` (D84); e2e for drawers, the lamp, the radio's voice |
| 9 | Meaningful discoveries and easter eggs per room | Hidden things revealed by others (602 drawer → ID card, 811 magnifier → compartment, 203 enlarger → print, 404 bookcase → letter) |
| 10 | Some discoveries connect rooms | The 307 chain (905 → 404 → key tag; 811 → stairwell), the pencil window in five rooms, Ward 6 across 602/404/203; `discovery.spec` "905's voice and 404's calendar…", "after a night in 307…" |
| 11 | 307 can be unlocked through exploration | `discovery.spec` "completes from the first print to the note in 307", "the 307 chain ends inside the 3D room 307" |
| 12 | Discoveries persist | `discovery.spec` "…and it survives a reload"; device progress (`src/world/progress.ts`) |
| 13 | Return to the exterior freely | "enter, move between standpoints, Escape leaves", "browser back leaves the room"; Back to the building in every room |
| 14 | Natural, polished camera transitions | The fly-through entry and exit (CP50), the eased look, the lean toward an opened thing, zoom; reduced motion fades instead |
| 15 | Mobile exploration | `room.spec` "on a phone (CP47)", every discovery spec on Pixel 7 and iPhone 15 |
| 16 | Not every interior loaded at once | One room in memory (CP39); `room.spec` "a room loads only its own interior…"; texture memory and payload tables below |

**Payload (wire, `npm run art:payload`):** high exterior 4.65 MB of 5.00; rooms 0.58–1.13 MB of 1.50 (404 the largest). Low exterior 1.71 MB of 2.50; rooms 0.31–0.66 MB of 0.80. **Texture memory (`npm run art:texmem`):** low exterior plus the largest room 7.0 MB compressed, 55.7 MB worst case, of 64 MB.

**Known issues:** the 3D 307 chain spec can time out under full-suite load (it passed alone, 2.5 min, and in the rerun); the stairwell and the roof keep box-kit geometry in real materials (D85); room captures under a software renderer run on a steady clock, so they show the end of each glide only when the frame rate allows.

**Next:** owner review of the rooms and the fiction; then the items still blocked on the owner in "Current status" (hosting, the analytics choice, production sign-in). The rooms no longer wait on licensed audio: their sound is synthesised (D84).

---

## CP55: Atmosphere and polish (2026-12-25)

**Done (D85):**
- **The view out of the window:** near neighbours across the courtyard and the street (`art/scripts/build_views.py`, `npm run art:views`; `scene/environment/Views.tsx`), shown only while inside a room. The distant city stays behind them.
- **Stairwell and roof:** real materials by name (plaster, concrete, brick, wood, carpet), a colour atlas and the bake's scale, like the rooms.
- **Atmosphere:** each space has its own quiet synthesised bed (CP54's sound), off until the visitor turns sound on.
- **Polish from the Blender reference renders:** a hallway behind every door (jambs, a far wall, a floor), so the gaps round a door show the lit hall and never the sky; door architraves without dark overlapping corners; 307's dust sheets pinned to the tops of the furniture they cover (they slid off in a longer drop) and hanging down its sides; the roof's crates and buckets planted with leaves instead of green boxes; the photo texture code split from `kit/materials.py` into `kit/photo.py`.

**Checks:** one test run covers CP51–CP55; see "Current status".

---

## CP54: Discovery system (2026-12-25)

**Done (D84):**
- **Engine:** `open` and `listen` kinds; `locked` things (listed, saying what stops them, not recorded until their condition holds); the `visited` condition and first visits in device progress; the notebook names the rooms you have been in and the rooms you have opened (no counts).
- **Content (fiction):** 811's drawer with no pull (locked until the magnifier) holds the dial setting for 905; 905's voice plays its numbers when sound is on, its words always written; 404 gains its bookcase, Grace's unfinished letter from Ward 6, a radio and a note under the table; 811 a typewriter with the letter he could not finish; 203 an album whose newest page shows the key on the tea table, and a contact sheet holding 602's pier photograph; a pencil window with one lit pane recurs in four rooms and is drawn on 307's sill; 602 and 404 change once you have been in 307.
- **307 rebuilt** as a real room: dust sheets dropped as cloth over the furniture, the clean path, two chairs facing the courtyard, the lamp on its timer, the recorder with its transmitter, the visitors' book and the note.
- **Sound:** synthesised in the browser, off by default, one control ("Sound off / Sound on") kept on the device.

---

## CP53: Rooms 203 and 905 (2026-12-25)

**Done:** the memory room (203: a darkroom with a cupboarded bench, trays with their chemistry, an enlarger with bellows, the safelight, prints of the building's windows pegged on two lines, a camera on a tripod, binders, the album, a blackout blind) and the radio room (905: the set with its dial, valves and knobs, headphones, the logbook and notepad, station cards, the aerial wire from the window, a narrow bed with a blanket dropped as cloth, manuals) in the real-rooms kit (`kit/darkroom.py`). Discoveries moved to `interactive_*` nodes; tonight's echo print is `interactive_new_print`.

---

## CP52: Rooms 404 and 811 (2026-12-25)

**Done:** the tea living room (404: two upholstered armchairs, her cardigan dropped as cloth over an arm, the tea table with cups, saucers and the cosy, the lit standard lamp, the sideboard with its drawer and key, the wall clock that ticks, the calendar with the 17th ringed, a bookcase, a picture, an aspidistra) and the study (811: the desk with its pedestal and a drawer with no pull, the banker's lamp, bundles of letters with red bands, the ledger, the magnifier, a typewriter, the pigeonhole case, the district map and pins, his bag and cap on the hook, paper stacks and loose sheets, a venetian blind) in the kit (`kit/living.py`, `kit/study.py`).

---

## CP51: The reference room, 602 (2026-12-25)

**Done (D83):**
- **The kit** (`art/scripts/kit/`: `furniture.py`, `cloth.py`, `props.py`, `realshell.py`, `materials.py`, `albedo.py`, `preview.py`), `shared_assets.blend` (`npm run art:shared`), per-room files (`room-602-bedroom.blend` …), collections Environment / Props / Interactive / Lights, `interactive_*` names checked by `npm run art:check:rooms`.
- **CC0 photo textures** from Poly Haven (`art/scripts/fetch_cc0.py`, listed in `art/textures/LICENSES.md`), baked with the procedural ones into a 2048² colour atlas on the lightmap UV.
- **602 rebuilt:** an unmade bed with the duvet dropped as cloth, pillows, a nightstand with a drawer (modelled open, closed at runtime) holding her hospital ID card, the clock at 03:16, the phone and its cable to the socket, a glass of water, books, the desk with the sleep diary, lamp, mug, books and photograph, the chair with a hoodie over its back, the sticky notes, a wardrobe, slippers, the rug, curtains on a rod, the radiator, switch and socket, the door with a light under it, the ceiling fan, a plant leaning to the glass.
- **Light:** the bake's lights inside the glass; the runtime now lights real rooms at the bake's recorded scale (the old rooms ignored it and read darker than Blender).
- **Camera:** 55° instead of 62°; opening a thing leans the camera toward it and narrows the view; pinch, wheel and + / − zoom; the hovered thing warms a little.
- **Blender reference renders** from every standpoint (`art/review/cp51/602-blender-*.jpg`) beside browser captures (`art/review/cp51/browser/`).

---

## CP50: Exterior to interior (2026-12-25)

**Done (D82):**
- **Clickable windows:** every enterable apartment's window and the stairwell's door can be pointed at in the building; the window warms (`pointed` state) and the hint line names the room; a click enters it. Drags still orbit.
- **Room directory:** hovering or focusing a room in "Inside the building" warms its window.
- **Through the window:** the camera flies to the window, the casements open, and it carries on through the opening into the room's new "Inside the window" standpoint, with no fade; leaving plays it backwards. The stairs and reduced motion keep the fades.
- **Quieter room screen:** inside the 3D room the description and "Things here" fold behind buttons; simple view unchanged.
- **Tests:** unit (`entrances`, `flyThrough`: the path joins without a jump and crosses the window plane inside the opening; casements open before the glass); e2e `entrances.spec.ts` (the directory warms a window; pointing names it; clicking flies in with no fade and leaving returns; a drag does not enter); the room and discovery specs use a helper that opens the folded list (`tests/e2e/things.ts`).

**Screenshots:** `art/review/cp50/`: the warmed window, frames of the flight into 602 (the facade, the open casement, inside), and leaving.

**§15:** the entry reads as going in through the window, not a cut ✅. The room itself is still the old box room (dark, sparse): that is CP51.

**Checks (actually run):** `npm run check` exit 0: lint, typecheck, 204 unit tests and the world coverage gate (16 tests). Full Playwright suite (all projects): 339 passed, 79 skipped, 2 failed; both failures were the 203 enlarger test on mobile-chromium and mobile-webkit, where the reveal helper (30 s) gave up while one press was still opening the folded list; its budget is now 90 s, and the test passed 6 of 6 (3 repeats on each phone project). `entrances.spec` 3 of 3 on desktop. Visual review of the fly-through frames in `art/review/cp50/`.

**Next:** CP51 — The reference room (602).

---

## CP49: Real rooms, audit and plan (2026-12-25)

**Done:**
- The owner's brief saved word for word as `docs/08_REAL_ROOMS_BRIEF.md`, with their mood reference (`docs/art/references/room-mood-reference.jpg`).
- `docs/ROOMS_AUDIT_AND_PLAN.md`: what exists against each point of the brief, the seven reasons the rooms read as miniatures, the architecture (art pipeline, runtime, content, UI), the deepened 307 chain, sound, each room's identity, and CP50–CP56 with how each is verified.
- `IMPLEMENTATION_PLAN.md` Stage 5c; D80.

- **Brief §15 (Blender-first pipeline, added by the owner at 08:19 UTC)** folded into the brief, the plan (§3.1a) and D81: one `.blend` per room plus `shared_assets.blend`, collections, `interactive_*` names checked by `art:check`, baked PBR textures, LODs over 40k triangles, Blender reference renders compared with the browser.

**Defaults taken (easy to change):** the five rooms keep their numbers and stories; the chain is deepened, not replaced; sound is synthesised in the browser; "Things here" folds away while the 3D room shows; a room's name shows on hover in the hint line, not on the facade.

**Checks:** docs only; `npm run format:check` run before the commit.

**Next:** CP50 — Exterior to interior.

---

## CP19 (continued): the previous window cools gradually; Lighthouse (2026-12-24)

**Done:**
- **Cooling (D79):** at the release, the previous window dims from its current light to archived over 2.5 s, and its sheer closes, while the new window is still dark. Reduced motion: archived at once. A new visual state `cooling` with one shared uniform; `coolAt` is pure and tested (smooth, monotonic, reduced motion).
- **Lab:** `?cooling=<slot>&cool=<0..1>` for review. Captures: `art/review/cp19/cooling-0.png`, `cooling-0.5.png`, `cooling-1.png`, and `cooling-current-before.png` (the same window as `current`).
- **Lighthouse 13.9.1** on the production build (`docs/art/PERFORMANCE.md`): without WebGL, `/`, `/room/602` and `/archive` score 99–100 for performance and 100 for accessibility, best practices and SEO. The moment page's LCP is 3.6 s in Lighthouse's simulation but 2.3 s with real throttling. With WebGL on SwiftShader the CPU draws the scene, so its TBT says nothing about phones.

**§15:** the cooling reads as a light being turned down behind a closing curtain, not a cut ✅. Not watched across a real 03:17 boundary (the staging dry run, CP35).

**Not done:** CP20's floor-band stepping on mobile stays open: on a portrait screen the archive list and its 82 % scrim cover the building, so stepping the camera behind them shows nothing. It needs the archive layout decision first (Q-CP20, pending the owner's G1 review).

**Checks (actually run):** `npm run check` ✅ 197 unit tests + world coverage 100% · full e2e ✅ 338 passed, 73 skipped, 0 failed (14.8 min).

**Next:** the remaining items are the owner's (reviews, devices, accounts, audio, hosting); see `CONTINUE_PROMPT.md`.

---

## CP33 (continued): analytics wiring; launch docs drafted (2026-12-24)

**Done:**
- **Events wired (D78):** the reader (`window_opened`, `reader_completed`), responses (`response_revealed`, `response_sent`), submissions (`submission_sent`), reports (`report_sent`), and the scene beacons (`quality_tier`, `fps_bucket`, `webgl_context_lost`). The transport still drops everything until Q11; one call installs a provider.
- **FPS sample:** `scene/quality/fpsSample.ts` (pure, 3 unit tests), fed by the performance guard's frame loop; the shell sends the bucket.
- **Tests:** `src/shared/analytics/TrackOnView.test.tsx` (once per mount, a new event once more, the reader's end marker, vocabulary still enforced) and the response list sends one aggregate event with no text.
- **Launch docs drafted (CP35/CP36 prep, no hosting needed):** `docs/ops/ENVIRONMENT.md` (variables, environments, the hosting requirements found so far), `RELEASE_RUNBOOK.md` (the guard, the checks around 03:17 UTC, what to do when something goes wrong), `TAKEDOWN.md`, and `ACCEPTANCE.md` (the 01 §9 and PDF §15 checklists, with today's local evidence and what is still needed per item). All are marked drafts until CP35 confirms them on the real host.

**Not done:** a transport (Q11), Sentry (DSN), the uptime monitor (hosting).

**Checks (actually run):** `npm run check` ✅ 195 unit tests + world coverage 100% · full e2e ✅ 338 passed, 73 skipped, 0 failed (15.0 min).

**Next:** CP32's Lighthouse run on the exploration routes; then the remaining G1 polish (the hero window's frame and reveals).

---

## CP48: Performance and accessibility pass → Gate G1b (2026-12-24)

**Done:**
- **Budgets measured (07 §10), all within** (tables in `docs/art/G1B_REVIEW.md`):
  - payload on the wire, `npm run art:payload` (new): high exterior 4.52 MB of 5, low 1.58 of 2.5; rooms 0.18–0.25 MB on high, 0.07–0.14 MB on low;
  - geometry: exterior 64.7k–70.9k triangles and 37–88 draw calls across tiers; rooms ≤ 9.9k triangles and ≤ 33 calls;
  - texture memory, `npm run art:texmem` (new, estimated from the files): low exterior plus the largest room 4.3 MB compressed, 34.3 MB worst case (budget 64).
- **Hosting requirement found (R-X7):** without HTTP compression the high exterior is 5.7 MB, over budget.
- **Accessibility:** `tests/e2e/a11y-world.spec.ts`: axe on all eight spaces, with a discovery open and with the notebook open (no violations), and the whole 307 chain by keyboard alone. Reading order checked in the accessibility tree.
- **Fixed (CP47 finding):** the stairwell's floor picker folds behind a "Floors" button on a narrow portrait screen (`aria-expanded`). e2e helper `tests/e2e/floors.ts`; new phone test.
- **Gate G1b review doc:** `docs/art/G1B_REVIEW.md` (what to review, budgets, the screen reader steps for the owner, the §15 checklist).

**Screenshots:** `art/review/cp48/`: the stairwell at every standpoint, desktop and portrait (portrait shows the folded "Floors" button).

**Not verified:** a real screen reader and real devices (the owner's; steps in the review doc).

**Checks (actually run):** `npm run check` ✅ 188 unit tests + world coverage 100% · `npm run test:integration` ✅ 70/70 · the new and changed specs (room, discovery, a11y-world) on all three projects ✅ 85 passed, 20 skipped · full e2e ✅ 338 passed, 73 skipped, 0 failed (13.5 min).

**Next:** Gate G1b waits for the owner. Meanwhile: CP33 analytics wiring, CP20 floor-band stepping on mobile, the hero window polish.

---

## CP47: Mobile exploration pass (2026-12-24)

**Done:**
- **Portrait framing:** the room camera widens to at least 56° across in portrait (84° on a 390×844 phone; it was 72° vertical, about 37° across), and the view is lifted by 16 % of the height so the room shows above the text (D76).
- **Touch:** the room's hint says "drag" and "tap" on touch screens; e2e taps a standpoint on a phone (Pixel 7 profile, WebGL) and checks the controls stay on screen.
- **Low room variants:** a half-resolution lightmap for every space (`lightmapLow`, about 35 % of the bytes), used on the low tier. All 8 spaces rebuilt.
- **Fixed:** a tier step-down while inside a room swapped its lightmap and freed the room (it stopped drawing). The lightmap is now chosen once per visit.
- **Tests:** unit tests for `roomFov` and `roomLift`; e2e "on a phone" (mobile-chromium).

**Measured (lab, SwiftShader, 390×844):** 602 16–24 draw calls, 3.5k–3.8k triangles; 307 31 and 4.1k; the stairwell 14–22 and 8.8k–9.9k. Low lightmaps: 51–69 KB per space (full: 155–187 KB).

**Screenshots:** `art/review/cp47/`: 602, 307 and the stairwell at every standpoint, desktop and portrait (portrait shows the room above the text).

**§15:** portrait now reads as a room (the fan, the bed and the window in 602's doorway view) instead of a strip of wall ✅. **Findings for later:** in the stairwell, the floor picker's list covers most of a portrait screen (a collapsible list would help; CP48 or polish).

**Real devices:** not done here (Q15, the owner's phones).

**Checks (actually run):** `npm run check` ✅ 188 unit tests + world coverage 100% · `npm run test:e2e` (full): ✅ 309 passed, 69 skipped, 0 failed (11.5 min). That run had the portrait lift switched off by a debugging edit left behind (the unit test caught it); after restoring it, the room, discovery and orbit specs on all three projects: ✅ 59 passed, 22 skipped, 0 failed (10.5 min).

**Next:** CP48 — Performance and accessibility pass → Gate G1b.

---

## CP46: Daily-release world echoes (2026-12-24)

**Done:**
- **Echoes (07 §6, D75):** each release changes connected objects, from the public cycle date only:
  - every released day: "Tonight's line in the notebook" on the roof (weekday, date, weather);
  - even days: "A new print on the line" in 203, with the print itself in 3D (Blender: `R203_PrintEcho`, rebaked);
  - odd days: "The newest numbers" on 905's notepad (the date as two spoken pairs).
- **Engine:** the `all` condition; `echo: true` discoveries outside the authored mix; `contentOf` for the DOM (Things here, the notebook) and `echoStates` for the scene.
- **Tests:** unit tests for `all`, every day having an echo and none before a release, deterministic and changing text, nothing of a moment in the text, the 3D print only on its days, echoes outside the chain. e2e: tonight's echoes against the release API's cycle date, with no moment text in them.
- **Fixed:** the roof's telescope e2e clicked before hydration now and then (the list grows once the context arrives): it retries the click until the link is revealed.

**Measured:** room 203 payload 292 KB (109 KB + 183 KB). No change to draw calls (the print is a few boxes in the room's existing draws).

**Not reviewed in 3D yet:** the new print shows only on even cycle days; today's cycle (2026-12-24) is odd. To capture on the next even day.

**Checks (actually run):** `npm run check` ✅ 186 unit tests + world coverage 100% (85 statements, 66 branches) · `npm run test:e2e` (full): ✅ 308 passed, 67 skipped, 0 failed (14.2 min). Before that, the echo and discovery specs alone: 37 passed, 1 failed (the telescope's pre-hydration click, fixed above; then 4/4).

**Next:** CP47 — Mobile exploration pass (touch tuning, portrait framing, low variants; real devices are Q15).

---

## CP45: Life and atmosphere (2026-12-24)

**Done:**
- **Exterior loops (interior shader + `scene/life/`):**
  - 4 swaying curtains (a 9 s draught) and 2 silhouettes crossing behind drawn sheers (26 s), in lit windows only;
  - 5 dark never-story windows whose lights come on and go off on slow cycles of 70–150 s;
  - picked deterministically, spread over different flats, never a story slot or an explorable room's flat (D74).
- **Rooms:**
  - 602: a ceiling fan, turning a lap in 8.5 s (Blender, `spin` extra);
  - 404: the wall clock's red second hand ticks once a second (Blender, `spin` with `step`);
  - rain on the window glass of every apartment on high tier (streaks and beads, no particles).
- **Tier gates:** high everything; medium no rain; low only the switching lights, the fan and the clock. **Reduced motion** freezes every loop at t = 0.
- **Fog:** the existing distance haze is 07's light fog (kept on all tiers; D74).
- **Review:** `art:rooms --high` (high tier on SwiftShader for captures).
- **Tests:** unit tests for the picks (counts, determinism, lit or dark never-story, spread, never a room's flat), the schedule (cycles ≥ 70 s, at most two changes per cycle, periodic), and the spinners (spin extras, stepping, the pivot wrap).

**Measured (lab, SwiftShader):** the exterior from 8 angles: 63 draw calls, 67.6k triangles (unchanged by the loops: they live in the existing window draw). Rooms 602, 404 and 811 at their standpoints: 14–30 draw calls, 3.4k–5.2k triangles. Room payloads: 602 236 KB (77 KB + 159 KB), 404 301 KB (121 KB + 180 KB).

**Screenshots:** `art/review/cp45/`: the 8 angles, 602 (the fan), 404 and 811 at every standpoint, `811-desktop-rain-high.png` (rain, high tier), `exterior-silhouette-1/3.png` (the figure at two points of its walk) and `exterior-sway-0…3.png`.

**§15:**
- The figure reads as someone behind a sheer, soft-edged, never a sharp shape ✅. The rain is a few slow runs, not a texture ✅. The fan reads in 602's doorway view ✅.
- No neon, bloom or flashing; every loop is 8 s or slower ✅ (the second hand's tick is a 60 s cycle).
- **Findings for later:** the curtain draught is very subtle at street distance; the clock is near the top of the sideboard view (the second hand reads best from the armchair).

**Checks (actually run):** `npm run check` ✅ 179 unit tests + world coverage 100% · `npm run test:e2e` (full): 303 passed, 67 skipped, 2 failed (17.0 min). Both failures were mobile WebKit timeouts under parallel load: `room.spec` "the stairwell and the roof are fiction…" (a click waiting for the link to be stable) and `stage.spec` "navigating between routes never remounts the stage". Neither spec changed in CP45. Rerun alone with `--repeat-each=3`: 6/6 passed.

**Next:** CP46 — Daily-release world echoes (deterministic from the public cycle date; `afterRelease` discoveries; leakage tests).

---

## CP44: Apartment 307 + the clue chain (2026-12-24)

**Done:**
- **Room 307 (Blender, `npm run art:room 307`):** `kit/room307.py`, Grace's old flat, kept for one night a month:
  - dust sheets over a sofa, a dresser and a tall frame, and a clean path in the floor's dust from the door to the window;
  - two chairs side by side at the window, facing the courtyard, and two cups on the floor;
  - the table between them: the lamp (the toggle), a cassette recorder with a home-made transmitter, the visitors' book, and the note under the lamp's base;
  - the lamp's lead along the skirting to a plug-in timer in the side wall.
  - The bake is night light through the window only; the lamp's "on" glow and practical light make the room warm.
- **Stairwell (rebaked):** `Rstairwell_DoorGap307`, a warm line of light under 307's door (an `appears` node), shown once the key tag is found.
- **World data:** 307 → `WIN_F03_B01_C` (rear, third floor: the lit window in 203's print), with 3 standpoints (doorway, behind the chairs, the table). DOM text in `spaces.ts`, labelled fiction. `LOCKED_SPACES` = {307}; `content/world/doors.ts` ties 307 to the stairwell's door discovery.
- **The chain's end (07 §5 step 6):** the 404 key tag now unlocks 307 and shows the light under its door. The door's panel in the stairwell then adds "A thin line of warm light…" and a "Go into 307" link (in 3D, tapping the door opens the same panel). No other button appears.
- **While 307 is closed:** its page shows only "A locked door" and "Back to the stairs" (noindex). It is never in the home list, and the floor picker shows it only once opened. The 3D director enters it only when it is open and its art is in the manifest (D73).
- **Discoveries (draft fiction for owner review):** 307 (8): dust sheets, the floor, the two chairs (look); the timer, the cassette recorder (inspect); the visitors' book (read); the lamp (toggle, reveals the note); the note under the lamp (link, hidden), which closes the story: Emeka keeps Grace's light on once a month for whoever else is awake.
- **Tools:** `npm run art:rooms` (`art/scripts/rooms.mjs`): room review captures with draw-call and triangle counts, and seeded progress (D73).
- **Tests:** unit tests for the key tag's unlock and door light, the lamp → note, "only the key tag opens a space", locked spaces and their doors, and the floor stops. e2e: the whole chain in simple view (first print → key tag → door → 307 → note; it stays open after a reload; 307 joins the floor picker), the closed door without the key tag, the locked page (noindex, nothing of 307 shown, not on the home list), and the chain into the 3D room 307 with WebGL.

**Measured (lab build, SwiftShader, 1280×720; steady frames at a standpoint):**

| Space | Draw calls | Triangles | Payload (GLB + lightmap) |
|---|---|---|---|
| 307 | 30–33 | 4.1k–4.2k | 231 KB (80 KB + 151 KB) |
| Stairwell (rebaked) | 14–22 | 8.8k–9.9k | 449 KB (282 KB + 167 KB) |

- Within the low-tier budget (≤ 0.8 MB, ≤ 40k triangles, ≤ 70 draw calls). The higher counts in the raw capture are the hand-over frames, when the building is still drawn.
- FPS on SwiftShader (1–8) is not representative; real-device FPS remains Q15/CP47.

**Screenshots:** `art/review/cp44/`: 307 at every standpoint (desktop, portrait), `307-desktop-lamp-on*.png`, and the stairwell with 307 open (`stairwell-desktop-the-third-floor.png` shows the light under the door).

**§15:**
- 307 reads as an emptied room: the sheets on the left, the two chairs and the small lamp at the window, the city beyond. With the lamp on, the corner turns warm and the rest of the room stays in shadow ✅.
- No neon, bloom or toy look ✅. No clipping ✅.
- **Findings for later:**
  - behind the chairs, the chairs themselves are barely visible (dark wood on a dark floor);
  - the path in the dust is subtle;
  - the light under 307's door reads, but is paler than intended against the dark landing (CP45, with the landing fill from CP43's findings).

**Checks (actually run):** `npm run check` ✅ 170 unit tests + world coverage 100% · `npm run test:e2e` (full, three projects): 305 passed, 67 skipped, 0 failed (14.9 min). Before that, the CP44 specs alone: the first run had 4 failures in the new tests (the locked page's fiction label matched the notebook's description too: now `exact`; with WebGL, the door was clicked before the 3D stairwell had settled: the test now waits for it). Then 22 passed, 2 skipped.

**Issues:** none open. Note for the build machine: PostgreSQL 16 locally (no Docker daemon in the cloud machine); the e2e database scripts work unchanged.

**Next:** CP45 — Life and atmosphere (curtains, fan, clock, silhouettes, rain, fog; tier gates; reduced-motion freeze).

---

## CP43: Stairwell, floor picker, rooftop (2026-12-24)

**Done:**
- **Building:** two new locators, `SPACES` > `SPACE_STAIRWELL` (the stair door's centre) and `SPACE_ROOFTOP` (the parapet top, centre of facade A). Positions come from `kit/spec.py` (also the roof props now). Full `npm run art:build` was rerun; `art:check` and `art:check:runtime` require the locators and pass (242 slots). BUILDING_SPEC §5.1 names them (D72).
- **Art (Blender, `npm run art:room stairwell|rooftop`):**
  - `kit/roomstairwell.py`, the stair tower inside:
    - a dog-leg stair round an open well, from the street door to the roof door (12 landings);
    - a door into the building on every floor landing (307's on the third floor, with a brass plate and a swept mat), and narrow landing windows onto the city;
    - timer lights burning on the ground floor and on the landings the exterior shows lit (2, 6, 9); the third floor's lamp waits for its switch (toggle);
    - the mailbox wall with 307's box overflowing, flyers on the floor, the dusty ledge with the key mark (`appears`, shown by state), the notice board, umbrellas, peeling paint and pencil tallies.
  - `kit/roomrooftop.py`, the main roof:
    - garden crates (herbs, tomatoes on canes, buckets), a watering can and the caretaker's notebook;
    - a bench on pallets facing the city, and string lights on two sagging spans (toggle);
    - the tanks, vents and mast (from `spec.py`) with 905's aerial wire tied to it;
    - the tower top with the roof door, a bulkhead lamp and a brick;
    - a brass telescope on a tripod at the back corner, aimed down at the neighbour.
  - Kit: `beam` (oriented box) for sloped flights, rails, cables, the tube and tally strokes. `WINDOW = False` / `SKY` per space kit in `build_room.py`.
- **World data:** `RoomStage.slot` → `anchor` (`WIN_*` never-story slot or `SPACE_*`). Stairwell standpoints: inside the street door, the mailboxes, the foot of the stairs (looking up the well), the third floor; rooftop: by the roof door, the bench, the telescope. DOM text in `spaces.ts`, labelled fiction.
- **Navigation:**
  - the floor picker (DOM nav "Floors", `FloorPicker.tsx`, pure stops in `floors.ts`): ground floor and third-floor landing (standpoints), every apartment by its window's floor (links), the roof;
  - "Out to the stairs" in every apartment, "Down the stairs" on the roof;
  - the director fades straight from room to room, without the exterior (one room in memory);
  - standpoint moves over 4 m cut instead of gliding (no flight through the stairs).
- **Discoveries (draft fiction for owner review):**
  - stairwell (8): umbrellas, tallies, 307's door (look); notice board, mailboxes, 307's mailbox (read/inspect); the third-floor switch (toggle); the key-shaped mark (link, hidden).
  - rooftop (8): garden, bench, the wire on the mast (look); notebook, brick, telescope (read/inspect); string lights (toggle); "Look through the telescope" (link, hidden: the reflection shows one lit window on the third floor).
  - **307 chain step 3 (07 §5):** 811's letter to 307 now reveals the stairwell's key mark and shows it in the 3D dust (`setState … "shown"`).
- **Tests:** unit tests for the floor stops, `applyAppear`, and the letter → mark chain step; the content tests allow cross-space `setState` for links (toggles stay in their own room); the base pitch limit was raised to 60° (`viewFor` still clamps to ±80°). e2e: the stairwell and roof DOM twins and stairs links; the WebGL floor picker (landing, then straight into 404); chain step 3; the telescope link.

**Measured (lab build, SwiftShader, 1280×720):**

| Space | Draw calls | Triangles | Payload (GLB + lightmap) |
|---|---|---|---|
| Stairwell | 16–22 | 8.8k–9.8k | 452 KB (287 KB + 164 KB) |
| Rooftop | 13–31 | 3.4k–5.3k | 300 KB (130 KB + 170 KB) |

- Both are within the low-tier budget (≤ 0.8 MB, ≤ 40k triangles, ≤ 70 draw calls).
- FPS on SwiftShader is not representative; real-device FPS remains Q15/CP47.
- The first stairwell bake was 991 KB because `MAT_Concrete` embeds the building's texture set; the spaces now use plain colours.

**Screenshots:** `art/review/cp43/`:
- desktop and portrait at every standpoint;
- `stairwell-desktop-light-switch-on-the-third-floor-on.png`;
- `rooftop-desktop-string-lights-on.png`;
- `stairwell-mark-*.png` (with 811's letter read: the mark and the link appear).

**§15:**
- The stairwell reads from the door: mailboxes on the left, the stairs and rail rising on the right, warm 4000 K timer light. The third floor is dark until its switch, then 307's door and plate stand in a warm pool of light.
- The roof reads as a place: the tanks and string lights against the night sky, the garden crates, the neighbour's lit windows beyond the telescope.
- No neon, bloom or toy look ✅. No clipping; the long move up the stairs cuts ✅.
- **Findings for later:**
  - the view up the well is too dark to read (more lit landings or a soft fill, CP45);
  - the string lights' glow is subtle, and the bulbs read as lit even when off (CP45);
  - from the bench the city is a thin band over the parapet;
  - the tanks catch a strong orange city glow;
  - the key mark is small in frame (a closer look comes with CP44's inspect polish).

**Checks (actually run):** `npm run check` ✅ 167 unit tests + world coverage 100% · `npm run test:e2e`: the first run was 295 passed, 3 failed (the new stairwell test in each project: the fiction label matched hidden pages kept by the router, so the locator now filters to visible), 65 skipped. Full rerun: 297 passed, 1 failed, 65 skipped. The failure was `explore.spec` "drag orbits the building" (desktop-chromium), a 240 s timeout under parallel SwiftShader load, untouched by CP43. It passed 3/3 when the spec was run alone.

**Next:** CP44 — Apartment 307 + the clue chain (the light under 307's door, its unlock, the hidden room, end-to-end chain tests with WebGL and in simple view).

---

## CP42: Rooms 203 + 905 (2026-12-24)

**Done:**
- **Art (Blender, `npm run art:room 203|905`):**
  - `kit/room203.py`, the photograph room: a red safelight (the baked key, emissive) over a bench with three trays (a print in the developer tray), an enlarger (toggle: a cold white glow plus a practical light), 14 prints pegged on two drying lines, a contact sheet with a red grease-pencil mark, binders of negatives, a camera on a tripod at the half-blinded window.
  - `kit/room905.py`, the radio room: a dark room lit only by the night until the set is tuned. A shortwave set with its dial (toggle: an amber glow and light), knobs, valves on top, headphones, a logbook and a notepad of numbers, 18 station cards on the wall, the aerial wire along the ceiling, manuals, a narrow bed.
- **World data:** windows 203 → `WIN_F02_B09_C`, 905 → `WIN_F09_B08_C`; 3 standpoints each (203: doorway, the bench, the camera; 905: doorway, the radio, the window). DOM text in `spaces.ts`, labelled fiction.
- **Discoveries:** 8 per room in the 07 §4 mix. Draft fiction for owner review.
  - 203: the enlarger reveals "the print in the tray": a light in 307 at 03:17, "the caretaker says it is empty" (chain step 1).
  - 905: tuning the dial reveals "Wait for seventeen past": the voice reads "one seven, zero three", i.e. 17 March (step 4). The :17 is told in the text, never gated on the client clock (D71).
  - 404's key tag now needs the calendar **and** 905's voice (step 5, as 07 §5 specifies).
- **Tests:** a content unit test for the key-tag condition. e2e: 203 enlarger → print; 905 voice + 404 calendar → key tag; without the voice, no key tag; all four new rooms' DOM twins are labelled fiction.

**Screenshots:** `art/review/cp42/`: desktop and portrait at every standpoint, plus `203-desktop-enlarger-on.png` and `905-desktop-tuning-dial-on.png`.

**§15:**
- 203 reads as a darkroom: everything the colour of embers, the prints silhouetted on their lines, the city through the half-blinded window. The enlarger's white light falls on the trays and the contact sheet.
- 905 is dark and still, with the station cards and the city. Tuned, the dial glows amber over the set, the valves and the cards.
- No neon, bloom or toy look ✅. No clipping.
- Fixed during review: the seated radio view was 0.5 m from the set (now standing behind the chair); the bench view was tilted too far down.
- For later:
  - the bench view keeps the safelight just out of frame (its red still reads);
  - the enlarger head is a plain box;
  - the prints are dark squares (fine at night, but they could carry faint window images);
  - the portrait text covers the lower room (CP47).

**Budgets (measured, lab build, SwiftShader; draw calls counted by wrapping the WebGL draw functions):**
- 203: 20–31 draw calls, ≤ 4.4k triangles; payload 290 KB (GLB 102 KB + lightmap).
- 905: 17–33 draw calls, ≤ 4.4k triangles; payload 253 KB (GLB 87 KB + lightmap).
- Budget ≤ 150 / ≤ 120k / ≤ 1.5 MB. FPS not measured (Q15).

**Checks (actually run):** `npm run check` ✅ 163 tests, plus world coverage 15 at 100%. Full `npm run test:e2e` ✅ 288 passed, 63 skipped, 0 failed (the CP41 mobile-webkit flake did not recur).

---

## CP41: Rooms 404 + 811 (2026-12-24)

**Done:**
- **Art (Blender, `npm run art:room 404|811`):**
  - `kit/room404.py`, the tea living room: two armchairs and a low table with two cups (one untouched) and a teapot in its cosy; an amber standard lamp (the baked key); a sideboard with a photograph, a tea tin and a **drawer, modelled and baked open** with a key tag inside; a loud wall clock; a calendar with the 17th circled; a bookshelf, curtains and a radiator.
  - `kit/room811.py`, the study with letters: a desk with a **green banker's lamp** (off in the bake), bundles of letters with red bands, the letter to 307, a ledger and a magnifier; a pigeonhole sorting case; a district map with pins; the bag and cap by the door; paper everywhere.
  - `roomshell.link` plus a `post(objects)` hook in `build_room.py`: parenting and node extras (`closed`, `on_color`, `on_light`).
- **World data:**
  - Windows: 404 → `WIN_F04_B03_A` (street front), 811 → `WIN_F08_B09_C` (rear); both never-story slots.
  - 4 standpoints each. 404: doorway, his armchair, the sideboard, the window. 811: doorway, the desk, the sorting case, the window.
  - DOM text in `spaces.ts`, all labelled fiction.
- **Discoveries:** 8 per room in the 07 §4 mix (3 look, 3 read or inspect, 1 toggle, 1 link). Draft fiction for owner review.
  - 404: the drawer (toggle, open) reveals the key tag "307" (link). The key tag also needs the calendar read; CP42 adds 905's voice (07 §5 step 5).
  - 811: reading the bundles reveals "the letter set apart", to Apartment 307, postmarked 17 March (chain step 2). The lamp is the toggle.
- **Runtime:**
  - `scene/interiors/nodeStates.ts` (unit-tested): "open" eases a part to its pose (snaps with reduced motion; a fresh room starts in its state's pose); "on" glows in the node's own colour with its own practical light strength.
  - `RoomHost` passes `still`. "Things here" toggles flip the effect's own state (the drawer closes again).
- **Pipeline bug found and fixed:** meshopt quantization moves the mesh of a node with children into an unnamed child node. Every parent-with-parts rendered black: the drawer, the calendar, her armchair, the sorting case. The lamp also could not glow. `adoptQuantizedMeshes` (`roomSetup.ts`) gives those meshes their node's name and extras (D70).
- Content test: condition ids resolve; toggles set a node of their own room.

**Screenshots:** `art/review/cp41/`: desktop and portrait at every standpoint for both rooms, plus `404-desktop-drawer-open.png` and `811-desktop-desk-lamp-on.png`.

**§15:**
- 404 reads as warm amber lamplight. The empty armchair with its cushion and cardigan, the cups, the clock, the calendar's red mark and the silver photo frame all read; the street is through the glass.
- 811 is a cold, dark study until the lamp goes on. Then the green shade glows over a warm pool across the letters, the bands, the ledger and the magnifier.
- No neon, bloom or toy look ✅. No clipping at any standpoint.
- Fixed during review:
  - the sideboard lamp left the sideboard front, the drawer and the chairs black, so it was moved to a standard lamp behind the table;
  - his armchair view had the lamp shade washing out the header, so the view turned 20° to the window;
  - the sorting case was framed too close, so that standpoint moved back;
  - 811's window light went from 40 W to 55 W.
- For later:
  - the drawer's inside is dark, though readable;
  - the case letters read as thin lines;
  - the glow on the wall behind the banker's lamp is a little hot;
  - rain on the glass (07 §4) is CP46 life work;
  - the portrait text still covers the lower room (CP47).

**Budgets (measured, lab build, SwiftShader; WebGL draw calls counted by wrapping `drawElements`/`drawArrays`):**
- 404: 17–42 draw calls, 3.7k–5.2k triangles depending on the view (budget ≤ 150 / ≤ 120k). Payload: GLB 119 KB + lightmap 179 KB, 306 KB on the wire.
- 811: 14–37 draw calls, 3.7k–5.1k triangles. Payload: GLB 114 KB + lightmap 172 KB, 293 KB on the wire.
- Both well under the 1.5 MB room budget. FPS not measured (Q15).

**Checks (actually run):**
- `npm run check` ✅ 162 tests, plus world coverage 15 tests at 100%.
- Full `npm run test:e2e`: 281 passed, 1 failed, 63 skipped. The failure: on mobile-webkit, the unchanged CP39 test "Apartment 602 … leads back to the building" clicked "Leave the room" and the URL stayed on `/room/602`.
- A ×3 repeat of `room.spec` + `discovery.spec`: 89 passed, 7 failed, 30 skipped.
  - The mobile-webkit test passed all 3 times.
  - All 7 failures were timeouts from three times the parallel SwiftShader load: the room never appeared within 120 s, or the 240 s test timeout was hit.
  - Read as flaky, not a regression. A single rerun of both specs: ✅ 32 passed, 10 skipped, 0 failed.

---

## CP40: Discovery engine + notebook (2026-12-24)

**Done:**
- `src/world/` (pure): `types.ts`, `discovery.ts` (conditions, effects, availability, `find`, notebook grouping), `progress.ts` (`w0317.found`, defensive parse). Coverage is 100% statements, branches, functions and lines, enforced in `npm run check` via `@vitest/coverage-v8` (D68, dev only).
- Content: `content/world/discoveries/602.ts`, 8 fiction items:
  - 3 look: the clock, pillows, curtains;
  - 3 read or inspect: notes, diary, phone;
  - 1 toggle: the desk lamp, which reveals the hidden diary margin;
  - 1 link: the margin, pointing to 307.
  Content tests cover the 07 §4 mix, node names and reveals.
- Client: `features/explore/world.ts` (device progress, cross-tab sync, public context from the shell), `ThingsHere` (the DOM twin and the item panel with its Fiction label), `Notebook` (`?notebook` dialog, button after the first discovery, empty state).
- Scene: `roomWorld` bridge (ids only), `RoomInteraction` (raycast taps and hover, hover cursor, node states; the lamp glows and gets one practical light). The drag hook reports taps and hover.
- Room layout: the story bottom-left and the things bottom-right on wide screens (no overflow at 1280 × 720); a scrolling layout with a legibility falloff on small screens.

**Screenshots:** `art/review/cp40/` (lamp off and on at the desk, the notebook, portrait).

**§15:**
- The lamp reads as warm lamplight on the notes and diary. The first attempt glowed the whole lamp at 1.6 and washed the room; toned down.
- The text stays legible over the lit desk; no neon or bloom.
- For CP47: the portrait text covers most of the room. The lamp is one mesh, so base and stem glow faintly with the shade (split the shade node in Blender later).

**Checks (actually run):**
- `npm run check` ✅ 156, plus world coverage 15 tests at 100%.
- `discovery.spec`: 10 passed and 2 skipped over 3 projects: notice → panel → notebook → Escape → reload persists; lamp → margin → 307; empty state; no counts. WebGL: a real tap on the notes in 3D notices them.
- Full `npm run test:e2e`: 270 passed, 3 failed, 63 skipped.
  - The 3 failures were the same CP39 `room.spec` assertion in each project. The notebook dialog, in the DOM while closed, adds a second "Fiction — part of the building" text, which broke a loose text match.
  - Fix: an exact match (a test-only change). Rerun of `room.spec` + `discovery.spec`: ✅ 23 passed, 10 skipped. The full suite was not rerun after this one-line test fix.

---

## CP39: Interior framework + room 602 (2026-12-24)

**Done:**
- **Art:** `build_room.py` (generic) with `kit/roomshell.py` (walls with the window and a door, floor, ceiling, trim, closed window) and `kit/room602.py`.
  - Room 602 is the sleepless bedroom: an unmade bed, a nightstand with a lit phone and a clock, a desk with a sleep diary and a desk lamp, 14 sticky notes, a wardrobe, a rug and curtains.
  - Baked in Cycles (256 samples, 1K lightmap): the phone's cold glow plus cool light through the window.
  - `npm run art:room 602` → model 69 KB plus lightmap 160 KB.
- **World data:** `content/world/stage.ts` holds the window slot `WIN_F06_B02_C` (never-story) and 4 standpoints; `content/world/spaces.ts` holds the fiction text and labels.
- **Scene:**
  - `RoomHost`: loads on demand at the window locator, shown only inside, freed on exit.
  - `RoomCamera`: standpoints, look-around ±70°/±35°, damped moves.
  - `VisitDirector` and `timelines/visit.ts`: aim → approach → fade → swap → fade, and the reverse.
  - The building hides while inside. `CameraRig` flies the approach; `useOrbit` handles `explore.aim`.
- **Route:** `/room/[slug]` (thin, DOM twin) with `RoomControls`: the "Where to stand" buttons, drag or arrows to look, "Leave the room", Escape and back.
  - The home page lists "Inside the building (fiction)", which also works in simple view.
  - The machine has a `room` view. The drag hook is generalised (`useDragInput`, `html[data-drag]`).

**Screenshots:** `art/review/cp39/` (desktop and portrait: the approach and the 4 standpoints).

**§15:**
- The cold phone glow and the clock read; the notes and diary read at the desk; the real city is outside the window.
- No neon or toy look ✅. No clipping between standpoints (straight moves stay above the furniture).
- Fixed: the doorway standpoint was crowded by the wardrobe; the inherited page scroll hid the header.
- Findings for later: the portrait text covers much of the room (CP47); the clock face is a plain glow (its "03:16" lives in the DOM text, since there's no canvas text).

**Budgets (measured, lab, SwiftShader):**
- Inside: 27 draw calls, 4,084 triangles (budget ≤ 150 / ≤ 120k).
- Outside: 60–62 calls, 67.5k triangles.
- Memory: geometries 91 → 112 inside → 91 after, and textures 27 → 28 → 27, unchanged over 2 visits.
- Room payload 229 KB (≤ 1.5 MB).
- FPS not measured (Q15).

**Checks (actually run):** `npm run check` ✅ 136. `room.spec`: 13 passed and 8 skipped across the 3 projects (DOM twin, fiction label, simple view, not-found incl. 307; WebGL: enter, standpoints, Escape, back, direct link, reduced motion). Full `npm run test:e2e`:
- First run: 260 passed, 3 failed. "Leave the room" missed: the mount-time scroll reset raced Playwright's scroll-into-view.
- Fix: the reset moved to the home room link (`RoomLink`).
- Rerun: ✅ 263 passed, 61 skipped.

---

## CP38: ExploreRig — overview + bounded orbit (2026-12-24)

**Done:**
- `src/scene/camera/orbitMath.ts` (pure, 19 unit tests):
  - yaw over the full 360°, pitch 2–55°, radius 14–90 m around the building's centre line;
  - padded no-go boxes for the building and the neighbour (ray–box slab test);
  - a comfort climb: where the neighbour would pin the camera closer than 45 m, pitch rises over its roof;
  - frame-rate independent damping.
  - Tests assert, at every yaw, pitch and zoom, that the camera is never inside geometry, never below 1.2 m, and that the neighbour never hides the building centre.
- `useOrbit` (scene): a goal (the user's intent) and a shown orbit, `clampOrbit(goal)` damped and re-clamped every frame.
  - Entry fades a fixed small offset, so a fast drag never blends across the building.
  - The return home flies in orbit space (around, never through), then hands back to the authored pose.
  - `sequence` gained a gate: selecting the window while orbiting flies home first, then the approach starts.
- `src/scene/interaction/explore.ts`: the store bridging the scene and the DOM (mode overview / orbit / returning, `touched`, `enabled`).
- `src/features/explore/`:
  - `ExploreControls` sits in the layout's content layer, because the stage is aria-hidden with no pointer events. It holds the "Drag to look around" hint (fades after the first input) and "Back to the building".
  - Keyboard: arrows orbit, + and − zoom, Escape returns. Keys typed into fields or with modifiers are ignored. There is no WASD.
  - `useOrbitPointer`: document-level drag, pinch and wheel input. Drags on links, buttons and fields are ignored; a two-finger drag does nothing.
  - `html[data-orbit]` sets `touch-action`: `none`, or `pan-y` if the page overflows, so content is never trapped. While orbiting, the home text dims (`html[data-orbiting]`).
- The shell enables the orbit only on `/` with the live scene; it is off on other routes, in simple view and without WebGL. The lab's fixed `?cam` disables it.
- The hit proxy ignores the end of a drag (`e.delta > 4`).
- Art: the neighbour's roof had the window texture (exposed from above). Up-facing faces now get `MAT_NeighbourRoof` (`build_city.py`, `npm run art:city`, city GLB 66 KB). Posters not re-rendered: the roof is invisible from street height.

**Screenshots:** `art/review/cp38/` (desktop and portrait: overview, yaw 45/135/180, high, far, home, plus `desktop-yaw-135-roof-fixed.png`).

**§15 checklist:**
- The building stays in frame at every captured pose; no clipping. At 135° the camera climbs over the neighbour.
- Verticals tilt at high pitch, which is inherent to an orbit. The lens shift is used only in the overview.
- No neon, bloom or toy look ✅.
- Findings: the portrait orbit is tight at 45 m with FOV 54 (tune in CP47); the ghost sign is still faint (from CP37).
- **FPS:** not measured, since headless SwiftShader isn't meaningful (Q15).
- **Draw calls:** 37 at CP37, plus 1 expected for the neighbour roof material (not re-measured).
- **Payload:** +0 apart from the city GLB (66 KB, unchanged size class).

**Checks (actually run):**
- `npm run check` ✅ 127.
- `npm run test:e2e` ✅ 251 passed, 55 skipped, including the new `explore.spec` (drag, keyboard, off-route and simple view; desktop-chromium WebGL).
- Fixed on the way: `main` intercepted the reset button (z-index → `--layer-chrome`); the return home was slow at about 1 FPS (dt cap 0.1 s → 0.5 s, safe because every frame is clamped).

---

## CP37: Complete building, all sides (2026-12-24)

**Done:**
- Facade C (rear): balconies on bays 3 and 7, a fire escape, a rear door and bin-store louvres. Facade D (party wall): a ghost sign and small windows. A courtyard (paving, tree, bins, brick wall) and stair tower side detail.
- A new `rear` lightmap group. Slot ids `_C`, giving 242 slots, 216 of them story-eligible. The A/B entries are verified byte-identical; C has its own never-story set. TS regexes, types and tests updated (`src/shared/slots/**`, `slotStates.test`).
- Full `npm run art:build` rerun (exit 0); `check_nodes` OK at 242/216 (build and runtime). Posters re-rendered (216 slot rectangles).
- `art/scripts/angles.mjs` (`npm run art:angles`): an 8-angle review capture through the lab `?cam=`, so later scene checkpoints can repeat it.
- **Test robustness (found by the heavier scene under software GL):**
  - `opening.ts` `back()` now publishes `returning` at once. On a slow frame the next tick could already be past it, so the scrim skipped the phase (a real low-FPS fix, not only a test fix).
  - The lab logs phases synchronously (`window.__phaseLog`). `lab-opening.spec` triggers the fast back 0.6 s in, from inside the page.
  - `stage.spec` waits for each URL commit before the next click; a click before the commit replaced history instead of pushing it.

**Budgets (actually measured, lab, headless SwiftShader):** 37 draw calls, 64,679 triangles, 38 geometries, 16 textures at every angle. Payload: `building` GLB 3.23 MB plus lightmaps facade 609 KB, rear 583 KB, street 147 KB, context 26 KB, and interiors 224 KB, about 4.6 MB high tier. Low tier: GLB 1.15 MB plus about 0.52 MB lightmaps. **FPS was not measured:** software GL is not meaningful, so real devices are still needed (Q15).

**§15 checklist (screenshots in `art/review/cp37/angle-*.png`):** silhouette and roofline read from all 8 angles ✅; no holes or missing faces ✅; rear facade, fire escape and courtyard lit by the bake ✅; verticals and scale plausible ✅; no neon, bloom or toy look ✅. Findings: the ghost sign on D is very faint (minor, polish); the neighbour block hides the building at 135° (CP38 clamp).

**Checks (actually run):** `npm run check` ✅ 112. `npm run test:e2e`: first run 246 passed and 1 failed (lab-opening race); after the fix, the opening spec passed 12/12 (4 repeats). The second full run had 242 passed and 2 failed (stage history race); after the fix, `stage.spec` passed 18/18 (2 repeats). Final full run: ✅ 247 passed, 47 skipped.

---

## CP12 polish pass 3: hero room (2026-12-24)

**Done:**
- `kit/hero.py`: open bookcase (the books were hidden inside a solid box).
- `hero_room.py`: darker walls and floor, plus a shelf bake light.
- `package.json`: `--python-exit-code 1` on every Blender call. Found when a NameError still produced "success".
- Posters re-rendered. Hero GLB 78 KB.

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 247 passed, 47 skipped.

**Left:** reveal glow (facade bake), frame AO.

---

## CP12 polish pass 2: window close-up (2026-12-24)

**Done:**
- `windowLight` `open.spill` changed from 1.2 to 0: the spill card had veiled the room at the window shot.
- The hero point light moved deeper into the room (z −0.7 → −1.3).
- Before/after: `art/review/cp12/window-open-{before,after}.png`.

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 247 passed, 47 skipped.

**Left (Blender):** reveal glow baked in the facade lightmap, room dressing and contrast, frame AO.

---

## CP12 polish pass 1 (2026-12-24)

**Done:**
- Neighbour fill and window rhythm (`build_city.py`, `npm run art:city`).
- Camera-side pavement, kerb and 2 baked lamps (`kit/night.py`; full `npm run art:build`, 5.5 min, node checks OK).
- Posters re-rendered.
- Low GLB 716 KB; street lightmap 43 KB.

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 247 passed, 47 skipped.

**Note:** `art:posters` needs the lab server on port 3300 running. A first attempt without it crashed and made the poster e2e tests fail until rerun.

**Remaining:** the window close-up exposure (brick too orange), hero-room furniture contrast, and a recording of the opening.

---

## CP20 (continued) — Archive-wide shot and archive layout (2026-12-24, default pending owner approval)

**Done:**
- `CameraRig` `wide` prop: on `/archive` the camera eases back to the whole building (the establishing pose), reusing the settle tween.
- `archive/archive.module.css`: the list sits in a left column with a horizontal scrim (solid under the text, 0.2–0.35 over the building). Portrait keeps the centred list and the 82% scrim.
- The focused entry's window now shows `inhabited` (lit, curtain open). `expectant` was **dimmer** than `archived`, so the highlight could not be seen.

**Verified by pixel diff** (`art/review/cp20/archive-focus-*.png`, `archive-wide-*.png`): the F08 B07 highlight changes 379 px. Windows in the left bays sit under the text column and change little or nothing (F03 B02: 22 px; F05 B03: 0 px in the open area).

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e`: 245 passed, 2 failed with **ENOSPC (disk full)**, 47 skipped. The 2 leave-moment WebKit specs then passed 9/9 on rerun.

**Known limits:**
- The left-bay highlights are hidden behind the list.
- Mobile floor-band stepping is not done.
- ⚠️ The machine's disk has about 0.8 GB free.

---

## CP20 (continued) — Focus highlights the window (2026-12-24)

**Done:** `scene/interaction/highlight.ts` is an external store. `ArchiveItem`, a client `<li>`, sets it on focus or hover. The shell turns that archived slot `expectant` (slow breathing). e2e: focusing an entry sets the highlighted slot, and blurring clears it.

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 247 passed, 47 skipped.

**Issue (needs a design decision):** the highlight is **not visible** in practice. On `/archive` the list and the 82% quiet-page scrim cover the building (`art/review/cp20/archive-focus.png`). It needs the `archive-wide` camera shot plus an archive layout that leaves the building visible (list to one side, lighter scrim). Proposed for the G1 polish checkpoint, together with Q-CP20.

---

## CP32 — Performance pass (scene part) (2026-12-24)

**Measured on the real `/`, live scene, local Mac with GPU, via CDP (bytes on the wire):**

| Profile | Tier | Wire payload | Poster → scene | Frame time p50 / p95 |
|---|---|---|---|---|
| Desktop 1440×900 | high | 4.53 MB | 2.2 s | 16.7 / 16.8 ms (vsync-capped) |
| Pixel 7 emulation | low | 1.97 MB | 2.0 s | 16.7 / 16.7 ms (vsync-capped) |

**Fixed:**
- The Basis transcoder (527 KB) and its worker pool were loaded **twice**: R3F's `useLoader` created its own `KTX2Loader`. `useKtx2` now uses the page's single shared loader, with `use()` and a per-URL promise cache, so the wasm is requested once (verified).
- The lab-scene e2e test now accepts either tier's facade lightmap, because detection can pick `low` under headless load.

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 244 passed, 47 skipped.

**Not verified:** real phones (Q15), throttled-network scene timing, and Lighthouse.

---

## CP31 — Accessibility pass (scene part) (2026-12-24)

**Done:** `tests/e2e/a11y-scene.spec.ts` runs with the **live scene**, not simple view:
- axe (WCAG 2.1 AA) is clean on `/`;
- the stage is `aria-hidden` with nothing focusable inside;
- keyboard alone reaches "Open the window" and the reader, and the canvas persists;
- with reduced motion, the reader opens.

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 244 passed, 47 skipped (by design: keyboard tests are desktop-only, as in the DOM pass).

**Not verified:** a real screen reader (VoiceOver or NVDA) with the scene running. It needs a manual session.

---

## CP19 — Release lighting (scene part) (2026-12-24)

**Done:**
- `scene/timelines/releaseSequence.ts` (pure, 3 unit tests): the new window stays dark for 2.5 s while the old one becomes `archived`, flickers once, then warms to `current`. With reduced motion it goes straight to `current`.
- `experience/useReleaseLight.ts`: a GSAP clock plays the sequence only when the current slot changes in a live scene, never on first load.
- `HeroWindow` is keyed by slot, so the new window starts dark.
- Idle-only camera: the stage re-reads only when the watcher refreshes `/`, so readers on other pages are never moved.

**Checks (actually run):** `npm run check` ✅ 112 · `npm run test:e2e` ✅ 237 passed, 45 skipped.

**Not verified:** the sequence has not been watched on screen. The test cycle change needs the server-side override (CP19 e2e) on `/` with the live scene; a recording is to be added at the next owner review. The old window turns `archived` at once rather than cooling gradually: the instanced shader has no per-slot transition yet.

---

## CP20 — The archive in the building (scene part, partial) (2026-12-24)

**Done:**
- `Stage` reads the released archive and passes **slot ids only** to the shell, which marks them `archived` (drawn sheer curtain, guide §5) beneath the current window.
- Added a top scrim behind the chrome. Guide §15.8 failed before it: "Leave a moment" sat on a lit window frame. Screenshot: `art/review/cp20/home-archive.png`.

**Checks (actually run):** `npm run check` ✅ 109 · `npm run test:e2e` ✅ 237 passed, 45 skipped.

**Still open:** 3D picking of windows on the real site, the `archive-wide` shot, mobile floor-band stepping, and focus that highlights the window.
- **Layout decision needed:** the content layer covers the stage, which has `pointer-events: none`. Clicks never reach the canvas, so the DOM links are the only way in. Letting pointer events pass through the content layer is a layout change (Q in RISKS).

---

## CP14 — Experience shell, state machine and route sync (completed) (2026-12-24)

**Done:**
- `Stage` (streamed server component) mounts `ExperienceShell` in the experience layout, over the permanent poster.
- `machine.ts`, with 4 unit tests for every transition.
- `useRouteSync`: the current reader opens the window; leaving it returns the camera.
- `simpleMode.ts` + `SimpleToggle` in the chrome.
- Fixed: a lost context could be overridden by a pinned tier.

Decision: D62.

**Checks (actually run):** `npm run check` ✅ 109 unit tests · `npm run test:e2e` ✅ 237 passed, 45 skipped.

**Issues:**
- The first e2e run had 9 failures: CPU starvation from a live scene in every test, which simple view now avoids; the LCP image being detached by streaming, fixed with the permanent poster; and the mobile LCP being the lede, now accepted.
- The shots for `/archive`, `/leave` and `/about` are deferred to CP20 (scene part).

**Next:** CP15 is done (with CP18). Next, the post-G1 scene parts: CP19 release lighting, CP20 archive in 3D, CP31/CP32 scene parts.

---

## CP12 — Prototype review and polish (2026-12-24)

**Done:**
- Ran the guide §15 checklist.
- Wrote `docs/art/PROTOTYPE_REVIEW.md`, with screenshots in `art/review/cp12/`.

**Gate G1:** ⏳ pending owner review. The owner asked for work to continue without stopping, so Stage 2 (CP13) continues while the gate stays open.

**Open issues** (listed in the review as a proposed polish checkpoint):
- the foreground street is a dark band;
- the neighbour reads as a black slab;
- the brick around the window is too bright in the close-up;
- no real-device FPS;
- no hallway test.

**Checks:** see the commit; `npm run check` was run before committing.

**Next:** CP13 — Design system and tokens.

---

## CP11 — Poster, loading and non-WebGL fallback (2026-12-24)

**Done:**
- `art/scripts/render_posters.mjs` → `public/assets/posters/*` (AVIF + WebP) + `src/experience/posters.manifest.json` (includes the slot rectangles).
- `src/experience/`:
  - `Poster.tsx`: cover box, `<picture>`, LCP;
  - `PosterHotspot.tsx`: static current window;
  - `ExperienceShell.tsx`: detect → poster → scene cross-fade → settle; static fallback; context loss; loading copy;
  - `posters.ts`.
- `src/scene/`:
  - `SceneReady.tsx` (ready + context loss);
  - `debug/PosterProbe.tsx`;
  - `coverView` + `settled` in `CameraRig`;
  - `SceneRoot` gains `onReady`, `onContextLost`, `settled`, `dpr` and `posterProbe`.
- Lab: `/lab/scene?poster=1` (capture frame) and `/lab/shell` (`?tier=` pins).
- The poster is the stage background of the experience layout, with legibility scrims on `/` and the quiet pages.

**Verified (actually run):**
- **Cross-fade alignment.** Poster vs. the first scene frame: 0 px shift and a mean difference of 1.31 / 1.02 / 2.07 (out of 255) at 1440×900, 2560×1080 and 390×844. Frames are in `art/review/cp11/fade-*.png`.
- **LCP on `/`:**

| Device | Network | LCP |
|---|---|---|
| Desktop 1440×900 | unthrottled | 320 ms |
| Desktop 1440×900 | slow 4G + 4× CPU | 600 ms |
| Pixel 5 | unthrottled | 52 ms (the poster image) |
| Pixel 5 | slow 4G + 4× CPU | 1,296 ms |

  On desktop the element was the H1. Lighthouse itself was not run.
- **Without WebGL** (every browser engine, via an init script that makes `getContext("webgl*")` return null):
  - `/` is navigable and the "Open the window" link is present;
  - the shell settles on `static` with no canvas, and the hotspot is visible and navigates to the reader.
- **With WebGL:** poster → scene completes. A forced `WEBGL_lose_context` falls back to the static poster.

**Issues found and fixed:**
- **Jump at the cross-fade.** A 5 px offset came from idle drift; the drift now fades in with the settle.
- **Hotspot invisible.** The mock slot is also ambient-lit; the hotspot now adds a wall spill.
- **Headline legibility.** The home headline sat over lit city silhouettes; it now has a night gradient behind it.
- **Launch flags in a describe group.** Playwright forbids them there, and WebKit has no such flags; the init-script approach replaced them.
- **LCP element varies.** Chromium credits a different element depending on the viewport, so the test now asserts "poster or headline, < 2.5 s".

**Results (actually run):**
- `npm run check` ✅ 105 unit tests.
- `npm run test:e2e` ✅ 231 passed, 45 skipped. New: `poster.spec.ts`.

**Decisions:** D61.

**Next checkpoint:** CP12 — Prototype review and polish → **Gate G1 (owner review)**.

## CP10 — Quality tiers and the mobile composition (2026-12-24)

**Done:**
- `src/scene/quality/{chooseTier.ts (+test), detectTier.ts, PerformanceGuard.tsx}`; self-hosted detect-gpu benchmarks in `public/assets/gpu-benchmarks/`.
- Low variant: `building-low.<hash>.glb` + `lightmap-*-low.<hash>.ktx2` via `npm run art:low`. Encoders moved to `art/scripts/kit/encode.mjs`, which keeps `optimize.mjs` under 200 lines.
- `SceneRoot`:
  - active tier with step-down only;
  - the low tier loads the light assets;
  - `frameloop="demand"` while reading.
- Lab: detection + guard by default, `?tier=` pins a tier; `__sceneTier` hook.
- Touch targets ≥ 44 px on the lab controls (`--hit-min`).
- The portrait shot set comes from the aspect ratio: the `current`/`window` FOVs are 54°/60° (spec §10).

**Measurements (actually run; Apple M1, Chromium + ANGLE Metal, 1600×900, uncapped):**

| Tier | DPR | Median frame time | Draw calls | Triangles | 3D payload (first load) |
|---|---|---|---|---|---|
| high | 1.5 | 13.86 ms (~72 FPS) | 61 (< 150 ✅) | 41.4k (< 600k ✅) | 4.20 MB (≤ 8 MB ✅) |
| medium | 1.5 | 10.68 ms (~94 FPS) | 53 (< 120 ✅) | 41.4k | (high assets) |
| low | 1.25 | 5.91 ms (~170 FPS) | 49–52 (< 60 ✅) | 24–41k (< 150k ✅) | 2.26 MB (≤ 4 MB ✅) |

Building GLB: high 2.73 MB (≤ ~3 MB ✅), low 708 KB (≤ ~1.2 MB ✅). Detection on this Mac gives `high`.

**Not done — needs the owner (Q15):** the plan's acceptance asks for numbers on real devices: at least one mid-range Android phone and one iPhone. That cannot be measured in this environment (no devices), so **the targets are unverified on phones**. The guard is the safety net until then.
- To measure, open `/lab/scene?panel=1` on each phone (the lab needs `ENABLE_LAB=1` on a preview deployment, CP35) and note the tier and FPS.

**Screenshots:** `art/review/cp10/` (high, low, low close-up, mobile low, mobile window, detected). The low tier loses the brick normal detail but keeps the composition and a findable current window.

**Issues found and fixed:**
- **Stuck return.** Under full e2e load, GSAP lag smoothing stretched the return past 60 s and the test failed. Lag smoothing is now off (D60).
- **Prettier on vendored data.** Prettier flagged the vendored benchmark JSON; it is now ignored.

**Results (actually run):**
- `npm run check` ✅ 103 unit tests.
- `npm run test:e2e` ✅ 223 passed, 38 skipped. This includes the new `lab-tiers.spec.ts`: the low tier fetches only `building-low` and the `-low` lightmaps, and the guard only steps down.

**Decisions:** D60.

**Next checkpoint:** CP11 — Poster, loading and non-WebGL fallback.

## CP09 — Camera rig and the opening timeline (2026-12-24)

**Done:**
- `src/scene/camera/CameraRig.tsx` (replaces `ShotCamera`); `pose.ts` + test: current and window shots, approach path, drift, parallax.
- `src/scene/timelines/beats.ts` and `opening.ts` + test; `src/scene/interaction/sequence.ts` and `WindowPicking.tsx`.
- `src/ui/useReducedMotion.ts`.
- Lab: `ReaderStub.tsx` (DOM "Open tonight's window" control, scrim, reader stub, Escape = back) and the `__scenePhase` / `__selectWindow` test hooks.
- `gsap` 3.15.1 installed (D4).

**Verified:**
- `art/review/cp09/`: frames at 0 / 0.7 / 1.4 / 2.1 / 2.8 / 4.3 s and the return midpoint, on a GPU build. They show `current` → the approach rising to the sill → the casement opening → the scrim and reader.
- e2e `lab-opening.spec.ts`:
  - the full sequence by keyboard records exactly idle → approaching → reading → returning → idle;
  - a fast back mid-approach gives idle → approaching → returning → idle;
  - reduced motion gives idle → reading.
  - It ran 3× repeated with 4 workers: 9/9 passed.
- **Not done:** a screen recording (no recorder in this environment). The frame series stands in for it.

**Issues found and fixed:**
- **Slow-frame clock.** Under parallel load the software-GL frame clock is slow and GSAP lag smoothing stretches the timeline, so polling missed short phases. The tests now record every phase change inside the page.
- **GSAP reversal sign.** GSAP reports reversal as a negative time scale; the unit test now checks the absolute value.

**Results (actually run):**
- `npm run check` ✅ 97 unit tests.
- `npm run test:e2e` ✅ 221 passed, 34 skipped.

**Decisions:** D59.

**Next checkpoint:** CP10 — Quality tiers and the mobile composition.

## CP08 — Hero window and hero room (2026-12-24)

**Done:**
- Hero room and window rig: `art/scripts/hero_room.py` and `kit/hero.py` → `art/blender/hero-room.blend` (LFS), built with `npm run art:hero`.
  - Room: a lamp on a side table, an armchair, a bookcase with books, a rug and a picture.
  - Casement leaves on hinge pivots; curtains with an `Open` shape key.
  - Baked 2700 K lamp light.
- Runtime:
  - `HeroWindow.tsx`: placement from the slot locator, the one point light and the spill card;
  - `HeroRoom.tsx`: deferred load;
  - `heroSetup.ts`, `materials/heroMaterials.ts`;
  - `materials/windowLight.ts` + test (dormant/expectant/current/open);
  - `hideSlot` in `windowInstances.ts`.
- Lab: `?hero=dormant|expectant|current|open`.
- Shared bake helpers moved into `kit/bake.py`.

**Visual review** (`art/review/cp08/`: far, mid and close, plus each state and an inside view):
- From the establishing shot the current window is found by its warm sill spill, not by a highlight or outline.
- At `window:<slot>` the room reads as a lived-in room (lamp, chair, table, picture), and the casement opens outward.
- **Not yet done:** the hallway test with at least 2 people (acceptance §15.2) needs real people. It is folded into the owner's G1 review.

**Issues found and fixed:**
- **Hinge pivot.** Meshopt re-centred the leaf meshes; hinge empties now serve as pivots.
- **Overexposure.** A 2.2 cd point light floodlit the brick and the room. The light is now 0.35 cd and the room gain 0.45.
- **Stale server in the review loop.** An old server still held the port; it was restarted.
- **e2e timeout.** The slot-state lab test timed out under parallel load. Its timeout is now 120 s, and its draw-call cap is 90 (60 measured).

**Results (actually run):**
- `npm run check` ✅ 89 unit tests.
- `npm run test:e2e` ✅ 218 passed, 28 skipped.

**Decisions:** D58.

**Next checkpoint:** CP09 — Camera rig and the opening timeline.

## CP07 — Environment and atmosphere (2026-12-24)

**Done:**
- City and neighbour silhouettes: `art/scripts/build_city.py` → `art/blender/city.blend` (LFS) → `city.<hash>.glb`, via `npm run art:city`.
- `src/scene/environment/`:
  - `City.tsx`;
  - `Atmosphere.tsx` (linear fog);
  - `skyMaterial.ts` + `Sky.tsx` (clouds, `still`);
  - `wetGround.ts` (wet-patch roughness + sky PMREM on road and pavement).
- `src/scene/post/Effects.tsx` (tier-gated) + `ExposureEffect.ts`.
- `src/scene/tier.ts` and `src/scene/features.ts` (+ test).
- Fog support in the window shader.
- Per-tier DPR cap; camera far plane 3,000 m.
- Lab: `?off=post,fog,city,clouds,wet` and `?tier=high|medium|low`. The probe counts all passes.
- `optimize.mjs` gained explicit `--assign-tf srgb` (Blender PNGs carry an ICC profile that `ktx` rejects) and building-only lightmap and interior steps.

**Measurements (actually run; uncapped frame time, Apple M1, Chromium ANGLE Metal, 1600×900):**

| Configuration | DPR | Median frame time |
|---|---|---|
| Everything off | 2 | 9.36 ms |
| Environment without post (city + clouds + fog + wet) | 2 | 11.49 ms (**+23%**, budget ≤ 25% ✅) |
| Full high tier | 2 | 22.31 ms (≈45 FPS) ❌ |
| Full high tier | **1.5** (now the cap) | **12.11 ms** (≈82 FPS) ✅ |
| Medium tier | 2 | 15.38 ms |
| Low tier | 2 | 11.55 ms |

Before tuning, post took 33.5 ms. It used 4× MSAA in the composer and full-resolution bloom; both were reduced.

Draw calls: 34 per frame, all passes included. Triangles: 38.6k. Assets: city GLB 61 KB.

**Visual review (guide §15; `art/review/cp07/`, with `off-*.png` variants):**
1. Real building at night: ✅ The city layers separate in depth through the haze, soft clouds move behind, and the building sits in a place.
3. No bloom wash; facade detail around lit windows stays readable: ✅ (2× crop checked).
5. No neon, purple gradients, flares or particle soup: ✅

**Known gaps:**
- The foreground street is still very dark: the lit-window puddle reflections were dropped (D57).
- The neighbour reads as a flat dark slab, which matches the spec's "silhouette only".
- Optional rain and the foreground tree and neighbour edge (spec §9 "optional") were not done.

**Issues found and fixed:**
- **Sky disappeared:** `ShotCamera` set `far = 600`, which clipped the 1,500 m sky dome and the far city layer.
- **FogExp2** did not separate the layers, so the fog is linear.
- **Post too expensive:** reduced as above, and the DPR is capped.
- **Reflector black:** drei's reflector stays black without scene lights, so it was dropped.
- **Draw calls under-reported:** the lab probe counted only the composer's last pass.

**Results (actually run):**
- `npm run check` ✅ 86 unit tests.
- `npm run test:e2e` ✅ 218 passed, 28 skipped by design. The lab draw-call caps now count every pass (≤ 60; high tier budget < 150).

**Decisions:** D57.

**Next checkpoint:** CP08 — Hero window and hero room.

## CP06 — Windows: glass, interior mapping and slot states (2026-12-23)

**Done:**
- Blender:
  - frame kit with 3 variants (`kit/frames.py`), with outer frame, transom, meeting stiles and sash rails;
  - `DOOR_<slot>` locators for the 33 loggia balcony doors;
  - bake-only stand-ins are dropped on export;
  - `render_interiors.py` + `kit/rooms.py`: 8 rooms (sofa, bed, kitchen and desk layouts, lamps, pictures, varied paint), atlas plus `interiors.json`.
- Pipeline:
  - `optimize.mjs` encodes the interior atlas (218 KB KTX2) and keeps leaf nodes;
  - `npm run art:interiors`, `art:slots` (`gen_slots.ts`), `art:check` (now also checks that the generated file is current) and `art:check:runtime`.
- Shared:
  - `fromGltf.ts` (pure parser, tested);
  - generated `building.generated.ts`;
  - `catalog.ts` now derives from it.
- Scene:
  - `materials/interiorMapping.ts`, `materials/glass.ts`, `materials/kelvin.ts`;
  - `building/windowSlots.ts` (locators → matrices, door offsets, frame kit), `windowInstances.ts` (instancing and state application), `Windows.tsx`, `slotStates.ts`;
  - `Building` now renders the windows.
- Lab:
  - `SlotPanel.tsx`: choose a slot and a state, a mock with 1 current window plus archived ones, and a reset;
  - `?cam=px,py,pz,tx,ty,tz,fov` sets a fixed camera for parallax checks.

**Measurements (actually run):**

| Measure | Result | Notes |
|---|---|---|
| Draw calls | **21** | Building 15 + windows 1 + doors 1 + frames 3 + sky 1 |
| Triangles | 36,496 | |
| Runtime assets | 3.6 MB | GLB 2,733 KB + lightmaps 721 KB + interior atlas 218 KB. Windows plus atlas are within the 1.0 MB budget |
| Lit share | 33 of 143 (23%) | |

**Visual review (guide §15; `art/review/cp06/`):**
1. Real building at night: ✅ The facade reads as lived-in: real frames, furniture and lamps visible inside, sheer curtains, dark panes reflecting the sky.
2. Current window found in 3 s: ⚠️ It is the brightest and warmest window with its curtain open, but on its own it does not yet stand out at the establishing shot. That is expected: CP08 adds its dynamic light and the facade spill.
3. Detail around lit windows: ✅
4. **Glass depth: ✅** Parallax is verified from two viewpoints (`parallax-left.png` / `parallax-right.png`): the opposite side walls come into view.
5. No neon or diorama look: ✅
6. Frame rate: 60 FPS on the M1 (not re-measured uncapped).
7. Motion: TV flicker and expectant breathing are frozen by the `still` prop (reduced motion is wired in CP10/11).
8. Text: n/a.

**States** are distinguishable but restrained:
- dark: glass reflection only;
- inhabited: warm room;
- archived: dim and cooler, curtain drawn;
- current: brightest, 2700 K, curtain parted;
- expectant: slow, faint breathing.

**Issues found and fixed:**
- gltf-transform `prune()` removed the empty locator nodes. It now keeps leaves, and the runtime GLB is checked.
- The balcony-door holes showed the lightmapped void. Doors are now instanced and share their room.
- `catalog.ts` lost its constants during the rewrite, and the new cross-check test caught it.
- The Prettier check flagged a stray screenshot script in the repo root; it was moved out.

**Results (actually run):**
- `npm run check` ✅ 85 unit tests (new: `fromGltf`, catalog cross-check and lit share, slot states).
- `npm run test:e2e` ✅ 218 passed, 28 skipped by design (new: lab slot-state toggles, no page errors, ≤ 30 draw calls).
- `npm run art:check` + `art:check:runtime` ✅

**Decisions:** D56.

**Next checkpoint:** CP07 — Environment and atmosphere.

## CP05 — Night lighting and baked lightmaps (2026-12-23)

**Done:**
- `art/scripts/kit/night.py`:
  - the static lived-in pattern, about 25% of slots in 3 temperature buckets, exported as slot extras `lit` and `kelvin`;
  - emissive stand-in panes behind lit windows, which replace the glass placeholder there;
  - 3 lit stair landings;
  - 2 street lamps;
  - pavement, kerb, road and far ground, tiled so they pack well in the atlas.
- `art/scripts/kit/lightmap.py`: UV2 groups. Facade 2048², street 1024², context 512².
- `art/scripts/bake_lightmaps.py`:
  - Cycles DIFFUSE bake (direct + indirect, no albedo) on the Metal GPU, 256 samples, fixed seed;
  - night world fill, 3000 K spot lamps, normal maps flattened during the bake;
  - 99.7th-percentile normalisation, sRGB 8-bit PNG plus `meta.json`.
- `optimize.mjs` encodes the lightmaps as ETC1S KTX2 with hashed names, and writes their intensity to the manifest.
- `npm run art:build` now includes the bake.
- Runtime:
  - `useLightmaps` and `lightmapMaterials.ts`: per-mesh material clones, UV2, an idempotent look multiplier;
  - `Sky.tsx`: the spec §7 gradient plus city glow;
  - AgX tone mapping, `look.ts` defaults (exposure 1.2, emissive 0.45);
  - **all runtime lights removed**.
- `/lab/scene?panel=1`: look-dev panel with exposure, lightmap and emissive sliders, plus a 32-bin luminance histogram with a crushed-black percentage.

**Measurements (actually run, Apple M1, Chromium ANGLE Metal):**

| Measure | Result | Notes |
|---|---|---|
| Bake time | facade 165 s, street 18 s, context 6 s | |
| Lightmaps | facade 578 KB, street 117 KB, context 26 KB = **721 KB** | Budget ≤ 2.0 MB |
| Building GLB | 2,733 KB | |
| Draw calls | 20 | |
| Triangles | 21,096 | |
| Frame rate | 60 FPS (vsync) | |
| Uncapped frame time, 1600×900 @2× | CP04 9.95 ms median (runs 4.20 / 9.95 / 9.99), CP05 **8.61 ms** (8.57 / 8.61 / 8.74) | Not slower: removing the runtime lights more than offsets the lightmaps. The CP04 build ran from a temporary worktree |
| Histogram at the establishing shot | about 30% of pixels in the darkest bin | Mostly sky and road; the facade sits in bins 1–5 |

**Visual review (guide §15; `art/review/cp05/`):**
1. Real building at night: ✅ largely. Dark-but-readable brick and concrete, warm lived-in windows, spill on loggia reveals and ceilings, lamp pools on the ground floor, lit stair landings.
2. Current window found in 3 s: n/a (CP08).
3. Facade detail around lit windows: ✅ no bloom, frames and reveals are visible.
4. Glass depth: ❌ lit panes are flat emissive stand-ins (CP06).
5. No neon or diorama look: ✅
6. FPS: ✅ on M1; devices in CP10.
7. Motion: n/a.
8. No text over busy geometry: ✅ the left third is dark sky.

**Known gaps:**
- The road reads nearly black at the spec's dark asphalt albedo. Wet-patch reflections are planned for the high tier.
- The facade atlas is 2K, not 4K (D55, budget-driven).

**Issues found and fixed:**
- Mixing CPU and GPU made the bake 4× slower, so it now uses the GPU only.
- Normal-map detail was being baked in, so normals are flattened during the bake.
- The 150 m road was one island and wasted the street atlas, so the ground is tiled.
- The emissive multiplier compounded on each re-render because the memo dependency changed every render. The lightmap result is now memoised and the base intensity is stored in `userData`.
- `/lab/scene` used `searchParams` outside Suspense under Cache Components; it now uses `useSearchParams` inside Suspense.
- The panel's sliders had no accessible name (the `<output>` took it), so each now has an `aria-label`.

**Results (actually run):**
- `npm run check` ✅ 77 unit tests.
- `npm run test:e2e` ✅ 217 passed, 26 skipped by design. New:
  - the lightmap KTX2 loads;
  - the look-dev panel has labelled sliders and a histogram.

**Decisions:** D55.

**Next checkpoint:** CP06 — Windows: glass, interior mapping and slot states.

## CP04 — Materials, textures and optimization pipeline (2026-12-23)

**Done:**
- CC0 texture sets Bricks051 and Concrete034 from ambientCG: 1K colour, normal and roughness, logged in `art/textures/LICENSES.md`.
- Kit (`art/scripts/kit/geometry.py`):
  - world-space planar UVs per material tile size;
  - textured PBR materials, with normal-map strength 0.8;
  - a `COLOR_0` vertex colour for the luminance tint toward the spec albedo, plus grime: ground darkening, sill rain streaks, panel variation, patch repairs and dirty parapet tops. The grime rules live in `build_building.py`.
- `art/scripts/optimize.mjs`:
  - dedupe, prune (keeps attributes), weld;
  - KTX2 via `ktx create`: ETC1S for colour and roughness, UASTC + Zstd for normals, mipmaps;
  - Meshopt compression and content-hashed names, recorded in `src/scene/assets.manifest.json`.
- `npm run art:build` now covers build → export → check → optimize, and `npm run art:optimize` runs the last step alone.
- Runtime:
  - `src/scene/loaders.ts`: a shared KTX2 transcoder and the Meshopt decoder;
  - `Building.tsx` uses them;
  - `assets.ts` reads the manifest;
  - the Basis transcoder is in `public/assets/basis/`.
- The temporary light rig is now genuinely neutral (white).
- `docs/art/PIPELINE.md`: tools, steps and encodings.
- Tool: KTX-Software 4.4.2, unpacked from the signed, notarized Khronos pkg into `~/.local/ktx-4.4.2`. There was no system install and no sudo.

**Measurements (actually run):**

| Measure | Result | Notes |
|---|---|---|
| Raw export | 7,221 KB | |
| Runtime GLB | **2,557 KB** (`building.5a89abbe86.glb`) | Textures ≈ 2.2 MB (two UASTC normals ≈ 1.7 MB of it), geometry ≈ 0.4 MB. High-tier allowance for the building plus facade textures: 1.5 + 2.6 MB |
| Draw calls | 12 | |
| Triangles | 18,998 | |
| GPU textures | 7 | |
| Frame rate | 60 FPS desktop and mobile viewport | Chromium, ANGLE Metal, Apple M1 |
| Determinism | Two full pipeline runs gave the same hash | |

**Visual review (guide §15; `art/review/cp04/`):**
- ✅ **Materials read distinctly under neutral light.** Warm red-brown stretcher-bond brick, grey formwork concrete, dark steel rails, visible drip streaks under the sills, darker ground floor.
- ❌ Not yet night (CP05).
- ❌ Glass is still an opaque placeholder (CP06).
- Loggia ceilings look too bright under the temporary sky light. The CP05 bake resolves this.

**Issues found and fixed:**
- **Vertex colours stripped:** gltf-transform `prune()` drops vertex colours by default, which made the first render blue-grey. It now runs with `keepAttributes`, and the stray `COLOR_1` is removed.
- **Brick desaturated:** a per-channel tint washed out the brick, so the tint is now luminance-only.
- **`/lab` 404:** the lab gate is evaluated at build time, so a build needs `ENABLE_LAB=1`. The Playwright webServer already sets it.

**Results (actually run):**
- `npm run check` ✅ 77 unit tests.
- `npm run test:e2e` ✅ 216 passed, 24 skipped by design. The lab-scene test now matches the hashed GLB and checks draw calls and triangles.

**Decisions:** D54.

**Next checkpoint:** CP05 — Night lighting and baked lightmaps.

## CP03 — Blender blockout and modular kit (scripted) (2026-12-23)

**Done:**
- `art/scripts/build_building.py` + `art/scripts/kit/` (`spec.py` dimensions, `geometry.py` per-material box kit, `facade.py` facade grammar with a generic wall-with-openings, `slots.py` identity rules): frame bands and columns; brick infill with recessed openings (0.22 m reveal), sills and lintels; three loggia bays with slab, parapet, steel rail, back-wall window + balcony door; the ground floor with a recessed entrance, canopy and shutter; the stair tower with landing slits and lift room; the roof parapet, two water tanks on stands, an antenna, vents; 143 slot locators with the spec's extras and axes.
- `art/scripts/export_glb.py` (headless, Y-up, extras) → `public/assets/models/building.glb`. `art/scripts/check_nodes.ts` (names, extras, count, eligibility = TS catalog). `npm run art:build` / `art:check`.
- Scene: `src/scene/SceneRoot.tsx` (temporary neutral light, ground plane), `src/scene/building/Building.tsx`, `src/scene/assets.ts` (URLs from `NEXT_PUBLIC_ASSET_BASE_URL`), `src/scene/camera/shots.ts` + `ShotCamera.tsx` (establishing shot with lens shift, desktop and portrait), `src/scene/debug/StatsProbe.tsx` (lab only).
- `/lab/scene` (dev and e2e build only, like `/lab/ui`). The plan named `src/app/lab/page.tsx`; a sub-route keeps `/lab/ui` alongside.
- Git LFS for `.blend` (`.gitattributes`). Dependencies: three, R3F, Drei (D3, D52).

**Measurements (actually run):** GLB 1,038 KB raw (budget ≤ 1.5 MB high tier, before CP04 optimization) · **12 draw calls** · **18,998 triangles** (budget < 450k) · 1 texture · **60 FPS** in Chromium with ANGLE Metal on Apple M1 at 1600×900 (vsync-capped). Headless software rendering (SwiftShader) gives 8 FPS, which is not representative. Real-device tiers are measured in CP10.

**Visual review (guide §15, screenshots in `art/review/cp03/`):**
1. Reads as a residential block at the establishing shot: ✅ for massing (12 storeys, a regular grid, loggia rhythm, stair tower, ground-floor entrance). It is **not yet "at night"**: neutral light, flat colours (by design until CP04 materials and CP05 baked light).
2. Current window found in 3 s: n/a until CP06/CP08.
3. Facade detail around lit windows: n/a (no lit windows yet).
4. Glass depth: ❌ by design (opaque placeholder until CP06).
5. No neon, gradients, flares, particles or diorama: ✅, although the flat untextured look is toy-like until CP04/CP05.
6. FPS on target: ✅ on M1; devices in CP10.
7. Motion and reduced motion: n/a (static camera).
8. No text over busy geometry: ✅ on desktop (the left third is free); mobile text placement comes with CP09/CP10.

**Results (actually run):** `npm run art:build` ✅ (rebuild byte-identical: the SHA-1 matches before and after) · `npm run check` ✅ 77 · `npm run test:e2e` ✅ 216 passed, 24 skipped by design (new: the lab scene loads the GLB, ≤ 20 draw calls, < 450k triangles, stage `aria-hidden`).

**Decisions:** D52 (generation, node names), D53 (mobile shift 0.24 instead of 0.10).

**Next checkpoint:** CP04 — Materials, textures and optimization pipeline.

## CP32 — Performance pass (DOM part; scene measurements after G1) (2026-12-23)

**Done:**
- Measured first-load transfer per route with fresh contexts, and ran Lighthouse (mobile) against a production build with production-like env. Results are in `docs/art/PERFORMANCE.md`. Both measured pages score **performance 100, accessibility 100, LCP 0.9 s, CLS 0**. First-load JS is about 186 KB compressed, essentially the framework runtime.
- Proposed budget: first-load JS excluding the scene chunk ≤ 200 KB compressed.
- Fixed: missing favicon (`src/app/icon.svg`, a single lit window) that caused a console 404.
- Fixed: stack frames in error reports kept absolute paths. The scrubber now keeps only `file:line:col` (new unit test).
- **CP33 gap closed:** the Lighthouse run against a misconfigured server showed `onRequestError` firing and logging scrubbed JSON lines. The scrubbing worked: the user text marker was replaced with `[text]`.

**Not done (blocked):** bundle isolation of the scene chunk, the asset budget audit, real-device FPS and draw calls. All need the scene (after G1). Real-device Lighthouse needs a deployed URL (CP35).

**Results (actually run):** `npm run check` ✅ 77 unit tests · `npm run test:integration` ✅ 70/70 · `npm run test:e2e` ✅ 215 passed, 22 skipped by design.

## CP33 — Observability and privacy-safe analytics (PARTIAL: needs a Sentry DSN and Q11) (2026-12-23)

**Done (no account needed):**
- `src/shared/observability/scrub.ts(+test)`: an error-report scrubber. Story text in quoted or sentence form is removed, query strings are dropped, length is capped.
- `src/instrumentation.ts`: `onRequestError` writes scrubbed JSON error lines to the server log.
- `src/shared/analytics/events.ts` + `track.ts(+test)`: a closed, strict event vocabulary (`window_opened`, `reader_completed`, `response_revealed`, `submission_sent`, `response_sent`, `report_sent`, `quality_tier`, `fps_bucket`, `webgl_context_lost`) and FPS buckets. Payloads with any extra field are dropped.

**Not done (blocked):**
- Sentry SDK and its acceptance test ("a test error appears in Sentry without story text"): needs a DSN (D51).
- An analytics transport and wiring events into components: needs Q11.
- WebGL context-loss and tier/FPS beacons: need the scene (after G1).
- External uptime monitor on `/api/health` around 03:17: needs hosting (CP35).
- `onRequestError` was built and type-checked, but **not observed firing in a real error**; that is verified with the Sentry wiring.

**Results (actually run):** `npm run check` ✅ 76 unit tests · `npm run test:integration` ✅ 70/70 · `npm run test:e2e`: first run 214 passed and 1 failed (the policies link test on WebKit under load; it passed 24/24 alone). The test now waits for the page to settle; the full rerun ✅ 215 passed, 22 skipped by design.

## CP29 — Release guard job and alerts (2026-12-23)

**Done:**
- `src/server/release/guard.ts` (`runGuard`), `src/server/release/prune.ts` (retention), `src/server/alerts.ts` (webhook + log).
- `src/app/api/cron/release-guard/route.ts` (bearer secret), `src/app/api/health/route.ts`.
- `vercel.json` crons (hourly, 02:30, 03:20 UTC).
- Env: `CRON_SECRET` (required in production), `ALERT_WEBHOOK_URL` (optional), documented in `.env.example`.

**Results (actually run):** `npm run check` ✅ 70 unit tests · `npm run test:integration` ✅ 70/70. Five new tests: fill inside 6 h and idempotent on a second run; no early fill but a week warning; empty schedule + empty reserve → holding + alert + nothing invented; a missed run never publishes into an opened cycle; retention prune (old hashes, old rate rows, withdrawn and 90-day rejected submissions; published moments kept; a second run does nothing). `npm run test:e2e` ✅ 215 passed, 22 skipped by design. New e2e: health; guard 401 without or with a wrong secret; guard runs with the secret ("manual invocation").

**Resolved:** the CP34 privacy draft's retention promises are now implemented (D50).
**Open:** Q17 email alerts (need an email provider); Q19 hosting decides whether hourly cron needs Vercel Pro or an external scheduler.

## CP28 — Scheduling, reserve and emergency takedown (2026-12-23)

**Done:**
- `src/shared/slots/catalog.ts` + `assign.ts(+test)`: a provisional slot catalog and the §5.3 seeded scatter (D49).
- `src/server/release/schedule.ts`: `scheduleMoment` (future cycles only; approved, unscheduled moments; slot assigned), `replaceScheduled` (replace or clear before release, slot kept), `takedown` (atomic remove + withdraw + optional reserve replacement for today), `reserveQueue`, `moveReserveToTop`, `getSchedule` (next 30 cycles with gaps). Every change writes an audit row in the same transaction.
- Migration `0003_reserve_position.sql`.
- `/editor/schedule`: a 30-cycle table with gaps highlighted ("Empty · holding state", which previews the public holding text), Schedule/Replace per row, and the reserve queue with "Move to top". The review page gains an **Emergency takedown** panel (replacement choice + typed confirmation).
- E2E setup pre-creates the operator's user row (parallel first sign-ins raced on the unique email).

**Results (actually run):** `npm run check` ✅ 69 · `npm run test:integration` ✅ 65/65 (8 new: scheduling with slot and audit; refusal of unapproved, removed, double-scheduled, taken and past cycles; replacement keeps the slot; clearing; no replacement after opening; takedown of the current window opens the top reserve atomically in a new slot; archived takedown has no replacement; an unreleased takedown is refused with nothing changed; 30-day schedule with gaps) · `npm run test:e2e` ✅ 208 passed, 20 skipped by design (a takedown removes a published moment from its page, the archive and the audit shows it; the schedule shows 30 cycles and the reserve).

**Owner review:** the slot rules implement BUILDING_SPEC §5.3, which is still awaiting approval (Q4 assignment order: scattered was chosen as recommended).

## CP27 — Moderation queues and audit (2026-12-23)

**Done:**
- `src/server/moderation/transitions.ts(+test)`: the allowed moves for moments, responses and reports (D48).
- `src/server/moderation/service.ts`: `decideMoment` (review, approve, reject, hold, request changes with a contributor note, remove), `editMoment` (light edit; the original is kept), `setReserve`, `setSource`, `decideResponse`, `decideReport` (action → removes the target in the same transaction). Every change takes a row lock and writes its `moderation_events` row in the same transaction.
- `src/server/moderation/queues.ts`: operator-only read models (the submission queue by status, the review detail with release and history, pending responses, open reports with target text, the audit log with operator emails).
- `/editor` overview with queue sizes; `/editor/submissions` (filters), `/editor/submissions/[id]` (decide, request changes, reserve, relabel, light edit, history), `/editor/responses`, `/editor/reports`, `/editor/audit`. Server actions in `src/features/editor/moderationActions.ts` all start with `requireOperator()`.
- The magic-link outbox now hands each link to one reader (parallel e2e sign-ins).

**Results (actually run):** `npm run check` ✅ 66 · `npm run test:integration` ✅ 57/57 (10 new: every decision allowed or forbidden with its audit row, hold withdraws an unreleased schedule, a released moment cannot be held, light edits keep the original, reserve needs approval, no relabeling into "submission", report action removes the target atomically, dismiss leaves it alone) · `npm run test:e2e` ✅ 202 passed, 20 skipped by design. The e2e covers: a visitor submits, the operator requests changes, the contributor sees the note via the receipt, the operator rejects, and the audit shows the actor and action. Also covered: response and report queues reachable; every editor page and a raw POST are redirected without a session.

**Issues fixed:** the editor nav overlapped on mobile (links are now full-height targets). The e2e tag first contained a digit run, which the contact-detail check correctly rejected as a phone number.

**Not covered by e2e (on purpose):** approving a response or removing via a report changes the shared seeded window that other parallel tests count. Those paths are covered by integration tests.

## CP26 — Operator authentication (2026-12-23)

Built while the owner was away, with Q16 still open: both sign-in options exist, chosen by configuration (D47). **Owner review requested.**

**Done:**
- `src/server/db/schema/auth.ts` + migration `0002_auth.sql`: the Better Auth tables (`user`, `session`, `account`, `verification`) and the `operators` allow-list.
- `src/server/auth/`: `auth.ts` (Better Auth, Drizzle adapter, telemetry off, 12 h sessions, GitHub if configured, magic link outside production, allow-list hooks on user and session creation), `operators.ts` (normalize, add, revoke, check), `outbox.ts` (dev/e2e magic-link outbox), `requireOperator.ts` (session + allow-list on every call).
- `src/app/api/auth/[...all]/route.ts`; `src/app/api/dev/outbox/route.ts` (404 in production).
- `src/proxy.ts`: a cookie-presence gate for `/editor/*`.
- `/editor/sign-in` (magic-link form with an identical answer for anyone, GitHub button when configured, rate limit 10/hour); `/editor` (gated layout + overview placeholder + sign-out).
- `npm run operator:add|revoke -- <email>`; the e2e global setup adds `operator@example.test`.
- Env: `BETTER_AUTH_SECRET` (required in production), `GITHUB_CLIENT_ID/SECRET` (paired), documented in `.env.example`. The e2e server now receives `NEXT_PUBLIC_SITE_URL` = its own origin, so auth links point to the right port.

**Dependency:** `better-auth` 1.7.31 (D9).

**Results (actually run):** `npm run check` ✅ 62 · `npm run test:integration` ✅ 47/47 (allow-list normalization and revocation; no link or user for non-operators; a session for an operator; no new session after revocation) · `npm run test:e2e` ✅ 193 passed, 20 skipped by design (unauthenticated redirect, forged cookie rejected, identical answer for non-operators with no link, magic-link sign-in → editor → sign-out → gate again).

**Open (owner):**
- Q16, the production delivery: a GitHub OAuth app, or an email provider for magic links. Until then a production deployment can sign in only with GitHub credentials.
- "Editor actions fail without a session even if called directly" will be tested in CP27, where the first editor actions exist. Every one calls `requireOperator()`.

## CP31 — Accessibility pass (DOM; scene part after G1) (2026-12-23)

**Done:**
- `tests/e2e/a11y.spec.ts`: axe with the WCAG 2.0/2.1/2.2 A+AA tags on **all 10 public routes** (home, archive, an archived moment, leave, receipt, about, guidelines, privacy, an unreleased date, an unknown route). It runs with reduced motion off and on, on all 3 projects. **Result: zero violations of any impact.**
- Reduced motion: every animation and transition is at most 0.01 s (checked with the dialog open).
- Keyboard-only walkthroughs (desktop): Flow A/B (home → today's window → back), C/D (archive → archived moment), E (reveal a response, focus moves to it, respond), F (leave a moment). Report flows are covered in `report.spec.ts`. Focus is visible on every tab stop of the reader.
- **Issue found and fixed:** without JavaScript, streamed pages sat on their loading message forever. The fallbacks now carry a `<noscript>` notice (D45).
- **Test reliability:** the recurring WebKit "flake" was rate limiting, because all browsers share one IP. Each submitting test now has its own requester (D46). The archive keyboard test now waits for the streamed list before tabbing.

**Not done (honest):**
- **VoiceOver** (macOS and iOS) needs a manual session by a person. It has not been run, so the acceptance criterion "completed with VoiceOver" is **open**.
- Flow G (operator) does not exist yet (CP26–CP28).
- The scene half (canvas `aria-hidden`, simple-mode toggle, WebGL-off audit with the real poster) waits for G1. Color-only signals: none were found in the DOM UI, where every state has text.

**Files:** `tests/e2e/a11y.spec.ts`, `tests/e2e/requester.ts` (new), `src/ui/NoScript/NoScript.tsx` (new), fallbacks in `src/app/(experience)/m/[cycleDate]/page.tsx`, `src/features/archive/ArchiveIndex.tsx`, `src/features/release/CurrentWindow.tsx`, the submitting e2e specs, `playwright.config.ts`.

**Results (actually run, machine idle):** `npm run check` ✅ 61 · `npm run test:integration` ✅ 43/43 · `npm run test:e2e` ✅ 181 passed, 20 skipped by design, **two consecutive full runs**. Earlier runs under heavy machine load (load average about 45 on 8 cores) timed out; they are not counted.

## CP34 — Editorial pages and policy texts (DRAFTS, awaiting owner review) (2026-12-23)

Done out of stage order, at the owner's request ("continue with another"), while CP26 waits on Q16. Its only dependency, CP23, is met.

**Done:**
- `/guidelines` (04 §2, §4, §5, §9): what to share, what is never published, how moments are chosen and edited, English only (Q9) and 16+ (Q18), the labeling of editorial and fiction stories, and how to report.
- `/privacy` (04 §3, Q18 defaults): no account to read, no trackers, "anonymous is not untraceable", the monthly-rotating one-way hash with no IP stored, and retention. The hash is deleted after 30 days, unselected moments after 90 days, and withdrawn moments promptly. It also covers the audit record, withdrawal and reporting.
- `/about`: adds "Why 03:17 UTC" (one shared instant, local time shown) and a responses/rules/privacy section.
- Consent text **v2** (`CONSENT_VERSION = 2026-12-v2`): adds "at least 16, in English" and links to the guidelines and privacy policy.
- `DraftNotice` on the policy pages until approval (D44).

**Not done, needs the owner:** an "opening collection" label. Editorial seed moments are currently labeled "Editorial story" and fiction "Fiction" (04 §9). If launch content is grouped as an "opening collection" (Q20), choose the wording, for example "Opening collection · written by the editors".

**Honesty caveat (resolved in CP29, D50):** the privacy text describes the retention **policy**. The automatic deletion jobs (hash pruning, the 90-day deletion of unselected moments) are not built yet. They belong in CP29 (pruning). The deletion of withdrawn rows is not implemented either: a withdrawal currently changes the status only. Both must exist before the drafts are approved, or the text must change.

**Files:** `src/app/(experience)/{guidelines,privacy}/page.tsx` (new), `src/app/(experience)/about/page.tsx`, `src/app/(experience)/quiet.module.css`, `src/features/editorial/DraftNotice.tsx(+css)`, `src/features/submission/ConsentNotice.tsx`, `src/shared/schemas/submissions.ts`, `tests/e2e/policies.spec.ts`.

**Results (actually run):** `npm run check` ✅ 61 unit tests · `npm run test:integration` ✅ 43/43 · `npm run test:e2e`: first run 109 passed and 1 failed (a WebKit timeout in the leave-moment flow; the full run took 4.2 min instead of about 1.4 min). That test passed 3/3 alone, and the full rerun was ✅ 110 passed, 10 skipped by design. This is the same WebKit-under-load flake as CP20.

**Acceptance:** requires owner approval of the texts, and qualified legal review of the privacy policy (Q18: jurisdiction, GDPR, takedown contact).

## CP25 — Reporting (2026-12-23)

**Done:**
- `src/server/reports/service.ts`: `createReport` stores an `open` report only for public targets (published moment by cycle date; approved response whose moment is published). Others are ignored with the same visible result (D43).
- `src/server/release/service.ts`: `getPublishedMomentRef`, the single "published moment" lookup now used by responses and reports.
- `src/shared/schemas/submissions.ts`: `reportSchema` gains a reason error message, an optional normalized note (≤ 500) and the honeypot.
- `src/features/reports/`: `submitReport` action (validate → rate limit 20/day → service, no Turnstile: D43) and `ReportDialog` on the native dialog primitive: open → choose one of four reasons → send. Optional note. Calm confirmation inline and in a live region; focus returns to the trigger.
- "Report this moment" in the reader footer; "Report this response" under each response, as quiet text actions.

**Files:** the above, plus `src/features/reader/MomentReader.tsx(+css)`, `src/features/responses/ResponseList.tsx`, `tests/integration/reports.test.ts`, `tests/e2e/report.spec.ts`. No new dependencies; no schema change.

**Results (actually run):** `npm run check` ✅ 61 unit tests (run twice) · `npm run test:integration` ✅ 43/43 · `npm run test:e2e` ✅ 98 passed, 10 skipped by design (desktop-only keyboard tests). Covered: 3-interaction report, reason required, keyboard-only report of a response, Escape returns focus, axe clean on the open dialog, nothing about reports visible after reload.

**Issue fixed:** the ResponseList focus assertion was flaky in jsdom because focus moves in a passive effect. It now waits for focus.

## CP24 — Responses (2026-12-23)

**Done:**
- `src/server/responses/`: `dto.ts` (allow-list `{id, body}`), `service.ts` (`listResponses`, `createResponse`). Only approved responses of a **published** moment are listed; unknown, unreleased and malformed dates return null alike. Submission only during the moment's own cycle (Q5) and always `pending` (Q6).
- `GET /api/moments/[cycleDate]/responses`: paging with `hasMore`, no counts; `s-maxage=60`, not-found `no-store` (D41).
- `src/features/responses/`: `Responses` (server, streamed in its own Suspense below the reader), `ResponseList` (3 first, "Reveal another response" one at a time, focus moves to the new item, empty state, error/retry), `ResponseComposer` (opened on request, pre-moderation notice, honeypot, Turnstile, calm confirmation), `submitResponse` action (validate → Turnstile → rate limit 10/day → service).
- Archived moments show approved responses and "Responses closed when the next window opened."
- Seed: 4 approved fixture responses + 1 pending on the current window.
- Styling keeps responses subordinate: smaller muted type, below the story, no cards, avatars, names or counts.

**Files:** the above, plus `src/server/queries.ts` (`readResponses`), `src/app/(experience)/m/[cycleDate]/page.tsx`, `src/server/db/seed.ts`, `tests/integration/responses.test.ts`, `tests/e2e/responses.spec.ts`, `src/features/responses/ResponseList.test.tsx`, `src/server/responses/dto.test.ts`. No new dependencies; no schema change.

**Results (actually run):** `npm run check` ✅ 61 unit tests · `npm run test:integration` ✅ 40/40 · `npm run test:e2e` ✅ 90 passed, 6 skipped by design.

**Issues fixed:** WebKit lost focus after reveal because focus was moved in `requestAnimationFrame` before React committed; it now moves in an effect after the new item renders. The dominance test first measured the eyebrow instead of the story body.

**Decisions:** D41, D42.

## CP21 — Share links and metadata → Gate G2 (2026-12-23)

**Done:**
- Canonical URLs per moment.
- Per-moment Open Graph image (`next/og`): the title and UTC date only, **never the body** (Q21 default, so takedowns don't survive in previews). It has a single lit-window motif.
- A site-wide default image.
- Unknown and unreleased dates produce **byte-identical** generic images.
- The metadata description never contains story text.

**Bug found:** my first test compared two HTML 404 pages and passed for the wrong reason. The image route has a build-hashed suffix (`opengraph-image-<hash>`). The test now takes the real path from the page's `og:image`, asserts `200 image/png` for all three images, asserts future = unknown, and asserts real ≠ unknown.
**Note:** the image renderer uses its default sans font. Loading Cormorant for share images is a polish item for CP32. `NEXT_PUBLIC_SITE_URL` must be set in production, because the absolute `og:image` URLs use it.

## CP19 — Live release transition and countdown (DOM part) (2026-12-23)

**Done:**
- `features/release/watch.ts` (pure, unit-tested): clock offset from the request midpoint, `msUntil`, 0–20 s jitter, 5→60 s backoff, countdown and local-time formatting.
- `ReleaseWatcher`, in the chrome on every experience page:
  - Shows "Next window · **03:17 UTC** · in X h Y min (HH:MM your local time)".
  - Counts down on **server** time.
  - At the release instant plus jitter, it asks the server and transitions **only when the server reports a new cycle**, retrying with backoff otherwise. It also re-syncs on `visibilitychange`.
  - On `/` it calls `router.refresh()` (no page reload). Elsewhere a reader gets a quiet "A new window has opened. Visit it" notice and is never redirected.
  - An `aria-live` announcement accompanies both.
- **Deferred to after G1:** the `releaseSequence` lighting timeline and the idle-only camera move.

**Results:**
- Unit tests: offset maths with a client clock 10 min behind, pacing, formatting (Kathmandu 09:02, Los Angeles 19:17, Berlin 04:17).
- e2e:
  - The canonical and local labels are present.
  - A **client clock pushed past 03:17 cannot open the next window**: no notice, same link, no unreleased text.
  - A server-confirmed new cycle shows the notice with the right link and no redirect.

**Lint fixes:** React hook rules (no ref write during render; no synchronous setState in an effect).
**Test flake fixed:** a single fake-clock jump did not let the re-armed timer fire, because React renders outside the fake clock. The test now advances time in steps until the confirmed change lands. **3 consecutive full runs green (69/69 each).**

## CP20 — The archive (DOM part) (2026-12-23)

**Done:** `/archive` with `ArchiveIndex`, a chronological list grouped by UTC month, newest first. It shows previews only and links to `/m/[date]`. It has empty and error states, and it streams inside Suspense. It is the keyboard and screen-reader twin of the archived windows, and the archive used on the static tier.
**Deferred until after G1 (needs the scene):** archive slot states in 3D, the `archive-wide` shot, mobile floor-band stepping, and focus-highlights-window.
**Also fixed:** the home page showed a console 404 because the nav prefetched `/archive` before the page existed.
**Flake:** one WebKit run of the submission flow timed out at Playwright's 5 s default wait under parallel load. It passed alone and on a full rerun. The e2e `expect` timeout was raised to 10 s. Watch whether it recurs.
**Results:** e2e 57/57 passed, 6 skipped by design (desktop-only keyboard tests). Archive order, no current or unreleased entries, axe clean, keyboard open and return.

## CP15 + CP18 — Moment reader with real data, release API, caching (2026-12-23)

**Adaptation:** CP15 planned a mock data provider. Because CP17 was already done, the reader uses the real release service directly, so CP15 and CP18 were done together.

**Completed**
- `src/server/queries.ts`: request-time reads (`connection()` + React `cache`). Under Cache Components, release data can never be prerendered or cached across requests.
- `MomentReader`:
  - Shows "Today's window" or "From the archive".
  - Labels editorial and fiction moments ("Editorial story" / "Fiction").
  - Title, or "A moment from {date}" when there is none.
  - The UTC date with `<time>`, paragraphs, and return links.
  - A solid scrim behind the text.
- `/m/[cycleDate]`: a static shell plus the streamed reader. Unknown, future and malformed dates produce identical not-found output (HTTP status: see the notes).
- Home: `CurrentWindow` streams today's window, the holding state ("The window stays closed tonight."), or an error state. It never guesses.
- `GET /api/release/current` returns `{state, cycleDate, moment, serverNow, nextReleaseAt}`. `Cache-Control: public, max-age=0, s-maxage=min(60, secondsUntilNext−1)`, with **no stale-while-revalidate**. It returns 503 with `no-store` on failure.
- `src/shared/time/format.ts`: UTC date formatting, so the date is the same for every visitor.

**Build output:** `/` and `/m/[cycleDate]` are partial prerenders (static shell + streamed data); `/api/release/current` is dynamic; `/leave`, `/leave/receipt`, `/about` and `/archive` have static shells.

**Fixed during the work:** `usePathname()` in the nav needed a Suspense boundary on dynamic routes. The build failed until it was added; the fallback renders the same links without the current-page marker.

**Results:** e2e:
- In Asia/Kathmandu, Europe/Berlin and America/Los_Angeles the same window shows, with no unreleased text anywhere on the page.
- Refresh keeps the same moment, and the archived reader is marked as archived.
- Future, unknown and malformed dates look identical.
- API shape, allow-listed keys, and `s-maxage` ≤ time until the next release.

**Notes:** because the reader streams, `notFound()` renders the not-found UI with `noindex`, but the HTTP status is not guaranteed to be 404 (the static shell is already sent). This is uniform for unknown and future dates, so it leaks nothing. Revisit in CP32 if a hard 404 status is wanted for SEO.

## CP14 — Experience shell (partial) (2026-12-23)

**Done:**
- `Chrome`: wordmark home link + Archive / Leave a moment / About, with `aria-current`. It is a quiet text line, not a navbar slab, and appears on every experience page.
- The skip link now targets the content after the chrome.
- `/about` ("How it works") draft copy. It is reviewed in CP34.

**Deferred until after G1, by design:** `machine.ts`, `store.ts`, `useRouteSync`, and the simple-mode toggle. They exist to coordinate the 3D scene, so building them before the scene would mean modules with no consumer. Sound toggle → CP30.
**Results:** the nav test passes on all projects; axe is clean.

## CP23 — Leave a moment (2026-12-23)

**Completed**
- `/leave`: one focused form with an optional title, the moment with live length guidance, a hidden honeypot, the versioned consent notice (04 §7, including "anonymous is not untraceable"), a consent checkbox and a Turnstile widget (rendered only if a site key is set).
- Confirmation: "received, not guaranteed" plus a **receipt code shown once**, with a copy button.
- `/leave/receipt`: check status in plain language, read an editor's note and **resubmit**, or **withdraw** before publication. Withdrawing also withdraws a scheduled but unreleased window. A published moment cannot be withdrawn, and the page links to it instead. Status never reveals the date of an unreleased window.
- Server actions (`features/submission/actions.ts`): validate → Turnstile → rate limit → service, returning a uniform `ActionResult`. Contributor actions are written to the audit trail as actor `contributor`.
- e2e infrastructure: a dedicated `w0317_e2e` database, reset, migrated and seeded by Playwright global setup. The web server receives `DATABASE_URL`.

**Bug found and fixed:** an email address in a moment produced "Please remove links." because the domain matched the link pattern. The contact-details check now runs first, with a unit test.
**Results:**
- Unit tests 52/52.
- Integration tests 34/34, including the receipt lifecycle: withdraw, request changes → resubmit, a scheduled window withdrawn, no withdrawal after publication, unknown codes.
- e2e: Flow F end to end on 3 projects: validation, contact-detail rejection, receipt, withdrawal; axe clean.

---

## CP22 — Abuse-prevention foundation (2026-12-23)

**Completed**
- `src/shared/schemas/`:
  - `text.ts`: NFC normalization; strips control, bidi and zero-width characters; caps blank lines; detects links and contact details.
  - `limits.ts`: Q7 length limits and rate limits.
  - `submissions.ts`: Zod schemas for moment, response, report and receipt code, with a honeypot field and `CONSENT_VERSION`.
  - `actionResult.ts`: one uniform result shape for public server actions.
- `src/server/abuse/`:
  - `hashing.ts`: HMAC of the IP with a monthly-rotating derived key. Receipt codes use an unambiguous alphabet, about 80 bits, and only their SHA-256 hash is stored.
  - `clientIp.ts`.
  - `rateLimit.ts`: an atomic Postgres upsert counter.
  - `turnstile.ts`: server verification with a 5 s timeout. It fails closed.
- `src/server/env.ts` gains `ABUSE_HASH_SECRET` and `TURNSTILE_SECRET_KEY`. A development hash secret is used outside production. In a production deployment, both secrets are **required**. The `ENABLE_LAB` e2e build counts as non-production.
- No IP column exists anywhere. Only hashes are stored.

**Results:** unit tests 51/51 ✅; integration tests 28/28 ✅ (rate limit window and reset, **atomic under 20 concurrent requests**, hash rotation and unlinkability, receipt codes).

**Fix during the work:** hashing needed `DATABASE_URL` through `serverEnv()`. The integration config now points it at the test database.

## CP17 — Release time core and release service (2026-12-23)

**Completed**
- **`src/shared/time/cycle.ts`**, the single 03:17 UTC module: `cycleDateAt`, `releaseInstantFor`, `nextReleaseAfter`, `isReleased`, `addCycleDays`, `isCycleDate`. It is pure and never reads the clock.
- **`src/server/release/service.ts`**, release state derived at read time:
  - `getCurrentRelease` returns `open` or an explicit `holding` state (Q3 default), with `serverNow` and `nextReleaseAt`.
  - `getMomentByCycleDate` returns null alike for future, unknown, malformed, withdrawn and removed dates.
  - `getArchive` lists released cycles before the current one, newest first.
  - The Postgres `now()` clock is the authority. An `at` override exists for tests only.
- **`src/server/moments/dto.ts`:** allow-list `toPublicMoment` and `toPreview`.
- **Seed** now adds the current cycle plus one *unreleased* next-cycle fixture. Its text says it is unreleased, so any leak is obvious.

**Results:** unit tests 10/10 for cycle math (the 03:16:59.999 → 03:17:00.000 boundary, month, year and leap day, the same instant across Kathmandu, Los Angeles and Berlin, invalid input). Integration tests 12/12 new:
- The DB `release_at` agrees with `cycle.ts`.
- The boundary switches exactly.
- No future leak.
- Time-zone independence.
- Holding state, withdrawal and replacement, and removal.
- Internal fields never appear in output.

---

## CP16 — Database foundation (2026-12-23)

**Completed**
- **Local Postgres:** `docker-compose.yml` (postgres:17-alpine, port 54317, healthcheck, named volume). The init script also creates the `w0317_test` database.
- **`src/server/env.ts`:** server-only, Zod-validated and lazy (`DATABASE_URL`), so a build without a DB still works.
- **`src/server/db/client.ts`:** a node-postgres pool + Drizzle (snake_case), one pool per process (survives dev hot reload).
- **Schema** (`src/server/db/schema/`): enums, `moments`, `releases` (generated `release_at`), `responses`, `reports`, `moderation_events`, `rate_limits`. Constraints are listed in D33.
- **Migrations** in `src/server/db/migrations/`: `0000_init.sql` (generated) and `0001_audit_append_only.sql` (custom triggers). `drizzle-kit generate` reports **no drift**.
- **`src/server/db/seed.ts`:** 3 released fixtures (2026-12-01 to 2026-12-03) + 1 reserve. Every row is `source: editorial` with a title starting "Fixture:". Current and future cycles are seeded in CP17, so the 03:17 rule is not duplicated.
- **`scripts/db.ts`:** `db:migrate`, `db:seed`, `db:reset`. Reset and seed refuse non-local hosts.
- **Integration test setup:** `vitest.integration.config.ts` and `tests/fixtures/db.ts` (fresh migrated DB; refuses names not ending `_test`).

**Issue found during the work:** the first container failed because `window` is a reserved word (`CREATE DATABASE … OWNER window`). Renamed to `w0317` (D34).

**Files created:** `docker-compose.yml`, `docker/postgres-init/01-test-db.sql`, `drizzle.config.ts`, `vitest.integration.config.ts`, `scripts/db.ts`, `src/server/env.ts(+test)`, `src/server/db/{client,migrate,seed}.ts`, `src/server/db/schema/*.ts` (8 files), `src/server/db/migrations/*`, `tests/fixtures/{db,empty}.ts`, `tests/integration/schema.test.ts`, `.env.local` (git-ignored).
**Modified:** `package.json` (dependencies + scripts `db:up/down/generate/migrate/seed/reset`, `test:integration`), `vitest.config.ts` (`server-only` stub), `.env.example`, `docs/TECHNICAL_DECISIONS.md` (D30–D35).

**Dependencies added:** `drizzle-orm` 0.45.4, `pg` 8.23.1, `server-only` 0.0.1; dev: `drizzle-kit` 0.31.11, `@types/pg` 8.23.1, `tsx` 4.23.16.

**Commands and actual results**

| Command | Result |
|---|---|
| `npm run db:reset` | ✅ migrated + "seeded 3 released fixtures + 1 reserve"; `release_at` = 03:17:00+00 for each |
| `npm run test:integration` | ✅ **12/12**: generated `release_at` (incl. leap day, 09:02 Kathmandu), direct write rejected; one active release per cycle and replacement after withdrawal; moment and slot uniqueness; slot format; delete restriction; consent check; reserve rule; empty-body rejection; response `approved_at` rule; audit trail blocks update, delete and truncate; seed is labeled fixtures only |
| `npm run check` | ✅ lint, types, Prettier; **31/31 unit tests** |
| `npm run build` | ✅ compiled (no DB needed at build) |
| `npm run db:generate` | ✅ "No schema changes" |

e2e was not re-run: no UI or routes changed.

**Notes:** `npm run check` does not include integration tests (they need Docker). Run `npm run test:integration` separately. CI wiring comes in CP35. Not committed.

**Next:** CP17 — Release time core (`src/shared/time/cycle.ts`), release service, `PublicMoment` DTO, and seeding of current and future cycles.

---

## CP13 — Design system and tokens (2026-12-23)

**Completed**
- **Primitives** in `src/ui/`, each a component + CSS Module, keyboard-operable with visible focus and touch targets of at least 44 px:
  - `Button`: `quiet` and `primary` variants and icon-only mode with a required label (IconButton merged in, D26); defaults to `type="button"`.
  - `TextLink`: wraps next/link; `default` and `muted` tones.
  - `TextArea`: label, hint, error and a live length counter, all linked through `aria-describedby`; `aria-invalid` when there is an error or the text is over length.
  - `Dialog`: built on native `<dialog>` with focus return, backdrop-click close and Escape (D25).
  - `VisuallyHidden`.
  - `LiveRegion`: a polite or assertive `role=status` region for announcements.
- **Token added:** `--color-danger` (#e8907f), used for validation only.
- **Contrast is now enforced by a unit test** (D29); all 16 pairs pass (story text ≥ 7:1).
- **Dev-only `/lab/ui` page:** swatches, type scale, reading measure with sample text, every control state, a dialog demo with a live-region confirmation, and fields. It returns 404 in production (D28).
- Fonts stay provisional (Q13). On `/lab/ui`, Cormorant Garamond reads well for display sizes. Choosing the story-body face remains part of CP15.

**Bug found and fixed:** a desktop screenshot showed the dialog stuck in the top-left corner. The global margin reset had removed the browser's dialog centering. I restored it in `Dialog.module.css` and added an e2e assertion that the dialog is centred.

**Files created:** `src/ui/{Button,TextLink,TextArea,Dialog,VisuallyHidden,LiveRegion}/*` (components, CSS Modules, tests for Button, TextArea and Dialog), `src/ui/tokens.test.ts`, `src/app/lab/layout.tsx`, `src/app/lab/ui/{page.tsx,page.module.css,DialogDemo.tsx}`, `tests/e2e/a11y-ui.spec.ts`.
**Modified:** `src/ui/tokens.css` (danger token), `playwright.config.ts` (`ENABLE_LAB=1` for the test build), `.env.example` (`ENABLE_LAB` documented), `package.json` (+ `@axe-core/playwright` 4.14.1, dev), `docs/TECHNICAL_DECISIONS.md` (D25–D29), `docs/PROJECT_STRUCTURE.md`.

**Commands and actual results**

| Command | Result |
|---|---|
| `npm run check` | ✅ lint 0 problems, types OK, Prettier OK, **29/29 unit tests** (6 files) |
| `npm run test:e2e` | ✅ **20 passed, 4 skipped** (keyboard-only tests are desktop-only by design): axe finds **0 violations** on `/` and `/lab/ui` in all 3 projects; dialog keyboard open, Escape, focus return and centering; live-region announcement |
| Production build without `ENABLE_LAB` + `curl` | ✅ `/lab/ui` → 404, `/` → 200 |
| Screenshots of `/lab/ui` and the open dialog at 1440 and 390 px | ✅ reviewed after the fix |

**Known issues:** none new. Not committed to git (no commit was requested).

**Next:** CP16 — Database foundation (or CP03 once it is unblocked).

---

## CP02 — Art direction and building spec (2026-12-23)

**Inputs:** the owner did not answer Q14 or Q12 explicitly, so the **accepted plan defaults** were used: a late-modernist concrete-frame and brick-infill residential block, and a scripted Blender workflow with owner review. Both are marked **[OWNER]** in the spec for confirmation.

**Completed**
- `docs/art/BUILDING_SPEC.md`, the modeling brief for CP03–CP08:
  - Concept and mood.
  - Coordinate system: metres; Blender −Y front becomes glTF +Z; origin at facade A's bottom-left.
  - Massing: G + 11 floors, 32.4 × 13.6 m, 38.3 m tall, with a stair tower and rooftop.
  - Facade grammar: frame, brick infill and bay types (3 loggia bays).
  - Window openings: 1.5 × 1.6 m with 0.22 m reveals, outward-opening casements.
  - Frame variants (steel/uPVC/wood, seeded), rendered as instanced frames and glass, so the hero slot can be swapped.
  - Slot naming `WIN_F07_B03_A` with locator custom properties.
  - 143 slots, 128 story-eligible, so **capacity is about 4.2 months**.
  - Slot-assignment proposal (seeded scatter with constraints).
  - Default-view vs archive-view window states (a proposal resolving "too many glowing windows").
  - Materials table, lighting values, life-details kit, context, hero room brief.
  - Asset budgets per file, within the guide §6 totals.
  - Camera shots using lens shift, with **computed framing checks**.
- `docs/art/REFERENCES.md`: reference directions by category (emotional core, cinematic night, architecture, materials), each with search phrases and what to take or avoid; anti-references; review method. No third-party images are stored in the repo.
- `art/textures/LICENSES.md`: approved CC0 sources (Poly Haven, ambientCG), rules, and an empty inventory.
- `docs/CONTINUE_PROMPT.md`: the owner's paste-in prompt for continuous work, with stop conditions.

**Corrections made during review:** the first draft had the desktop establishing camera at x = 26, which cannot see facade B (it starts at x = 32.4), and a high-tier pre-interactive budget of 8.3 MB, over the 8 MB guide limit. I moved the camera to x = 44, re-derived the framing, and reduced the facade texture budget to 2.6 MB, bringing it to 7.9 MB.

**Tooling check:** Blender **not installed**; Git LFS **not installed**; Homebrew available.

**Checks run:** `npm run check` → types ✅, Prettier ✅, tests 6/6 ✅ (no app code changed in this checkpoint).

**Open items (need the owner):** spec §13: (1) typology, (2) default-view vs archive-view window states, (3) hero-room variants for the MVP; Q12 install Blender; Q4 archive extension due before about cycle 100.

**Next:** CP03 once the items above are resolved; until then, independent checkpoints (CP13, CP16, CP17, CP22).

---

## CP01 — Project foundation and tooling (2026-12-23)

**Pre-flight review**
- Re-read `CLAUDE.md`, all `docs/` engineering documents, `CHECKPOINT.md` and the product documents.
- Architecture and plan are consistent. The CP01 scope in the plan and the owner's CP01 brief differ in one way: the brief also asks for "initial design system and typography". That was planned for CP13, so CP01 includes **only the token layer and fonts**. UI primitives (Button, Dialog, …) remain CP13.
- Workspace before init: `CLAUDE.md`, `docs/` and `.DS_Store`. Nothing was overwritten or deleted.
- No unresolved architectural decision blocks CP01. Open-question defaults were accepted with the plan's approval.

**Completed**
- Scaffolded with `create-next-app@16.5.3` in the scratchpad (not in the repo, to avoid touching existing files). Only the reviewed configuration was copied in. App Router, `src/`, `@/*` alias, no Tailwind (D2), no generated AGENTS/CLAUDE files from the scaffolder.
- Hardened TypeScript: strict + `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, target ES2022, `allowJs: false`.
- ESLint (flat config): Next core-web-vitals + TypeScript, plus `no-explicit-any`, `consistent-type-imports`, unused vars as errors, and `eslint-config-prettier` last. Prettier (`printWidth` 100) ignores `docs/` so the product documents are never reformatted.
- Environment: `src/shared/env.ts` (Zod-validated public env, fail-fast, defaults) + `.env.example` (documents every variable). `.gitignore` keeps `.env*` out but allows `.env.example`.
- Design tokens: `src/ui/tokens.css` defines color (night/amber/paper with semantic roles), a fluid type scale, reading measure and leading, spacing, gutter, focus ring, a minimum hit size, motion durations and eases (collapse under reduced motion), and z-layers.
- Typography: `src/ui/fonts.ts` uses Cormorant Garamond (display) and Inter (body), self-hosted by `next/font`. **Provisional** (Q13, D22).
- Global styles: `src/app/globals.css` (reset, base type, visible `:focus-visible`, reduced-motion guard).
- Routing and layout:
  - `src/app/layout.tsx`: root `<html>`, fonts, metadata with `metadataBase`, viewport with `themeColor`, `viewport-fit=cover`.
  - `src/app/(experience)/layout.tsx`: the experience frame with a skip link, a fixed `aria-hidden` **stage layer** (where the poster and persistent canvas will mount, so route changes never remount the scene) and a semantic **content layer** with safe-area-aware gutters.
  - `src/app/(experience)/page.tsx`: home. An honest editorial frame (wordmark, "Daily at 03:17 UTC", promise, description), with the text in the lower left, clear of the future focal window. No fake countdown or release logic.
  - `src/app/not-found.tsx`, `src/app/error.tsx`: calm states with a way back, built on `src/ui/StatusPage`.
- `src/shared/site.ts` holds product name, promise and description. Release-time math is deliberately absent; it belongs only in `src/shared/time/cycle.ts` (CP17).
- Testing: Vitest (node environment by default; jsdom per file) + Testing Library; Playwright with desktop-chromium, mobile-chromium (Pixel 7) and mobile-webkit (iPhone 15), run against a production build on port 3100. Browsers installed: Chromium, WebKit.
- `git init` (no commits made). README written. CLAUDE.md commands section filled in. Decisions D19–D24 recorded in `TECHNICAL_DECISIONS.md`.

**Preparation for the 3D experience (no 3D code or packages yet, as planned)**
- The stage layer in `(experience)/layout.tsx` is the mount point for `Poster` + `SceneRoot` (CP03/CP11/CP14). It persists across routes in the group.
- `NEXT_PUBLIC_ASSET_BASE_URL` (default `/assets`) is validated, so asset loading can move from `public/assets` to a CDN by configuration (D11).
- Motion tokens mirror the GSAP eases planned in D4. Z-layer tokens define stage < content < chrome < dialog.
- React 19.3.1 is within `@react-three/fiber@9.8.2`'s peer range (`>=19 <19.4`), checked with `npm view`. Three, R3F, Drei, GSAP and detect-gpu install in CP03, when first used.

**Files and directories created**
```
.env.example  .gitignore  .nvmrc  .prettierignore  .prettierrc.json
eslint.config.mjs  next.config.ts  tsconfig.json  vitest.config.ts  playwright.config.ts
package.json  package-lock.json  README.md
AGENTS.md                         (generated and maintained by `next dev`, see D24)
src/app/layout.tsx  src/app/globals.css  src/app/not-found.tsx  src/app/error.tsx
src/app/(experience)/layout.tsx  layout.module.css  page.tsx  page.module.css
src/shared/env.ts  src/shared/env.test.ts  src/shared/site.ts
src/ui/tokens.css  src/ui/fonts.ts
src/ui/StatusPage/StatusPage.tsx  StatusPage.module.css  StatusPage.test.tsx
tests/e2e/smoke.spec.ts
```
Modified: `CLAUDE.md` (commands, framework notes; Prettier-formatted), `docs/TECHNICAL_DECISIONS.md` (D19–D24; fixed two question cross-references to Q19).

**Dependencies installed (exact versions)**
- Runtime: `next` 16.5.3, `react` / `react-dom` 19.3.1 (framework); `zod` 4.6.7 (env and later input validation, D7).
- Dev: `typescript` 6.0.3 (pinned below 6.1 for `eslint-config-next`, D19); `@types/node` 24.19.5, `@types/react` 19.3.4, `@types/react-dom` 19.3.0; `eslint` 10.17.0 + `eslint-config-next` 16.5.3 + `eslint-config-prettier` 10.2.0 (lint); `prettier` 3.10.3 (format); `vitest` 5.1.2 + `@vitejs/plugin-react` 6.4.0 + `jsdom` 31.3.0 + `@testing-library/react` 16.3.3 + `@testing-library/dom` 10.4.2 (unit and component tests); `@playwright/test` 1.66.1 (e2e).
- `npm audit`: 0 vulnerabilities reported at install.

**Commands executed and results (all actually run)**
| Command | Result |
|---|---|
| `npm run typecheck` (`next typegen && tsc --noEmit`) | ✅ pass, 0 errors |
| `npm run lint` | ✅ pass, 0 problems |
| `npm test` | ✅ 2 files, 6 tests passed |
| `npm run format:check` | ✅ pass (after formatting one CSS file) |
| `npm run build` | ✅ compiled; routes `/` and `/_not-found` prerendered static |
| `npm run test:e2e` | ✅ 10 passed, 2 skipped (keyboard skip-link test is desktop-only by design) across 3 projects |
| `next dev` (port 3200) + `curl` | ✅ `GET /` 200, `GET /nope` 404; no errors or warnings in the dev log |
| Screenshots at 360×780, 768×1024, 1440×900 + 404 page | ✅ reviewed: no overflow, hierarchy intact, text clear of the centre |

**Known issues / notes**
- `npm install` blocked the optional `fsevents` install script (npm allowScripts policy). It is harmless; it only affects native file watching on macOS.
- `AGENTS.md` is created automatically by `next dev` (D24). It is kept.
- Fonts are fetched at the first build (network required). This is a CI consideration for CP35.
- `.gitattributes` / Git LFS rules are **not** added yet: `git lfs` is not installed, and `art/` does not exist until CP03. Install Git LFS before committing `.blend` files.
- Hosting Node version is not yet verified (R15, CP35).

**Incomplete / intentionally deferred**
- `src/server/env.ts`, `server-only`, `client-only` → CP16 (D21).
- UI primitives (Button, IconButton, Dialog, TextArea, LiveRegion, VisuallyHidden) and `/lab/ui` → CP13.
- 3D packages, `/lab` sandbox, `src/scene/**` → CP03.
- No commits made (commit only when asked).

**Next:** CP02 — Art direction and building spec. It needs answers to Q14 and Q12 first.

---

## CP00 — Research and planning (2026-12-23)

**Completed**
- Read all product documents in the required order: `README_CLAUDE.md`, `01`–`06`, and the consolidated PDF (8 pages). No conflicts between the PDF and the Markdown documents beyond those logged in `RISKS_AND_OPEN_QUESTIONS.md §A`.
- Inspected the repository: only `docs/` existed, not a git repository. Confirmed this is a new project.
- Inspected local tooling: Node v26.14.0, npm 12.2.3, Docker 29.10.1, git 2.56.1. pnpm, Blender and Git LFS are not installed.

**Files created:** `docs/PROJECT_ARCHITECTURE.md`, `PROJECT_STRUCTURE.md`, `TECHNICAL_DECISIONS.md` (D1–D18), `IMPLEMENTATION_PLAN.md` (36 checkpoints, 3 gates), `DESIGN_IMPLEMENTATION_GUIDE.md`, `RISKS_AND_OPEN_QUESTIONS.md`, `CHECKPOINT.md`, and root `CLAUDE.md`.

**Checks run:** none applicable (documentation only).

**Next:** owner approval → CP01 (done above).
