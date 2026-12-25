# 09 — Master implementation brief: windows into real rooms (2026-12-25)

Status: **owner's direction, given 2026-12-25; approved in full the same day** ("i give you my full approval"), together with the audit's defaults for Q1–Q6 (`docs/AUDIT.md` §7, D87). Copied word for word from the owner's message. It extends `07_IMMERSIVE_EXPLORATION_SPEC.md` and `08_REAL_ROOMS_BRIEF.md`. Every product invariant in `CLAUDE.md` still holds; where this brief conflicts with one, the conflict is flagged in `docs/AUDIT.md` §6 and resolved there as approved.

---

# WINDOW AT 03:17 — MASTER IMPLEMENTATION PROMPT

**Mandatory: Inspect Before Implementing.**

You are working on an existing project called **The Window at 03:17**.

Your responsibility is to transform the existing 3D building into a fully immersive, explorable 3D world.

Read this entire prompt carefully before making changes.

## 1. UNDERSTAND WHAT I ACTUALLY WANT

The existing project already has a large 3D residential building with windows. The building can be rotated and viewed from different directions using the mouse. Most of the exterior is already implemented and looks good.

**Do not waste time rebuilding the existing building. Preserve its current appearance and functionality.**

The actual missing functionality is what happens when someone clicks a window.

I want every window in the building to be an actual interactive entrance to a fully designed 3D room.

The experience should work like this:

1. The user initially sees the complete 3D building.
2. They rotate it using the mouse and explore its exterior.
3. They notice different windows.
4. They hover over an actual window and see a subtle interaction effect.
5. They click that exact window.
6. The camera smoothly approaches it.
7. The camera moves through the window.
8. The user enters the actual room behind that window.
9. The room opens into a complete, detailed, realistic 3D interior.
10. The user can look around, explore, interact with objects, discover stories, and find Easter eggs.
11. The user can look outside through the same window they entered.
12. They can return to the building exterior whenever they want.

I do not want text buttons saying "Enter Room 535" or apartment-number navigation.

**The actual 3D windows must be clickable. The window itself is the entrance.**

This is the most important requirement.

## 2. BUILD ACTUAL 3D ROOMS, NOT DECORATIVE SCENES

The current implementation has failed to create the interiors I want.

I do not want:
- Miniature cities inside rooms.
- Abstract 3D landscapes.
- Floating furniture.
- Decorative room-shaped boxes.
- Static images pretending to be rooms.
- A single fixed camera showing a room preview.
- Generic procedural objects placed randomly.
- Empty rooms with a few primitive shapes.

I want properly modeled architectural interiors.

Every room must contain:

- Realistic walls.
- A floor.
- A ceiling.
- Proper doors and windows.
- Furniture.
- Decorative objects.
- Personal belongings.
- Realistic materials and textures.
- Proper lighting and shadows.
- Environmental details.
- Interactive objects.
- Unique storytelling elements.

A bedroom must look like an actual bedroom. A living room must look like an actual living room. A study must look like an actual study.

The rooms must have believable proportions, natural furniture placement, and carefully designed compositions.

Do not take shortcuts by creating visually different versions of the same generic room.

## 3. USE BLENDER AS THE PRIMARY 3D MODELING TOOL

The project already has an extensive Blender asset pipeline.

Use it properly.

Inspect the existing Blender scripts and improve them rather than blindly creating another system.

Relevant existing scripts include:

- `art/scripts/build_room.py`
- `art/scripts/build_shared.py`
- `art/scripts/render_interiors.py`
- `art/scripts/build_views.py`
- `art/scripts/export_glb.py`
- `art/scripts/bake_lightmaps.py`
- `art/scripts/optimize.mjs`
- `art/scripts/check_rooms.ts`

Determine what these scripts actually generate.

Do not assume that a rendered preview image is a fully modeled room.

Use Blender to create the actual room architecture, furniture, props, materials, textures, and interactive objects.

Export finished environments as optimized GLB assets.

Use Three.js / React Three Fiber for browser rendering and interaction.

Use GSAP for cinematic camera movements and transitions.

