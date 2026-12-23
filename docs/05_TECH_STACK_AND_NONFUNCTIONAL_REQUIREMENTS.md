# 05 --- Recommended Technology Stack and Quality Requirements

## The Window at 03:17

This document recommends technologies and quality expectations. It
intentionally does not prescribe implementation logic, code structure,
algorithms, database queries, or deployment commands.

## 1. Recommended stack

### Web application

-   **Next.js (current stable release) + React + TypeScript** ---
    application framework, routing, server rendering, and typed UI.
-   **Three.js** --- 3D rendering engine.
-   **React Three Fiber** --- declarative React integration for
    Three.js.
-   **Drei** --- selected helpers for camera, controls, loaders, and
    scene composition.
-   **GSAP** --- carefully controlled cinematic transitions and
    timelines.
-   **CSS Modules or Tailwind CSS** --- use the styling approach already
    established in the repository; do not introduce a second styling
    system unnecessarily.

### 3D asset creation

-   **Blender** --- building, architectural details, materials, lighting
    tests, and optimized exports.
-   **glTF / GLB** --- preferred runtime asset format.
-   **KTX2 / Basis Universal** --- compressed textures where supported.
-   **Draco or Meshopt** --- geometry compression where beneficial.
-   Use baked lighting/lightmaps for static architectural illumination
    where practical; reserve dynamic lights for the active window and
    essential effects.

### Data and backend

-   **PostgreSQL** --- durable storage for moments, responses, release
    schedule, moderation, and archive metadata.
-   **Drizzle ORM** --- typed database access, if consistent with the
    existing project.
-   **Zod** --- input validation and shared schemas.
-   **Next.js server functions or a separate Node.js API** --- choose
    based on the existing repository and deployment needs; do not create
    a second backend without a clear reason.
-   **Supabase** may be considered for a fast MVP if managed Postgres,
    storage, and authentication materially reduce work. Do not use it
    alongside a second database without a reason.

### Authentication

-   Reading should not require authentication.
-   Anonymous submission should be possible with abuse-prevention
    controls.
-   If an operator/admin interface is required, use a secure private
    admin authentication mechanism.
-   Do not introduce public accounts in the MVP.

### Hosting and operations

-   Choose hosting that supports the selected Next.js deployment model
    and scheduled publishing needs.
-   Use a managed PostgreSQL service.
-   Use object storage/CDN for 3D assets and media.
-   Use a reliable server-side scheduler or managed scheduled job for
    the daily release workflow.
-   Add error monitoring and basic analytics with privacy-conscious
    configuration.

## 2. Three.js quality requirements

-   The 3D building must be a real navigable scene, not a flat image
    with hotspots.
-   Use optimized GLB assets and texture compression.
-   Keep geometry and draw calls appropriate for target devices.
-   Use realistic materials and controlled lighting.
-   Prefer baked lighting for static architecture.
-   Keep dynamic shadow casting limited and intentional.
-   Use instancing for repeated architectural elements where
    appropriate.
-   Use level-of-detail or simplified variants for mobile/low-end
    devices.
-   Load assets progressively.
-   Provide a 2D/2.5D fallback.
-   Provide reduced-motion support.
-   Avoid making the 3D canvas the only way to access content.

## 3. Global release requirements

-   Canonical release time: 03:17 UTC.
-   Release cycle: once per UTC calendar day.
-   One globally shared featured moment per cycle.
-   The release state must be authoritative and consistent across
    clients.
-   The application must handle visitors who arrive before, during, and
    after the release.
-   The client display must not depend solely on the visitor's local
    device clock.
-   The prior daily moment must remain in the archive.
-   The system must handle a missed or withdrawn scheduled item with a
    defined fallback.

## 4. Non-functional requirements

### Performance

-   Fast initial page response.
-   Show a useful loading/poster state while the 3D scene loads.
-   Prioritize the current moment's text over loading decorative scene
    assets.
-   Responsive frame rate on modern desktop hardware.
-   Graceful quality reduction on mobile and low-end hardware.
-   Avoid unnecessarily large first-load bundles.
-   Lazy-load archive and nonessential assets.

### Accessibility

-   Keyboard access to all essential controls.
-   Visible focus indicators.
-   WCAG-conscious text contrast.
-   Semantic text outside the WebGL canvas.
-   Reduced-motion mode.
-   Sound off by default.
-   No essential information conveyed by color alone.
-   Screen-reader-accessible controls and story content.

### Reliability

-   Daily release must not vary by user location.
-   Refreshes must show the same current moment.
-   A client clock mismatch must not change release state.
-   Graceful error and retry states.
-   Backups and recovery for editorial content.
-   Ability to withdraw or replace unsafe content.

### Security and privacy

-   Validate all submitted text.
-   Rate-limit submissions and reports.
-   Apply abuse-prevention measures without requiring public profiles.
-   Protect private moderation data.
-   Minimize personal data collection.
-   Secure operator access.
-   Maintain a clear privacy and retention policy.

### Observability

-   Track application errors and release failures.
-   Monitor scene loading and performance.
-   Measure anonymous aggregate engagement without invasive tracking.
-   Monitor submission and moderation volume.
-   Avoid collecting story text in analytics events.

## 5. Recommended MVP technical boundaries

Build only what the experience requires: - One public experience. - One
daily global release record. - One current moment. - Historical
moments. - Short responses. - Anonymous submissions. - Private
moderation. - 3D building scene and fallback.

Do not introduce microservices, Kubernetes, complex event streaming, a
social graph, or an elaborate user identity platform for this MVP.

## 6. Payment recommendation

Do not make payment integration a launch blocker. First validate whether
visitors return, submit moments, and share the experience. If a paid
experience is introduced later, verify provider eligibility for a
Nepal-based merchant and international customer payments before
selecting a provider. Do not assume Stripe availability.
