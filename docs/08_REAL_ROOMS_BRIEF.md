# 08 — Real rooms: the owner's brief (2026-12-25)

Status: **owner's direction, given 2026-12-25.** Copied word for word from the owner's message, with their lead line and their mood reference (`docs/art/references/room-mood-reference.jpg`: bedroom "quiet, personal, intimate"; living room "nostalgic, warm, lived-in"; study "mysterious, intellectual"; radio room "unsettling, mysterious"). It extends `07_IMMERSIVE_EXPLORATION_SPEC.md`; every product invariant in `CLAUDE.md` still holds. The audit and the implementation plan are in `docs/ROOMS_AUDIT_AND_PLAN.md`.

**The owner's lead line:** "There is one important design decision I strongly recommend: make the rooms feel like real places, but don't make the exploration feel like a conventional video game."

---

# Major Experience Upgrade: Transform Every Room into a Fully Explorable 3D World

## 1. Core Vision — Understand This Before Implementing

The current project has a 3D building with several rooms. However, the rooms currently feel like miniature city scenes or decorative 3D environments rather than actual human spaces.

**This is not the experience I want.**

I want to transform this project into a deeply immersive, interactive 3D exploration experience.

The building is not just a visual model. It is a world containing individual spaces, and every single room must have its own identity, atmosphere, story, interactive objects, hidden discoveries, and secrets.

Think of the experience as exploring a mysterious building where every window leads to a different little world.

The experience should feel like:
- Exploring an actual architectural environment.
- Entering realistic, fully furnished rooms.
- Discovering objects that have stories behind them.
- Finding hidden interactions and unexpected details.
- Slowly uncovering a larger mystery connecting the rooms.

**Every room must be individually explorable, not just visually represented.**

Do not implement this as a simple collection of 3D scenes with a camera transition. Build a cohesive exploration experience.

---

## 2. Building Exploration — Exterior to Interior

The exterior building must remain the central starting point.

The user should initially see the complete building from an attractive perspective, with realistic architecture, windows, lighting, shadows, environmental atmosphere, and depth.

### Window interaction

Every room that exists inside the building must have a corresponding identifiable window on the exterior.

Windows must be interactive.

When the user:
- Hovers over an accessible window, provide a subtle visual indication.
- Clicks a window, initiate a smooth cinematic camera transition.
- The camera should approach the selected window.
- The window should open, illuminate, or transition naturally.
- The camera should move through the window and enter the actual corresponding room.

The transition should feel like physically entering the building, not suddenly switching between unrelated scenes.

### Room selection

Provide an alternative way to explore rooms without requiring users to locate every window.

For example:
- An interactive floor selector.
- A building cross-section or room directory.
- Clickable room labels.
- A subtle navigation interface.

Selecting a room should highlight its corresponding window on the exterior.

The user must be able to return to the exterior at any time.

---

## 3. Every Room Must Be a Complete Environment

This is the most important requirement.

Every room needs to be designed as an actual interior space.

Do not create miniature cities, miniature buildings, abstract landscapes, floating objects, or generic decorative environments inside rooms.

A room should look like a real, believable physical space.

Include appropriate:
- Walls, floors, and ceilings.
- Doors and windows.
- Furniture.
- Lighting fixtures.
- Personal belongings.
- Books, papers, photographs, and miscellaneous objects.
- Realistic materials and textures.
- Environmental details.
- Objects that communicate the room owner's personality.

Each room should have its own architectural identity and visual composition.

For example, a bedroom should actually look like a bedroom, a study should look like a study, and a living room should look like a living room.

The rooms must also be explorable beyond a single fixed camera angle.

### Interior camera controls

Implement a polished interior exploration system.

The user should be able to:
- Look around naturally.
- Rotate the camera.
- Zoom into objects.
- Explore different corners of the room.
- Click interactive objects.
- Inspect objects more closely.
- Move between available exploration viewpoints.

Use bounded camera controls so the user cannot move through walls or experience disorienting camera behavior.

On mobile, provide intuitive touch controls.

---

## 4. Every Room Needs Its Own Story

Do not make rooms feel like interchangeable environments.

Each room should tell a different story through its objects, arrangement, lighting, and atmosphere.

I want environmental storytelling rather than constant dialogue or exposition.

A user should be able to understand something about the room's occupant simply by looking around.