Preserve object names and identifiers during GLB export so interactive objects can be registered in Three.js.

Do not replace detailed Blender interiors with simple Three.js primitives.

Three.js primitives are acceptable for minor effects, temporary helpers, and simple runtime elements, but not as a substitute for actual room modeling.

## 4. WINDOW-TO-ROOM SPATIAL CONNECTION

Every clickable window must map to its corresponding room.

The relationship must be physically believable.

Each window needs:
- A unique ID.
- A corresponding room ID.
- World position.
- Window orientation.
- Camera entry position.
- Camera entry orientation.
- Room asset reference.

When the user clicks a window, the camera must approach the exact selected window and travel through its opening.

The interior must be correctly positioned relative to the exterior building.

Do not show an unrelated interior after the camera reaches the window.

Avoid camera clipping, sudden teleportation, incorrect scaling, and disconnected scenes.

The user should feel like they physically entered the actual building.

## 5. FULL IMMERSIVE INTERIOR MODE

Once inside a room, the experience should become full-screen and immersive.

The building exterior should no longer dominate the screen.

Allow the user to:
- Look left and right.
- Look up and down.
- Explore the entire room.
- Inspect objects.
- Zoom into details.
- Explore different camera viewpoints.
- Interact with furniture and belongings.
- Look outside through the actual window.
- Return to the exterior.

Use an appropriate first-person or bounded orbit exploration camera.

Do not restrict the user to one static camera angle.

Implement comfortable desktop mouse controls and mobile touch controls.

The interior should feel like a place the user has entered, not a 3D image they are viewing.

## 6. DESIGN THE ROOMS AND STORIES YOURSELF

I do not have predefined room designs or stories.

You have creative freedom to design them.

However, each room must have a distinct personality, environment, atmosphere, narrative, interactive objects, and Easter eggs.

Use the following concepts as the initial direction.

### Room 01 — The Sleepless Bedroom

Atmosphere: Quiet, intimate, melancholic, nighttime.

Create an actual bedroom with:
- A realistic bed.
- Pillows and blankets.
- A bedside table.
- A digital clock.
- A warm lamp.
- A wardrobe.
- A desk.
- Books.
- Personal belongings.
- Photographs.
- A window overlooking the nighttime city.

Interactions:
- Turn the lamp on and off.
- Inspect the clock.
- Read a handwritten note.
- Open a drawer.
- Inspect photographs.
- Explore a book.
- Look outside.

Story:

Someone has been awake for many nights, waiting for someone or something.

Gradually reveal the story through the objects.

### Room 02 — The Tea Living Room

Atmosphere: Warm, nostalgic, peaceful.

Create a fully furnished living room with:
- A sofa.
- A coffee table.
- Teacups.
- Bookshelves.
- Photographs.
- A radio.
- Warm lamps.
- Personal belongings.
- A window with rain outside.

Interactions:
- Inspect teacups.
- Read an old letter.
- Turn on the radio.
- Explore bookshelves.
- Inspect photographs.
- Find a hidden message.

Story:

Two people once shared this room. One of them stopped coming.

Reveal the story through the environment.

### Room 03 — The Unsent Letters Study

Atmosphere: Mysterious, intellectual.

Create a detailed study with:
- A wooden desk.
- A chair.
- Bookshelves.
- Books.
- A writing lamp.
- Papers.
- Envelopes.
- A typewriter or computer.
- A calendar.
- A locked drawer.

Interactions:
- Read letters.
- Open a notebook.
- Inspect the calendar.
- Discover a hidden compartment.
- Unlock the drawer using a clue.

Story:

Someone has written many letters but never sent them.

Gradually reveal who the letters were intended for.

### Room 04 — The Memory Room

Atmosphere: Emotional, nostalgic, dreamlike.

Create a room filled with:
- Photographs.
- Photo albums.
- An old camera.
- Shelves.
- Personal belongings.
- Memorabilia.
- A comfortable chair.
- A small table.

Interactions:
- Open photo albums.
- Inspect photographs.
- Discover hidden details.
- Find objects connecting to other rooms.

