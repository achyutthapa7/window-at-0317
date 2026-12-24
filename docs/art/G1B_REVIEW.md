# Exploration Review — CP48 → Gate G1b

Status: **pending owner review.** Gate G1b closes the exploration roadmap (07 §13, CP37–CP48). The owner asked for work to continue without stopping, so launch hardening and other unblocked work continue while G1b stays open. Any change the owner asks for becomes its own checkpoint.

Screenshots: `art/review/cp37/` (eight exterior angles) through `art/review/cp47/` (rooms, desktop and portrait). Each checkpoint's entry in `docs/CHECKPOINT.md` lists its captures.

## What the owner is asked to review

1. **The fiction** of the six apartments, the stairwell and the roof, and the ending in 307: `content/world/spaces.ts`, `content/world/discoveries/*.ts`, `content/world/doors.ts`, `content/world/echoes.ts`. Written by Claude, labelled "Fiction" everywhere it shows.
2. **The rooms in 3D** on a real phone and a real laptop (Q15): the standpoints, the look-around, the touch hints, the portrait framing (D76).
3. **The clue chain** (905 → 404 → the stairwell door → 307): is it findable without a guide? The tests prove it is completable, not that it is discoverable.
4. **A screen reader pass** (below): Claude cannot run VoiceOver or NVDA on this machine.
5. **Sound** stays off and absent until licensed or CC0 audio arrives (CP30).

## Budgets (07 §10), measured 2026-12-24

Lab server (`next start`, gzip), Playwright Chromium on SwiftShader. These are budgets of size and work, not of speed: SwiftShader frame rates say nothing about a phone (Q15).

### Payload on the wire (`npm run art:payload`)

| Tier | Exterior | Budget | Largest room | Budget |
|---|---|---|---|---|
| high | 4.52 MB | ≤ 5 MB ✅ | 0.25 MB (stairwell) | ≤ 1.5 MB ✅ |
| low | 1.58 MB | ≤ 2.5 MB ✅ | 0.14 MB (stairwell) | ≤ 0.8 MB ✅ |

- The exterior's largest file is the high building GLB: 3.2 MB raw, 2.4 MB gzipped. **Without HTTP compression the high exterior is 5.7 MB raw and over budget**, so the host must compress `model/gltf-binary` (gzip or brotli). This is a hosting requirement for CP35 (R-X7).
- Per room: 0.18–0.25 MB on high, 0.07–0.14 MB on low (CP47's half-resolution lightmaps).

### Geometry and draw calls (lab scene, four sides; room captures)

| Tier | Exterior triangles | Exterior draw calls | Room triangles | Room draw calls | Budget (ext / room / calls) |
|---|---|---|---|---|---|
| high | 64.7k–70.9k | 46–88 | ≤ 9.9k | ≤ 33 | 450k / 120k / 150 ✅ |
| medium | 67.6k | 63 | ≤ 9.9k | ≤ 33 | 300k / 80k / 110 ✅ |
| low | 64.7k–67.6k | 37–62 | ≤ 9.9k | ≤ 33 | 150k / 40k / 70 ✅ |

### Texture memory (`npm run art:texmem`, estimated from the KTX2 sizes)

| Scene | Compressed on the GPU | Worst case (no compressed format, RGBA8) | Budget |
|---|---|---|---|
| exterior, high | 12.2 MB | 90.0 MB | ≤ 192 MB ✅ |
| exterior, low | 4.1 MB | 33.0 MB | ≤ 64 MB ✅ |
| one room, high / low | 0.7 / 0.2 MB | 5.3 / 1.3 MB | — |
| low: exterior + largest room | 4.3 MB | 34.3 MB | ≤ 64 MB ✅ |

## Accessibility

**Automated (actually run):**
- axe (WCAG 2.2 A/AA rules) on all eight spaces in simple view, with a discovery open and with the notebook open: no violations, on desktop Chromium, mobile Chromium and mobile WebKit (`tests/e2e/a11y-world.spec.ts`).
- **The whole clue chain with the keyboard alone:** from 905 through 404 and the stairwell door into 307, to the note under the lamp, using only Tab and Enter (same spec).
- The existing scene and UI specs (`a11y-scene`, `a11y-ui`, `a11y`) still pass.

**Reading order (accessibility tree, room 602 in simple view):** skip link → header (site name, Archive, Leave a moment, About, Simple view) → next release line → the room's region ("Fiction — part of the building", the heading, the subtitle, the description, "Out to the stairs", "Leave the room") → "Things here" (a list of buttons) → "What you noticed" (empty until a thing is chosen). It reads as intended: the fiction label comes before the room's name.

**Screen reader spot check: for the owner** (about 10 minutes, VoiceOver on iPhone or macOS, or NVDA on Windows):
1. Open `/room/602`. The label "Fiction — part of the building" is read before the room's name.
2. Choose "The phone" in "Things here". Its text is announced, and focus stays where it was.
3. Open the notebook. It is announced as a dialog, Escape closes it, and focus returns to the button.
4. In `/room/stairwell` on a phone, the "Floors" button says whether the list is open.
5. Turn on reduced motion: entering a room is a fade only, and nothing in the room moves.

## Findings fixed in CP48

- **The floor picker covered most of a portrait screen** in the stairwell (found in CP47). On a narrow portrait screen it now folds behind a "Floors" button (`aria-expanded`); wider screens always show the list.

## Guide §15 checklist, exploration

| # | Check | Result |
|---|---|---|
| 1 | Reads as a real building at night, all sides | Yes for the four sides and the roof (CP37 captures). |
| 2 | Today's window found within 3 s | Unchanged from G1: the warm spill marks it. Not tested with people. |
| 3 | Rooms read as lived-in places, not dioramas | Mostly: baked light and practical lamps; the dust sheets in 307 read well. The owner should judge on a real screen. |
| 4 | Nothing moves too much | Yes: slow loops only (D74); reduced motion freezes them. |
| 5 | No text over busy geometry | Yes: the room text sits on a scrim; portrait shows the room above it (D76). |
| 6 | Frame rate on named devices | **Not verified** (Q15). |
| 7 | Simple view reaches everything | Yes: every room, discovery, the notebook and the whole chain, by keyboard (tested). |
| 8 | No gamification words or counters | Yes: the notebook lists what you noticed, with no score or progress bar (content test). |