For every room, develop:

1. **Identity:** What kind of space is this?
2. **Atmosphere:** What emotions should the user experience?
3. **Backstory:** Who uses this room, and what happened here?
4. **Visual storytelling:** What objects communicate its history?
5. **Interactive objects:** What can the user click or inspect?
6. **Discoveries:** What unexpected details can be found?
7. **Easter eggs:** What hidden references or secrets exist?
8. **Narrative connection:** Does this room reveal something about another room or the building?

Every room should have a distinct personality.

Avoid generic stories. Give each room a memorable narrative with emotional depth.

---

## 5. Room-by-Room Experience Design

Use the existing rooms as the foundation, but significantly improve their implementation.

Do not discard existing room concepts without first inspecting the project.

The following are experience requirements and suggested directions.

### Room 01 — The Sleepless Bedroom

<The room of someone who cannot sleep.>

Visual direction:
- A realistic bedroom at night.
- A partially unmade bed.
- A bedside table.
- A digital clock.
- A desk lamp.
- A window overlooking the nighttime city.
- Books, personal belongings, and scattered notes.

Interactive discoveries:
- Click the clock to reveal an unusual time.
- Inspect a handwritten note.
- Open a drawer containing something unexpected.
- Interact with the bedside lamp.
- Inspect photographs to discover a hidden story.
- Look outside the window to discover a subtle environmental detail.

Story direction:

Someone has been awake for many nights, waiting for something or someone.

Gradually reveal why.

Easter egg: Hide a recurring symbol or number that appears in another room.

### Room 02 — The Tea Living Room

Visual direction:
- A warm, comfortable living room.
- A sofa, wooden table, teacups, books, and photographs.
- Warm ambient lighting.
- Rain or nighttime atmosphere outside the windows.
- Small personal details that make the space feel inhabited.

Interactive discoveries:
- Inspect the teacups.
- Discover an old letter.
- Interact with a radio.
- Inspect family photographs.
- Discover a hidden message underneath the table.
- Explore a bookshelf.

Story direction:

This room should communicate memories, companionship, absence, and nostalgia.

Easter egg: A photograph should contain a subtle clue connecting to another room.

### Room 03 — The Study of Unsent Letters

Visual direction:
- A realistic study or personal workspace.
- A wooden desk.
- Bookshelves.
- A typewriter or computer.
- Handwritten letters.
- A desk lamp.
- Paper scattered around the workspace.

Interactive discoveries:
- Read selected letters.
- Open a notebook.
- Discover a hidden compartment in the desk.
- Inspect a calendar.
- Find a letter that was never sent.
- Reveal a hidden message by examining multiple objects.

Story direction:

Someone has written many letters but never sent them.

The user gradually discovers the recipient and the reason behind the silence.

Easter egg: One letter contains a reference to the building's hidden room.

### Room 04 — The Memory Room

Visual direction:
- A personal room filled with photographs and memorabilia.
- A photo wall.
- Old cameras.
- Albums.
- Personal objects.
- A mixture of warm and cool lighting.

Interactive discoveries:
- Open photo albums.
- Inspect individual photographs.
- Discover hidden details inside photographs.
- Find an object that appears in another room.
- Reveal a previously unknown connection between two characters.

Story direction:

This room contains memories that someone has tried to preserve.

Some memories should be incomplete, creating curiosity.

Easter egg: A photograph should contain a detail that changes the user's understanding of an earlier room.

### Room 05 — The Radio Room

Visual direction:
- A mysterious room containing old radio equipment.
- Vintage radio receivers.
- Dials and switches.
- Audio equipment.
- Papers containing unusual frequencies.
- Low ambient lighting.

Interactive discoveries:
- Turn the radio dial.
- Listen to different atmospheric transmissions.
- Find a particular frequency.
- Decode a short message.
- Discover that one transmission references another room.
- Find an unusual signal connected to the building's central mystery.

Story direction:

Someone has been receiving transmissions that should not exist.

Easter egg: A particular radio frequency reveals a clue required to discover the hidden room.

### Hidden Room 307

This room should not be immediately visible in the building directory.

It must be discovered through exploration.

Possible discovery chain:
- Find an unusual number in the study.
- Discover a corresponding clue in the radio room.
- Inspect an object in the memory room.
- Combine these clues to unlock Room 307.

Room 307 should feel genuinely different from the other rooms.