Story:

Someone is trying to preserve memories of a person or a time that is slowly disappearing.

### Room 05 — The Radio Room

Atmosphere: Strange, isolated, mysterious.

Create a detailed room containing:
- Vintage radio equipment.
- A desk.
- Multiple radio receivers.
- Dials and switches.
- Headphones.
- Audio equipment.
- Papers with unusual frequencies.
- A chair.
- Dim lighting.

Interactions:
- Turn radio dials.
- Listen to different frequencies.
- Find unusual transmissions.
- Inspect handwritten frequencies.
- Decode messages.

Story:

Someone has been receiving transmissions that should not exist.

One transmission should reference another room.

### Hidden Room 307

This room should not be immediately accessible.

Users must discover it through interconnected clues in the other rooms.

For example:
- A number in the study.
- A frequency in the radio room.
- A detail in a photograph.

Combining these discoveries unlocks Room 307.

Make this the most mysterious room in the building.

Its contents should reveal an important part of the larger story.

You can expand and improve all these ideas.

## 7. EVERY ROOM MUST HAVE INTERACTIVE OBJECTS

Create a reusable interaction system.

Objects should support different interaction types:

- Inspect: Move closer and reveal details.
- Read: Display a letter, note, or document.
- Open: Open a drawer, cupboard, book, or container.
- Toggle: Turn an object on or off.
- Listen: Play audio.
- Discover: Reveal a secret or clue.

When clicking an interactive object:
1. Provide a subtle visual response.
2. Optionally move the camera closer.
3. Show an elegant contextual interface.
4. Display the relevant content.
5. Allow the user to close the interaction and continue exploring.

Avoid browser alerts and generic popups.

Some objects should have multiple interaction states.

Some discoveries should depend on clues found in other rooms.

Persist discovered content when the user revisits the building.

Not every object needs to contain a secret. Ordinary objects are also important for making rooms feel real.

## 8. THE WINDOW MUST SHOW THE ACTUAL OUTSIDE WORLD

This is mandatory.

When the user is inside a room, they must be able to look outside through the same window they entered.

The view should be spatially consistent with the exterior building.

Use the existing exterior environment and city assets where possible.

The user should see:
- Surrounding buildings.
- Nighttime city atmosphere.
- Other illuminated windows.
- Environmental lighting.
- Rain or atmospheric effects where appropriate.

Do not use a static city photograph or an unrelated background image.

Implement an appropriate rendering approach so the interior and exterior feel like one connected world.

Optimize rendering to avoid unnecessarily duplicating the entire exterior scene.

## 9. DAILY FEATURED WINDOW — THE MAIN PRODUCT CONCEPT

The core identity of The Window at 03:17 is that one window becomes the featured window every day.

Every day at exactly **03:17 UTC**, a particular window is selected.

All users around the world should see the same featured window on that UTC date.

The featured window should have a subtle but recognizable visual treatment on the building:
- A warm glow.
- Slightly brighter illumination.
- Subtle curtain movement.
- An atmospheric visual cue.

Do not make it flashy.

### The daily moment

Inside this featured room, there should be a moment left by a stranger somewhere in the world.

It might be:
- A personal memory.
- A confession.
- A photograph.
- A message.
- A thought.
- Something someone misses.
- A personal experience.
- A message to an unknown person.
- A hopeful or unusual story.

The content must feel human and authentic.

Avoid generic AI-generated motivational quotes.

The moment should be physically integrated into the room.

For example:
- A handwritten letter on a desk.
- A photograph inside a drawer.
- An audio recording on a radio.
- A message inside a book.

### Daily moment interaction

Allow users to:
- Read the moment.
- Listen to it when audio is available.
- React to it.
- Leave a thoughtful response where appropriate.
- Save or revisit moments where supported.
- Explore older moments through an archive if appropriate.

Design a contribution experience that allows strangers to leave moments for future featured windows.

Include content moderation and privacy protection.

### Scheduling

Daily selection must be server-authoritative and globally synchronized.

