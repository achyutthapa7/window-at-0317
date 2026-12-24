# Building Specification — The Window at 03:17

Status: **Draft for owner approval** (CP02, 2026-12-23). It is built on the accepted defaults for Q14 (style) and Q12 (scripted Blender workflow). Items marked **[OWNER]** need explicit confirmation.

This is the modeling brief for CP03–CP08. The bpy generator (`art/scripts/build_building.py`) reads its numbers from a single data file that mirrors §3–§5 (`art/scripts/building_spec.json`, created in CP03), so every value here is tunable and the building is always regenerable. Visual intent comes from `02_DESIGN_DIRECTION.md` and techniques from `DESIGN_IMPLEMENTATION_GUIDE.md`.

---

## 1. Concept

**A late-modernist residential slab, built around 1972 and lived in ever since.** It has an exposed concrete frame with brick infill panels, recessed loggias and a stair tower. It is plain, honest architecture that has gathered fifty years of small personal changes: replaced windows, air-conditioners, plants and laundry. It belongs to no specific city. It could stand in Kathmandu, Lisbon, Kraków, Seoul or Buenos Aires.

Why this typology:
- Its **regular grid** makes an archive of windows legible without labels.
- **Concrete and brick** give strong, varied materials under baked light, so it is not plastic or sterile.
- **Recesses and loggias** give real depth at every window, the opposite of a flat facade.
- **Lived-in irregularity** (replacements, clutter) breaks the CG perfection that makes buildings look like game assets.
- It is quietly melancholic rather than spooky, which suits intimate human moments. It also avoids both luxury-tower gloss and horror-tenement clichés.

Mood sentence for every review: *a building you have walked past a hundred times at night, and suddenly one window is the only thing in the city.*

**[OWNER]** Confirm the typology, or name a different one (for example a colonial-era courtyard house, a 1930s brick tenement, or a contemporary tower). Changing it after CP03 costs about 2–3 checkpoints.

## 2. Coordinate system and units