It should contain the most important narrative revelation in the experience.

Do not simply display a message saying congratulations. Make the discovery itself memorable.

You may expand these stories, but preserve their individuality and connections.

---

## 6. Interactive Object System

Create a reusable interaction system for all rooms.

Objects should support different interaction types:

- Look: Display a short contextual description.
- Inspect: Zoom into the object and reveal details.
- Read: Display a letter, note, photograph caption, or document.
- Toggle: Turn something on or off.
- Open: Open a drawer, cupboard, book, or container.
- Listen: Play a sound or audio transmission.
- Discover: Reveal a hidden clue or secret.

### Interaction presentation

When the user clicks an object:

1. Provide a subtle visual response.
2. Optionally move the camera closer.
3. Display an elegant contextual interface.
4. Show the object's description or content.
5. Allow the user to close the interaction and continue exploring.

Avoid generic browser alerts, default modals, and intrusive popups.

The interaction interface should match the atmosphere of the experience.

Some objects should have multiple interaction states.

For example, a drawer may initially appear locked, but become accessible after discovering a particular key.

Not every object should reveal something important. Some objects should exist simply to make the environment believable.

---

## 7. Easter Eggs and Discovery Mechanics

Exploration must be rewarding.

I want users to discover things naturally rather than follow a checklist.

Implement:
- Hidden notes.
- Unusual objects.
- Secret compartments.
- Visual anomalies.
- Repeated symbols.
- Environmental audio clues.
- Objects that change after visiting another room.
- Secret interactions triggered by specific conditions.
- Rare discoveries that are easy to miss.

Some discoveries should be independent.

Others should require clues from multiple rooms.

Create a persistent discovery system so that discovered secrets remain unlocked when users revisit the building.

Consider a subtle discovery journal that records:
- Rooms explored.
- Objects inspected.
- Letters discovered.
- Clues collected.
- Hidden rooms unlocked.

Do not reveal every secret through UI hints.

The joy should come from noticing something unusual.

---

## 8. Camera Transitions and Immersion

Transitions are essential to the experience.

Create cinematic but comfortable transitions between:

- Building overview.
- Selected exterior window.
- Window approach.
- Room entrance.
- Interior exploration.
- Interactive object inspection.
- Returning to the exterior.

Use GSAP or the project's existing animation system where appropriate.

Transitions should be smooth, deliberate, and spatially believable.

Avoid:
- Sudden scene changes.
- Unnatural camera jumps.
- Excessive zooming.
- Long transitions that interrupt exploration.
- Camera clipping through geometry.

Maintain visual continuity between the exterior building and its interior rooms.

---

## 9. Sound and Atmosphere

Every room should have its own sound identity.

Examples:
- Bedroom: Clock ticking, distant nighttime ambience.
- Living room: Rain, subtle room ambience, occasional radio noise.
- Study: Paper movement, pencil sounds, quiet environmental ambience.
- Memory room: Soft atmospheric ambience.
- Radio room: Static, interference, distant transmissions.

Use spatial audio where practical.

Audio should enhance exploration without becoming distracting.

Include sound controls and respect muted-device preferences.

---

## 10. Visual Quality Requirements

The experience must look intentionally art-directed.

Prioritize:
- Realistic room proportions.
- Believable furniture scale.
- High-quality materials.
- Proper lighting and shadows.
- Reflection where appropriate.
- Natural object placement.
- Architectural consistency.
- Carefully selected color palettes.
- Atmospheric depth.

Do not make every room look identical.

Each room needs a unique lighting setup, color identity, composition, and atmosphere.

Avoid the appearance of an AI-generated collection of random objects.

The environment should look like someone deliberately designed and furnished it.

---

## 11. Technical Architecture

Before implementing anything, inspect the existing project.

**Mandatory: Inspect Before Implementing.**

Understand:
- Existing Three.js scene architecture.
- Current building geometry.
- Existing room models.
- Camera controls.
- Animation and transition system.
- Asset loading strategy.
- Existing interaction logic.
- Discovery and state management.
- Mobile implementation.
- Current performance bottlenecks.

Do not blindly replace working systems.

Design a reusable room architecture.

Each room should have its own configuration and content definition.

For example, separate:
- Room environment/model.
- Room lighting.
- Camera viewpoints.
- Interactive objects.
- Story content.
- Audio configuration.
- Discovery conditions.
- Easter egg logic.