Requirements:
- One featured window per UTC date.
- Same window and content for every visitor on that date.
- No client-side random selection.
- No reliance on local browser time.
- Persist the daily selection.
- Avoid accidental repetition.

Inspect the existing database and backend implementation before introducing anything new.

Reuse existing infrastructure wherever possible.

## 10. EXPLORATION AND EASTER EGGS

Make the building interesting even when someone is not visiting the daily window.

Ideas:
- A silhouette behind a curtain.
- A window that changes illumination.
- An unusual reflection.
- A recurring symbol.
- A mysterious sound.
- A hidden note.
- A secret compartment.
- An object that changes after visiting another room.
- A window with something unusual visible inside.
- A discovery that only appears after solving another clue.

Some discoveries should be purely atmospheric.

Others should contribute to the larger narrative.

Create a subtle discovery journal recording:
- Rooms explored.
- Objects inspected.
- Clues discovered.
- Secrets unlocked.
- Daily moments visited.

Do not turn the experience into a conventional achievement game.

## 11. SOUND DESIGN

Sound is a core part of the experience.

Use free, legally usable sound effects from:

- https://freesound.org/
- https://pixabay.com/sound-effects/
- https://mixkit.co/free-sound-effects/
- https://opengameart.org/

Check licenses before using assets.

Prefer CC0 or commercially usable sounds.

Create an attribution/license document.

Sound direction:

Exterior:
- Distant traffic.
- Nighttime city ambience.
- Wind.

Bedroom:
- Clock ticking.
- Gentle nighttime ambience.
- Distant traffic.

Living room:
- Rain.
- Radio.
- Indoor ambience.

Study:
- Paper movement.
- Writing sounds.
- Drawer opening.

Memory room:
- Soft atmospheric ambience.

Radio room:
- Static.
- Frequency tuning.
- Distant transmissions.

Transitions:
- Window opening.
- Curtain movement.
- Soft wind.
- Subtle camera transition audio.

Implement room-specific ambience, spatial audio where practical, interaction sounds, volume controls, mute controls, and smooth audio crossfades.

Respect browser autoplay restrictions.

When entering a room, exterior ambience should fade out while the interior ambience fades in.

## 12. USER EXPERIENCE

The experience should prioritize the 3D world.

When entering a room, activate full-screen immersive mode.

Keep UI minimal.

Provide:
- A subtle exit control.
- A room title.
- Small interaction indicators.
- Audio controls.
- A discovery journal.
- Daily featured window indication.

Do not create unnecessary dashboards, cards, navigation bars, or apartment-number menus.

Desktop:
- Mouse-based window selection.
- Mouse-based camera controls.
- Keyboard support where appropriate.

Mobile:
- Touch-based window selection.
- Drag-to-look.
- Pinch-to-zoom where appropriate.
- Clear exit controls.

Make all transitions comfortable and avoid motion sickness.

## 13. EXISTING TECHNOLOGY STACK

Use the current project's existing dependencies:

- Next.js 16.5.3
- React 19.3.1
- Three.js 0.187.0
- React Three Fiber 9.8.2
- Drei 10.7.9
- GSAP 3.15.1
- Three.js postprocessing
- Blender
- GLTF Transform
- Meshoptimizer
- Sharp
- TypeScript 6
- Drizzle ORM
- PostgreSQL

Do not introduce a new rendering framework.

Do not install unnecessary dependencies.

Do not rewrite working application logic.

Use:
- Blender for 3D asset production.
- GLB for optimized asset delivery.
- Three.js / React Three Fiber for rendering and interaction.
- GSAP for cinematic transitions.
- Existing backend/database infrastructure for persistent content.

## 14. IMPLEMENTATION PROCESS

Do not rush through the implementation.

### Checkpoint 1 — Audit

Inspect the complete repository.

Understand:
- Current building implementation.
- Window geometry and identifiers.
- Existing room generation.
- Blender scripts.
- Actual Blender assets.
- GLB files.
- Camera controls.
- Existing transitions.
- Daily featured window functionality.
- Database and backend.
- Sound implementation.
- Tests.

Identify why the current rooms do not meet the requirements.