- Units: **metres**. 1 Blender unit = 1 m. Scale is applied before export.
- Blender: Z-up. The front facade (facade **A**) faces **−Y** (it is seen in Blender's Front view). The side facade (**B**) faces **+X**.
- glTF/Three.js (after the exporter's Y-up conversion): facade A faces **+Z**, toward a default camera, and facade B faces **+X**.
- Origin: ground level (top of the pavement), at the **bottom-left corner of facade A's outer face**. Facade A spans x ∈ [0, 32.4]; the building's depth runs into the screen.

## 3. Massing and dimensions

| Element | Value |
|---|---|
| Storeys | Ground floor (G) + **11 residential floors** (F01–F11) |
| Ground floor height | 4.2 m (lobby, a closed shopfront, bicycle store) |
| Residential floor-to-floor | 3.0 m (slab 0.25 m, clear height 2.75 m) |
| Roof parapet | 1.1 m above the F11 ceiling slab |
| Main volume height | 4.2 + 11 × 3.0 + 1.1 = **38.3 m** |
| Facade A width | **9 bays × 3.6 m = 32.4 m** |
| Facade B depth | **4 bays × 3.4 m = 13.6 m** |
| Stair tower | Attached to the left end of facade A (x ∈ [−4.2, 0]), 4.2 × 5.0 m in plan, set back 0.8 m from facade A, rising 2.4 m above the main roof (lift motor room) |
| Rooftop | Lift motor room (on the stair tower), 2 cylindrical water tanks on steel stands, 1 antenna mast, low vents |

## 4. Facade grammar

### 4.1 Frame and infill
- **Concrete frame**: horizontal slab-edge bands 0.30 m tall at every floor line, projecting 0.06 m from the infill. Vertical columns 0.35 m wide on every bay line, flush with the bands.
- **Brick infill** between the frame members: stretcher bond, recessed 0.06 m behind the frame face.
- The ground floor is board-marked concrete with a dark recessed entrance (canopy 1.2 m deep) and one rolled-down shop shutter.

### 4.2 Bay types (facade A, left → right, bays B01–B09)

| Bays | Type | Description |
|---|---|---|
| B01, B03, B04, B06, B07, B09 | **Standard window** | One window opening per floor, flush in the brick infill |
| B02, B05, B08 | **Loggia** | A recessed balcony 1.2 m deep across the full bay. Front: concrete parapet 1.0 m high with a thin painted-steel handrail on top. Back wall: one window (the story slot) + one glazed balcony door (not a slot) |

Facade B (bays B01–B04, front → back) is all standard windows.

### 4.3 Window opening (all story slots)

| Dimension | Standard | Loggia back wall |
|---|---|---|
| Opening (w × h) | 1.50 × 1.60 m | 1.50 × 1.60 m |
| Sill height above floor | 0.90 m | 0.90 m |
| Reveal depth (outer face → frame) | **0.22 m** | 0.22 m (behind the 1.2 m loggia) |
| Sill | Precast concrete, projecting 0.05 m with a drip groove | Same |
| Lintel | Concrete, flush with the infill | Same |

**Casement type:** two side-hung leaves, **opening outward**, with a fixed top transom of 0.35 m. Outward opening is common in many regions and, more importantly, **swings toward the camera**, which makes the opening readable on screen. The hero animation opens the **left leaf 25–40°** on its outer hinge (guide §8).

### 4.4 Frame variants (per-slot, deterministic from a seed)

| Variant | Share | Look |
|---|---|---|
| `steel` | ~65% | Original slim painted steel, deep green-grey, chipped |
| `upvc` | ~25% | Replacement white uPVC, chunkier profile, slightly yellowed |
| `wood` | ~10% | Replacement varnished wood, warm brown |

The variant is chosen by a seeded hash of the slot id, so it is stable across rebuilds. In Three.js, each variant is **one InstancedMesh for frames + one for glass** (about 6 draw calls for every window on the building). This lets the current slot's instance be hidden and replaced by the rigged hero window.

## 5. Window slots (the archive grid)

### 5.1 Naming
`WIN_F{floor:02}_B{bay:02}_{facade}`. Examples: `WIN_F07_B03_A` is floor 7, bay 3, front facade; `WIN_F02_B04_B` is floor 2, bay 4, side facade.

Each slot is exported as an **Empty** (locator) at the **centre of the window opening on the frame plane**, with:
- **Local axes**: +Z (glTF) points outward from the facade, and +Y points up.
- **Custom properties** (exported as glTF `extras`): `facade` (`A`/`B`), `floor`, `bay`, `type` (`standard`/`loggia`), `frame` (`steel`/`upvc`/`wood`), `storyEligible` (bool).

`src/scene/building/windowSlots.ts` is **generated** from these locators (CP06). Code never hard-codes positions.

**Shared-space locators (CP43, 07 §4):** Empties under `SPACES`, oriented like facade A (+Z glTF out to the street), with no extras. `SPACE_STAIRWELL` is the stair door's centre on the stair tower's front; `SPACE_ROOFTOP` is the parapet top at the centre of facade A. Each shared space's GLB is modelled in its locator's local space and approached through it. Positions come from `art/scripts/kit/spec.py`; `npm run art:check` requires both.

### 5.2 Counts and capacity

| Facade | Floors | Bays | Slots |
|---|---|---|---|
| A (front) | F01–F11 | 9 | 99 |
| B (side) | F01–F11 | 4 | 44 |
| **Total** | | | **143** |

- **Never-story elements** (not slots): ground-floor openings, the stair tower's narrow vertical windows, and loggia balcony doors.
- **Proposed story-eligible slots: 128.** The other 15 are permanently "lived-in life", so even a full archive never turns the building into a uniform calendar. They are chosen by seed, with at least one per floor.
- **Capacity: 128 cycles ≈ 4.2 months** from the first release. A plan for older moments must be decided **before cycle ~100** (Q4). Recommended direction: the archive "moves around the building". Facades C and D (back and other side, currently unmodeled) add 143 more slots and are reached by a slow orbit in archive mode. This needs no new metaphor and fits the existing camera rig.

### 5.3 Slot assignment order (proposal for Q4, implemented in CP28)
- Assigned when a moment is **scheduled**. It is stored in `releases.window_slot` and never reused.
- **Seeded scatter with constraints**:
  1. Not within 2 floors *and* 2 bays of the previous 3 cycles (spreads the light around).
  2. At most 14 slots per floor in any 30-cycle window (avoids bands).
  3. In the first 30 cycles, prefer floors F03–F09 on facade A, which have the best framing at launch.
- This is deterministic given the seed and history, so it is reproducible in tests.

### 5.4 Window states in the default vs archive view **[OWNER]**
Proposal (it refines guide §5 and resolves the "too many glowing windows" risk as the archive grows):
- **Default building view:** archived windows look like *ordinary lived-in windows*. Each follows a quiet on/off "household schedule", so only about 20–30% of the building is lit at any moment. The **current** window is the only one with the open curtain, the visible lamp and spill on the facade.
- **Archive view** (`/archive`): archived windows *reveal* their distinct "kept" state (sheer curtain drawn, low steady tungsten) and become selectable. Other windows dim.

This keeps the building calm and believable by default, and makes the archive discoverable on purpose.

## 6. Materials (PBR, glTF-exportable)

All texture sources are CC0 and recorded in `art/textures/LICENSES.md`. Values are starting points for look-dev, in linear-workflow sRGB albedo.

| Material | Albedo (approx.) | Roughness | Notes |
|---|---|---|---|
| Frame concrete | `#8C8A84` | 0.85–0.95 | Board-marked on G; rain streaks under sills and slab edges; occasional patch repairs (lighter `#A19E96`) |
| Brick infill | `#7A4B3A` (mortar `#5E5A55`) | 0.80–0.90 | Stretcher bond, about 6% per-brick tint variation, darker near the ground |
| Painted steel (frames, rails) | `#2E3A36` | 0.45–0.60, metalness 0 (paint) | Chipped edges revealing dark primer |
| uPVC | `#D9D6CF` | 0.40 | Slight yellowing, grime in corners |
| Wood frames | `#6B4A31` | 0.50 | Varnish, light wear |
| Glass | — | 0.03–0.08 | Thin reflective layer over interior mapping (shader, CP06); slight green edge tint |
| Precast sills | `#9A978F` | 0.80 | Dark drip stains below |
| Loggia parapet | as frame concrete | 0.90 | Top edge darker (moss/dirt) |
| Roof tanks | `#5A5F63` | 0.60 | Galvanized/painted, rust streaks |
| Asphalt (street) | `#1C1D1F` | 0.25–0.70 (wet patches) | Wet puddle mask gives faint reflections of the lit windows (high tier) |
| Pavement | `#55534F` | 0.85 | Concrete slabs |

**Texture strategy:** one **facade trim sheet** (2048², concrete/brick/sill/frame strips) + a tiling brick set + a tiling concrete set + a **grime/streak mask atlas**. Unique texturing is used only for the ground-floor entrance. Texel density target: about 256 px/m on facade A at high tier (the establishing shot does not need more, and close-ups use the hero assets).

## 7. Lighting intent (feeds CP05/CP08)

| Light | Value |
|---|---|
| Sky fill | Cool deep blue, very dim. Sky gradient top `#070B14` → horizon `#1A2333` |
| City glow at horizon | Restrained warm-grey `#3A2E24`, no orange smog |
| Interior light temperatures | Lived-in rooms 2400–3400 K (a random mix); TV-blue flicker in ≤ 3 windows; **current window 2700 K**, the brightest interior |
| Lit share (default view) | 20–30% of slots lit, with lights rarely changing (at most one change every ~40 s) |
| Street lamps | 2 lamps, warm-white 3000 K, sodium-free; one shadow-free pool on the pavement |
| Stair tower | Timer lighting: about 3 landings lit, one switching every ~2 minutes |
| Moon | None as a key light; optional faint rim on the roofline |

Baked into the lightmap: AO, sky fill, the **static lived-in window spill pattern**, and street-lamp pools. Dynamic at runtime: the current window only.

## 8. Life details kit (adds realism, budgeted)

| Item | Count | Where |
|---|---|---|
| Air-conditioner units with drip stains | 12 | Below standard windows, scattered |
| Satellite dishes | 5 | Loggia parapets, facade B |
| Laundry racks | 4 | Loggias |
| Potted plants | 8 | Loggias, a few sills |
| Bicycle | 1 | One loggia |
| Mismatched curtains | all slots | Through the interior-mapping atlas variety |
| Name-plate panel, mailboxes | 1 | Entrance (detail for close shots only) |

All of these are low-poly instanced props baked into the lightmap. **No text, logos or real brands** appear anywhere in the scene.

## 9. Context

- **Street** 12 m wide between facade A and the camera side, with the pavement 3 m deep on both sides. Asphalt is wet after rain.
- **Foreground framing (optional)**: the dark edge of a neighbouring building cropping the left edge of the establishing shot, and one bare tree silhouette (card) on the right. They add depth layers and must never cover the current window.
- **Neighbours**: a lower 5-storey building adjoining facade B's far end, in silhouette only.
- **Distant city**: 3 layers of silhouette cards at about 300, 600 and 1,200 m with sparse emissive windows (an atlas) and haze increasing with distance.

## 10. Camera shots (starting values, tuned in `/lab`)

Coordinates are glTF/Three.js world metres (origin per §2; facade A faces +Z). The Y-up camera height is above the pavement. **Lens shift** (`camera.setViewOffset`) keeps verticals vertical instead of tilting the camera, like an architectural shift lens. This is a key part of the "real place" feel.

With lens shift the camera looks **horizontally** (no pitch). The "look toward" point therefore sits at camera height, and the shift raises the frame. Shift `f` is the fraction of frame height: the top of the frustum is at `tan(vfov/2)·(1+2f)` and the bottom at `tan(vfov/2)·(−1+2f)`.

| Shot | Position (x, y, z) | Look toward | Vertical FOV | Shift f | Framing check (computed) |
|---|---|---|---|---|---|
| `establishing` desktop (16:9) | (44, 1.6, 58) | (16, 1.6, 0) | 44° | 0.30 | The roof (38.3 m) is at about 31° above the horizon against a frame top of 32.9°, and the street is visible to −9°. The building spans about 14° left to 17° right of centre, about 43% of the width. Facade B is visible (camera x > 32.4) and the left third is free for DOM text |
| `establishing` mobile (9:19.5) | (16, 1.6, 66) | (16, 1.6, 0) | 58° | 0.10 | Facade A fills about 96% of the width. The building takes the middle about 52% of the height, with sky above and the street below, where the DOM text sits. The view is frontal, so facade B is not visible |
| `current` | Eased toward the current slot's region, at about 70% of the establishing distance | current slot | 40° / 54° | tuned | Home with the active window readable |
| `window:<slot>` | slot locator + 2.6 m along the outward normal, −0.25 m in Y | slot centre (pitched; no shift) | 42° / 60° | 0 | End of the approach; the frame fills about 60% of the width |
| `archive-wide` desktop | (40, 12, 46) | (16, 20, −6) | 44° | 0 | Both facades visible |
| `archive-wide` mobile | per floor band | band centre | 58° | 0 | Vertical stepping through floor bands F01–F04, F05–F08, F09–F11 |
| `quiet` | = establishing | | | | Scene dimmed by the DOM scrim |

Idle drift amplitude: ±0.3° rotation and ±5 cm position, on a 20 s loop. Pointer parallax (desktop only) is clamped to ±0.6°.

## 11. Asset budgets (per runtime file, after optimization)

| File | High tier | Low tier |
|---|---|---|
| `building.*.glb` (geometry + locators) | ≤ 1.5 MB | ≤ 0.6 MB |
| Facade textures (trim + tiling + masks, KTX2) | ≤ 2.6 MB | ≤ 1.2 MB (1K) |
| Lightmaps (KTX2) | ≤ 2.0 MB (4K) | ≤ 0.5 MB (1K) |
| Window frames + glass + interior atlas | ≤ 1.0 MB | ≤ 0.6 MB |
| Hero room + hero window rig (deferred load) | ≤ 1.5 MB | ≤ 0.8 MB |
| City + context + props | ≤ 0.8 MB | ≤ 0.4 MB |
| **Total** | **≤ 9.4 MB**, of which ≤ 7.9 MB before interactivity | **≤ 4.1 MB**, of which ≤ 3.3 MB before interactivity |

These fit the guide §6 totals (≤ 8 MB high and ≤ 4 MB low first-load; the hero room loads after the scene is interactive). Triangle targets: building + props < 450k (high) and < 120k (low).

## 12. Hero room (CP08)

- Interior 3.2 m wide × 3.6 m deep × 2.75 m clear, built to align with any slot locator (the front wall at the frame plane). The visible depth through the window is about 3.6 m.
- Contents (for "a real place", not staging): a table lamp (the key light, 2700 K), a sheer curtain + heavy curtain pulled aside, a small table with a cup and an open book, a chair, a framed picture (abstract, no faces), a shelf with books (no legible titles), and a radiator under the window.
- There are **no people and no personal objects with text.** The story belongs to the visitor's imagination.
- Variants (later): 2–3 dressings so the current room does not look identical every day. **[OWNER]** Is this needed for the MVP? The proposal is one dressing for the MVP and variants after launch.

## 13. Owner decisions (approved 2026-12-23)

**Status: APPROVED.** Q14 approved; BUILDING_SPEC approved incl. §5.4 and one hero-room dressing for MVP.
- §1 typology: the late-modernist 1970s concrete-and-brick residential block, as written.
- §5.4: the calm default view (archived windows look lived-in; the "kept" state appears only in the archive view).
- §12: one hero-room dressing for the MVP; variants after launch.
- Q12: Blender 5.3.1 and Git LFS 3.8.1 installed on the development machine.

### Original open items (kept for history)

1. **[OWNER]** Typology and mood (§1).
2. **[OWNER]** Default-view vs archive-view window states (§5.4).
3. **[OWNER]** Hero room variants (§12).
4. **Q12 (blocking CP03):** install Blender: `brew install --cask blender`. Also install Git LFS before any `.blend` is committed: `brew install git-lfs && git lfs install`.
5. **Q4:** the archive extension strategy is due before cycle ~100 (§5.2).
