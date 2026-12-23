# 02 --- Design Direction

## The Window at 03:17

## 1. The design ambition

Create a fully immersive, cinematic 3D website centered on a large,
mysterious apartment building at night. The building should feel
physically present, as though the visitor is standing outside it in a
quiet city after midnight.

This is not a normal website with a Three.js background. The building is
the primary interface and the central storytelling device.

The result should feel: - Mysterious, quiet, atmospheric, emotionally
resonant. - Photorealistic or convincingly cinematic rather than
toy-like. - Architectural and spatial, with a sense of scale and
depth. - Carefully art-directed, not like a generic game environment. -
Premium and memorable, without excessive UI decoration.

## 2. Art direction

### Scene

-   A large multi-storey residential building, preferably with a
    distinctive silhouette and believable architectural proportions.
-   The building should occupy the visual focus and feel substantial.
-   Show depth: facade, balconies, window recesses, frames, glass,
    interior rooms, roofline, side walls, and subtle environmental
    context.
-   The surrounding world should support the building rather than
    compete with it: night sky, distant urban silhouettes, subtle
    atmospheric haze, restrained ground plane, optional rain or mist.
-   Avoid a generic flat facade or a simple image plane.
-   Avoid a visibly artificial miniature/diorama look unless
    deliberately used as a secondary archive view.

### Color palette

-   Deep midnight blue, charcoal, near-black, cool slate, muted steel.
-   Warm amber, tungsten, or soft golden light from selected windows.
-   Very restrained accents for interface states.
-   Avoid neon cyberpunk colors, saturated purple gradients, excessive
    bloom, and bright dashboard-style colors.

### Lighting

Lighting is a primary storytelling tool. - Use warm interior light
against cool exterior darkness. - Window light should have believable
falloff and subtle variation. - Selected window must be unmistakable
without looking like a glowing button. - Add soft ambient illumination
and restrained atmospheric depth. - Shadows should feel grounded and
consistent with the scene. - Avoid harsh, flat, uniform lighting. -
Avoid excessive bloom that destroys window and facade detail. - Use
reflections sparingly and only where they improve realism. - The active
window may cast a subtle glow onto nearby facade elements.

### Materials

-   Distinct materials for brick, concrete, stone, painted metal, glass,
    wood, and interior curtains.
-   Roughness and reflectivity should vary realistically.
-   Avoid plastic-looking surfaces.
-   Use subtle imperfections and variation to avoid a sterile
    computer-generated appearance.
-   Window glass should not be an opaque black rectangle; use convincing
    reflections and glimpses of interior depth.

## 3. Camera and spatial experience

-   Initial camera position should establish the building's scale and
    mystery.
-   Use a slow, restrained camera drift or parallax rather than constant
    motion.
-   Camera movement must never make reading or navigation difficult.
-   Selecting the daily window should create a smooth, deliberate camera
    approach.
-   The transition should feel like moving closer to a real place, not a
    UI zoom effect.
-   Provide a clear return path to the full building.
-   Camera controls should be subtle and constrained; avoid disorienting
    free-fly controls.
-   The user must always understand where they are and how to return.

## 4. Window behavior

### Current daily window

-   The current window is the visual focal point.
-   Before 03:17 UTC, the window should feel dormant or subtly
    expectant.
-   At the global opening, a deliberate lighting sequence signals the
    release.
-   The window opens physically or appears to open through a convincing
    layered animation.
-   Reveal the room interior gradually; avoid abrupt modal popups.
-   The moment text appears only after the visitor has reached the
    reading state.

### Archive windows

-   Previously published moments are represented by windows with a
    distinct but restrained archived state.
-   The current window must remain visually dominant.
-   Archive windows should be discoverable without making the building
    look cluttered.
-   Selecting an archive window opens that historical moment.
-   Do not put text labels on every window in the 3D scene.

## 5. UI over the 3D scene

The interface should feel integrated into the world but remain highly
readable. - Minimal typography and controls. - Use a refined editorial
type system: expressive display face for short titles, highly readable
sans-serif for body text. - Keep interface elements away from the active
window's focal area. - Use subtle translucent surfaces only when needed;
avoid glassmorphism everywhere. - Do not use a conventional navbar that
dominates the scene. - Provide clear controls for sound, accessibility,
archive, leave a moment, and returning home. - Keep the daily opening
time visible in a quiet, elegant way. - Avoid permanent floating
widgets, oversized pills, and dashboard cards.