Keep room content data-driven where practical.

Create reusable interaction components instead of writing separate interaction logic for every object.

Use on-demand room loading and unloading where appropriate.

Maintain performance on ordinary laptops and mobile devices.

Do not load every detailed interior simultaneously.

Use appropriate LOD, texture optimization, geometry optimization, and asset management.

---

## 12. Important UX Requirements

The user should never feel lost.

Provide:
- A clear way to exit a room.
- A way to return to the building overview.
- A room name and subtle contextual information.
- A room exploration indicator.
- An unobtrusive discovery journal.
- Keyboard and touch support.
- Responsive controls.
- Proper loading states.
- A way to mute audio.

The interface should remain minimal.

The 3D environment must remain the main attraction.

Do not cover the experience with unnecessary navigation bars, buttons, cards, or instructions.

---

## 13. Acceptance Criteria

The implementation is not complete until all of these are satisfied:

1. Every existing room can be entered independently.
2. Every room has a corresponding exterior window or identifiable entrance.
3. Clicking a window takes the user into its actual interior.
4. Every interior looks like a real furnished room, not a miniature city.
5. Every room has a distinct visual identity.
6. Every room contains its own narrative.
7. Every room contains multiple interactive objects.
8. Objects support appropriate interactions such as inspect, read, open, toggle, or listen.
9. Every room contains meaningful discoveries and Easter eggs.
10. Some discoveries connect multiple rooms.
11. Hidden Room 307 can be unlocked through exploration.
12. Discovered content persists when revisiting rooms.
13. The user can freely return to the building exterior.
14. Camera transitions feel natural and polished.
15. Mobile exploration is supported.
16. Performance remains acceptable without loading all interiors simultaneously.

---

## 14. Implementation Workflow

Do not attempt to create all rooms in one rushed implementation.

Work in checkpoints.

### Checkpoint 1 — Existing Experience Audit
Inspect the current implementation, identify why the interiors currently look like miniature cities, and propose the architecture required to support actual room exploration.

### Checkpoint 2 — Exterior-to-Interior Interaction
Implement clickable windows, room selection, camera transitions, and a reusable room entry/exit system.

### Checkpoint 3 — First Fully Explorable Room
Completely implement the Sleepless Bedroom as the reference-quality room.

Do not proceed until it feels like a finished, believable, interactive environment.

### Checkpoint 4 — Remaining Rooms
Implement the living room, study, memory room, and radio room using the established architecture.

Each must have its own visual identity, story, and interactions.

### Checkpoint 5 — Discovery and Easter Egg System
Implement persistent discoveries, interconnected clues, hidden compartments, and Room 307.

### Checkpoint 6 — Atmosphere and Polish
Improve lighting, materials, audio, transitions, camera controls, and mobile responsiveness.

### Checkpoint 7 — Final QA
Test every room, every window, every interactive object, all discovery conditions, and all navigation paths.

Update `checkpoint.md` after each implementation checkpoint. Document completed work, remaining work, technical decisions, known issues, and the next exact step.

---

## Final Direction

I want someone to enter this building and become curious about what is happening inside.

They should see a window, wonder what is behind it, click it, and suddenly find themselves inside a beautifully furnished room.

Then they should notice a photograph, inspect it, discover a note, open a drawer, hear something unusual, and gradually uncover a story.

They should be able to spend time in one room without feeling forced to move to another.

**The building is the world. The rooms are individual experiences. The objects tell the stories. The Easter eggs reward curiosity.**

Do not optimize for the number of rooms or the number of objects. Optimize for the quality of exploration and the feeling of discovering something meaningful.

I want this to feel like an actual interactive world, not a 3D website with decorative rooms.

**Mandatory: Inspect Before Implementing. Preserve existing working functionality, and do not begin coding until you have documented the current architecture and implementation plan.**

---

**Added by the owner at 08:19 UTC the same day, as section 15 of the brief:**

## 15. Blender-First 3D Asset Production Pipeline

**Blender must be treated as the primary 3D modeling, environment-design, and asset-production tool. Three.js is responsible for rendering and interactive exploration in the browser.**

Do not attempt to construct every detailed interior entirely through procedural Three.js geometry when Blender is better suited for producing high-quality environments.

### A. Blender Environment Creation