Create:
- `AUDIT.md`
- Updated `checkpoint.md`
- A detailed technical implementation plan.

Do not code before completing this audit.

### Checkpoint 2 — Window Interaction

Implement the actual clickable window system.

Make window-to-room mapping accurate.

Implement camera approach, window entry, room entry, and exit.

Test multiple windows.

### Checkpoint 3 — First Complete Room

Create the Sleepless Bedroom in Blender.

It must be a fully modeled, realistic, detailed, explorable room.

Implement:
- Architecture.
- Furniture.
- Materials.
- Lighting.
- Exterior window view.
- Multiple interactive objects.
- Story.
- Easter eggs.
- Sound.

Test it inside the actual browser application.

Do not proceed until this room is genuinely good.

### Checkpoint 4 — Remaining Rooms

Create all other rooms to the same quality standard.

Every room must be individually explorable and visually unique.

### Checkpoint 5 — Discoveries

Implement object interactions, clue collection, persistent discoveries, interconnected secrets, and Room 307.

### Checkpoint 6 — Daily Experience

Implement the daily featured window, daily moment, UTC synchronization, and contribution/reaction functionality where supported.

### Checkpoint 7 — Sound and Polish

Implement room-specific sound, spatial audio, cinematic transitions, mobile controls, and visual polish.

### Checkpoint 8 — Final QA

Test the complete experience.

Run:
- Lint.
- Typecheck.
- Unit tests.
- World coverage tests.
- Art validation.
- Room validation.
- Production build.
- Browser tests.

Fix actual failures rather than hiding or bypassing them.

Update `checkpoint.md` at every checkpoint with:
- Completed work.
- Files changed.
- Blender assets created.
- Tests performed.
- Remaining work.
- Known issues.
- Next exact implementation step.

## 15. STRICT DEFINITION OF DONE

The project is not complete merely because:
- A Blender script executes.
- A GLB file exists.
- A room preview renders.
- A camera animation works.
- A few interactive objects exist.

It is complete only when:

1. Actual building windows are clickable.
2. Clicking a window enters its corresponding room.
3. The camera physically approaches and enters the window.
4. The room is a real, detailed 3D interior.
5. The room is fully explorable.
6. The user can inspect and interact with objects.
7. The room has its own story and Easter eggs.
8. The user can look outside through the same window.
9. The user can return to the exterior.
10. Every implemented room has its own identity.
11. The daily featured window works globally at 03:17 UTC.
12. Room-specific sound effects work.
13. Mobile and desktop experiences work.
14. The final experience is tested in the actual browser.

Do not call placeholder geometry a finished room.

Do not claim an interaction works without testing it.

If something cannot be implemented, document the exact technical blocker.

## 16. FINAL CREATIVE DIRECTION

I want the user to become curious about what exists behind every window.

They should be able to explore the building freely.

Every window should feel like an invitation.

Every room should feel like a real place.

Every object should have a reason to exist.

Every story should feel different.

Every discovery should make the user want to explore further.

The daily featured window should give people a reason to return tomorrow.

The experience should be cinematic, atmospheric, mysterious, emotional, and genuinely interactive.

**Do not build another 3D building demo. Build the world that exists behind the windows.**

Prioritize the actual 3D interiors over additional exterior decoration.

Build one exceptional room first, establish the correct architecture, and then extend that quality to every other room.

**Mandatory: Inspect Before Implementing. Preserve existing working functionality. Never report unfinished placeholder work as completed.**

---

# FIRST ACTION

Start with Checkpoint 1 only.

Do not immediately start coding.

Inspect the existing repository and Blender pipeline, determine exactly why the current implementation fails to produce the intended rooms, and create `AUDIT.md` and an updated `checkpoint.md`.

Then present:
1. What currently exists.
2. What is missing.
3. Why the previous implementation failed.
4. Which existing files and scripts need modification.
5. The proposed architecture for actual window-to-room exploration.
6. How Blender will produce the real room interiors.
7. How the exterior view will work from inside rooms.
8. The implementation sequence and testing strategy.

Wait for my approval before proceeding with Checkpoint 2.