## 6. Moment reading experience

The reading state must be a calm contrast to the cinematic 3D scene. -
The story is the hero. - Use a comfortable text measure and generous
line height. - Avoid putting the story inside a tiny card. - Keep title,
date, and body hierarchy clear. - Do not display responses beside the
story in a dense two-column layout on mobile. - Responses should appear
below or as a deliberate secondary layer. - Provide a restrained
transition between building and reading states. - Include a clear
close/back-to-building control.

## 7. Responses and submissions visual design

### Responses

-   Show a small number at a time.
-   Use individual, well-spaced typographic entries.
-   Avoid avatars, usernames, reaction counters, nested reply trees, and
    social feed conventions.
-   Provide a "read another response" or "reveal more" interaction
    rather than dumping everything at once.
-   Keep the original moment visually dominant.

### Leave a moment

-   A focused, distraction-free composition.
-   One main text input with a clear character guidance.
-   Explain anonymity, review, and publication consent in plain
    language.
-   Avoid a multi-step form unless necessary.
-   Show a thoughtful confirmation after submission, such as a dim
    window joining the building's future.

## 8. Motion design

Motion should be cinematic, purposeful, and physically plausible. - Slow
ambient movement in clouds, mist, rain, distant lights, or subtle camera
drift. - A distinct opening sequence at 03:17 UTC. - Smooth camera
approach when selecting a window. - Gentle interior light changes. -
Subtle window opening/curtain movement. - Elegant transitions into and
out of story reading. - Small tactile feedback on interactive
controls. - Avoid constant particle effects, spinning objects, excessive
parallax, elastic UI, or motion that competes with reading. - Respect
reduced-motion preferences. - Never make essential content depend on
animation.

## 9. Sound design

-   Sound is optional and off by default.
-   If enabled, use restrained environmental ambience: distant city hum,
    wind, subtle rain, room tone.
-   Avoid horror stingers, jump scares, loud transitions, or copyrighted
    recognizable music.
-   Provide a persistent, obvious sound toggle.
-   The site must be fully understandable with sound disabled.

## 10. Responsive design

### Desktop

-   Full immersive building scene with spatial depth.
-   Larger camera composition and controlled exploration.
-   Reading experience can use a wider editorial layout while
    maintaining a readable text measure.

### Mobile

-   Do not simply shrink the desktop scene.
-   Use a deliberately composed camera framing that makes the building
    legible on a narrow viewport.
-   Simplify geometry, lighting, shadows, and effects where necessary.
-   Keep touch targets comfortable.
-   Use a clear tap-to-open interaction.
-   Ensure story reading and submission feel native and effortless.
-   Avoid tiny windows that are impossible to select.
-   Provide a high-quality static or simplified 2.5D fallback on
    constrained devices.

## 11. Performance and realism balance

Visual fidelity must be progressive: - High-quality desktop experience
where hardware allows. - Scaled rendering quality on mid-range
devices. - Reduced scene complexity on mobile. - Lazy-load nonessential
scene assets. - Avoid blocking the first meaningful content on large 3D
assets. - Provide a poster/placeholder scene while assets load. - Avoid
excessive real-time shadow-casting lights; use baked or precomputed
lighting where appropriate. - Preserve readable content even if the 3D
scene fails.

## 12. Avoid these visual mistakes

-   A flat background image with a few clickable window rectangles.
-   A low-poly toy building.
-   A generic sci-fi neon city.
-   A standard SaaS landing page wrapped around a 3D canvas.
-   Too many glowing windows competing for attention.
-   Overdone bloom, lens flares, particles, and fog.
-   A permanent visible comment feed.
-   Text placed directly over visually busy geometry.
-   Motion that causes nausea or prevents interaction.
-   A design that looks impressive in a screenshot but is confusing to
    use.

## 13. Quality bar

The first impression should be: "This feels like a place."

The active window should feel like a real physical location in the
building. The transition from the building to the story should feel
intentional and emotionally paced. The overall experience should be
memorable even before a visitor reads the first moment.