Use Blender to create and refine:

1. The complete exterior building architecture.
2. Individual room interiors.
3. Walls, floors, ceilings, doors, windows, and architectural details.
4. Furniture such as beds, sofas, tables, desks, wardrobes, and bookshelves.
5. Decorative objects and personal belongings.
6. Room-specific environmental props.
7. Unique objects used for interactive discoveries and Easter eggs.
8. Hidden compartments, secret doors, and architectural details.

Every room must be modeled with realistic proportions and coherent architectural structure.

Do not use miniature city environments inside rooms.

### B. Room Modeling Standards

Each room should be a properly modeled interior environment.

Use:
- Realistic room dimensions and furniture proportions.
- Proper wall thickness.
- Realistic window and door openings.
- Beveled edges where appropriate.
- High-quality PBR materials.
- Carefully designed UV mapping.
- Appropriate texture resolution.
- Detailed furniture and props.
- Consistent object scale.

Design rooms as actual architectural interiors rather than isolated collections of floating objects.

### C. Blender Scene Organization

Keep Blender files organized and modular.

Recommended structure:

- `building_exterior.blend`
- `room_01_bedroom.blend`
- `room_02_living_room.blend`
- `room_03_study.blend`
- `room_04_memory_room.blend`
- `room_05_radio_room.blend`
- `room_307_hidden.blend`
- `shared_assets.blend`

Use reusable furniture and prop assets where appropriate.

Maintain consistent naming conventions for interactive objects.

For example:
- `interactive_bedside_clock`
- `interactive_letter_01`
- `interactive_radio`
- `interactive_desk_drawer`
- `interactive_photo_frame_01`

Interactive objects must be identifiable from Three.js after export.

### D. Blender to Three.js Integration

Use glTF 2.0 / GLB as the primary export format.

The export pipeline must preserve:
- Mesh geometry.
- Object hierarchy.
- Material assignments.
- UV coordinates.
- Texture references.
- Object names.
- Animation data where applicable.
- Appropriate lighting-related data.

Use Blender collections to organize room assets and separate interactive objects from static environment geometry.

Integrate assets using Three.js GLTFLoader.

Do not lose object names or interaction identifiers during export.

### E. Lighting and Rendering

Use Blender to design and preview the visual atmosphere of every room.

Pay particular attention to:
- Natural and artificial light sources.
- Warm and cool lighting contrasts.
- Realistic material response.
- Ambient shadows.
- Interior depth.
- Window lighting.
- Nighttime illumination.
- Emissive materials.

Use baked lighting/lightmaps where practical for static environments.

Use real-time lighting selectively for dynamic objects, lamps, toggles, and interactive elements.

Do not assume Blender's rendered appearance will automatically transfer identically to Three.js. Validate every exported environment in the actual browser renderer.

### F. Asset Optimization

The final experience must run efficiently in a browser.

Optimize Blender assets before export:
- Remove invisible geometry.
- Avoid unnecessary polygon density.
- Use sensible mesh separation.
- Create LOD versions for complex assets.
- Optimize textures.
- Reuse shared materials.
- Compress GLB assets where appropriate.
- Use Draco or Meshopt geometry compression where supported.
- Use KTX2/Basis texture compression where appropriate.

Do not sacrifice important visual details just to reduce polygon counts.

### G. Modular Room Loading

Each room should be independently loadable.

When a user enters a room:
1. Load its GLB environment.
2. Initialize its lighting and camera configuration.
3. Register its interactive objects.
4. Load its audio and discovery configuration.
5. Enable room-specific interactions.

When leaving:
1. Preserve discovery progress.
2. Dispose of unnecessary room resources.
3. Release unused textures and geometries.
4. Return to the exterior environment.

Avoid loading all detailed room interiors simultaneously.

### H. Blender Quality Assurance

Before considering a room complete:

1. Inspect the Blender model from multiple angles.
2. Check furniture placement and room proportions.
3. Verify materials and UV mapping.
4. Check lighting and shadows.
5. Verify doors, windows, and architectural openings.
6. Export to GLB.
7. Import into the actual Three.js project.
8. Compare the browser appearance against the Blender reference.
9. Fix differences in materials, lighting, geometry, and scale.

**Important:** Blender is the asset-production environment, not a substitute for testing the final browser experience. The final visual quality must be evaluated in Three.js.
