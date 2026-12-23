# 06 --- Claude Working Rules

## The Window at 03:17

You are working on **The Window at 03:17**, an immersive, global daily
storytelling experience. These documents are the product and design
source of truth.

## 1. Mandatory inspection before implementation

Before changing code: 1. Inspect the complete existing repository
structure. 2. Read the existing README and all relevant documentation.
3. Inspect package manifests, framework versions, styling conventions,
routing, reusable components, and existing design tokens. 4. Identify
existing backend, database, authentication, storage, analytics, and
deployment integrations. 5. Inspect any existing 3D assets, Three.js
code, design references, and image assets. 6. Identify constraints,
risks, duplicate implementations, and missing requirements. 7. Do not
assume the repository is empty or replace existing conventions without
justification.

If this is a new repository, confirm that and establish a concise
project structure proposal before coding.

## 2. Read the product documents

Read all of these before implementation: -
`01_PRODUCT_REQUIREMENTS.md` - `02_DESIGN_DIRECTION.md` -
`03_UX_FLOWS_AND_INFORMATION_ARCHITECTURE.md` -
`04_CONTENT_SAFETY_AND_MODERATION.md` -
`05_TECH_STACK_AND_NONFUNCTIONAL_REQUIREMENTS.md`

Treat the PDF as a consolidated reference. If a conflict exists, flag it
instead of silently choosing.

## 3. Product invariants --- do not change

-   One global release per UTC day at 03:17 UTC.
-   One shared featured moment for all visitors worldwide during that
    cycle.
-   No per-timezone release schedule.
-   The current moment remains accessible until the next global release.
-   Previous moments remain in the archive.
-   The building is the main interface and navigation metaphor.
-   The original moment must remain visually dominant over responses.
-   No conventional endless social feed.
-   Reading should not require an account.
-   Submissions are reviewed and publication is not guaranteed.
-   Provide a non-3D fallback and reduced-motion support.

Do not reinterpret these requirements without asking for approval.

## 4. Design quality is a core requirement

Do not produce a generic website with a Three.js background. The
building itself must be the experience.

The visual target is a large, believable, cinematic residential building
at night: - Realistic architecture, scale, materials, window recesses,
glass, and interior depth. - Warm interior light against a cool night
environment. - Controlled shadows, reflections, and atmospheric depth. -
One active window that draws attention naturally. - Deliberate camera
movement and a convincing window-opening transition. - A quiet,
editorial reading experience. - Responsive mobile composition and
performance-aware quality scaling.

Do not use excessive neon, bloom, particles, generic glassmorphism,
dashboard cards, or toy-like low-poly visuals. If actual high-quality 3D
assets are needed, state what must be created in Blender rather than
pretending CSS shapes are equivalent.

## 5. Preserve the existing project

-   Reuse existing components, hooks, utilities, and integrations where
    appropriate.
-   Do not duplicate authentication, database, API, admin, or
    state-management systems.
-   Do not change existing API response shapes, routes, payloads,
    database behavior, or integrations unless explicitly required and
    approved.
-   Do not introduce a new styling system when the project already has
    one.
-   Avoid unnecessary dependencies.
-   Do not perform destructive database tests.
-   Keep files focused and maintainable; avoid giant components.
-   Do not weaken type safety to make implementation easier.

## 6. Plan before coding

After inspection, produce: - A concise technical/product audit. - A list
of confirmed existing capabilities to reuse. - A gap analysis against
the requirements. - Proposed architecture and key data concepts. - A
component/scene inventory. - A risk list, especially for global release
timing, 3D performance, content moderation, and mobile UX. - A phased
implementation plan.

Do not begin broad implementation until the plan is coherent.

## 7. Checkpoint workflow

Split work into checkpoints of approximately 1.5--2 hours each. At the
end of every checkpoint: - Update `checkpoint.md`. - Record completed
work. - Record changed files and why. - Record tests/checks performed
and results. - Record known issues and decisions. - State the exact next
checkpoint. - Ensure the project remains runnable.

Do not leave the repository in a broken state between checkpoints.

## 8. Testing expectations

Test: - Global release behavior across different timezones. - Same
moment before and after refresh. - Transition at 03:17 UTC. - Archive
transition. - Submission and response validation. - Moderation and
reporting states. - Mobile layout and touch interactions. -
Reduced-motion and sound-off behavior. - WebGL failure fallback. -
Keyboard navigation and readable content. - Performance on a
representative mobile device.

Do not claim a test passed unless it was actually run.

## 9. Documentation

Keep documentation current. Add or update: - `README.md` -
`checkpoint.md` - Product/design decisions where relevant - Environment
variable documentation (never include secrets) - Any required
operational notes for the daily release and moderation workflow

## 10. Final report

At completion, provide: - Summary of implemented experience. -
Requirements completed and deferred. - Important architectural
decisions. - Main files/components changed. - Routes and API contracts
added or changed, including request/response shapes and validation
errors if applicable. - Database changes. - Tests run and exact
results. - Known limitations and risks. - How to run the project. -
Recommended next checkpoint.

Do not claim that the product is production-ready if moderation
operations, global release reliability, accessibility, or mobile
performance remain unverified.
