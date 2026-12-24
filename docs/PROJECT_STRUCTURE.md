# Project Structure — The Window at 03:17

Status: **Proposed, awaiting approval.** Nothing below exists yet except `docs/`. This layout is created step by step in the checkpoints. Folders are added when their first real file arrives, never as empty placeholders.

Principles:
- **One Next.js app at the repository root.** There is no monorepo and no `packages/` folder.
- **Organized by responsibility, not by file type.** The scene, the experience glue, the features, the server and the design system each have one home.
- **Shallow.** Most folders are at most three levels below `src/`.
- **Small files.** Aim for under about 200 lines per file and one component or one concern each. Split a file before it becomes a "god component".
- **Hard boundaries.** `src/server/**` is server-only. `src/scene/**` is client-only. `src/shared/**` is pure and isomorphic.

```
window_at_0317/
├── CLAUDE.md                     # Rules for future development sessions (read first)
├── README.md                     # Created in CP01: setup, scripts, env, how to run
├── .env.example                  # Every env var, documented, no secrets
├── .gitattributes                # Git LFS rules for art/ binaries
├── docker-compose.yml            # Local Postgres only
├── next.config.ts
├── drizzle.config.ts
├── tsconfig.json                 # strict, path alias @/* → src/*
├── vitest.config.ts
├── playwright.config.ts
├── package.json
│
├── docs/
│   ├── README_CLAUDE.md, 01_…06_*.md, *.pdf   # Product source of truth (unchanged)
│   ├── PROJECT_ARCHITECTURE.md
│   ├── PROJECT_STRUCTURE.md
│   ├── TECHNICAL_DECISIONS.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── DESIGN_IMPLEMENTATION_GUIDE.md
│   ├── RISKS_AND_OPEN_QUESTIONS.md
│   ├── CHECKPOINT.md             # Progress log, updated at the end of every checkpoint
│   ├── CONTINUE_PROMPT.md        # Owner's paste-in prompt for continuous work
│   ├── art/                      # (CP02+) BUILDING_SPEC.md, reference board notes, asset budgets
│   └── ops/                      # (CP35+) RELEASE_RUNBOOK.md, TAKEDOWN.md, ENVIRONMENT.md
│
├── art/                          # 3D/audio SOURCE files (Git LFS), never deployed
│   ├── blender/                  # building.blend, hero-room.blend, city.blend
│   ├── scripts/                  # bpy generation/export scripts, gltf-transform pipeline script
│   ├── textures/                 # source PBR sets (with LICENSES.md for CC0 sources)
│   ├── audio/                    # source ambience (with LICENSES.md)
│   └── renders/                  # poster render sources, lookdev captures
│
├── public/
│   └── assets/                   # Built, hashed runtime assets (prototype; moves to CDN pre-launch)
│       ├── models/               # building.high.glb, building.low.glb, hero-room.glb, city.glb
│       ├── textures/             # env maps, interior atlases (.ktx2)
│       ├── posters/              # poster-desktop.avif, poster-mobile.avif (+ webp)
│       └── audio/                # ambience loops (.opus/.m4a)
│
├── src/
│   ├── app/                      # Routing only: thin pages, layouts, route handlers
│   │   ├── layout.tsx            # <html>, fonts, global tokens, analytics
│   │   ├── globals.css           # resets + imports ui/tokens.css
│   │   ├── (experience)/         # Everything that lives "in front of the building"
│   │   │   ├── layout.tsx        # Mounts ExperienceShell: persistent canvas + chrome
│   │   │   ├── page.tsx          # Building (home): current window / countdown
│   │   │   ├── m/[cycleDate]/page.tsx        # Moment reader (current or archived), SSR text
│   │   │   ├── m/[cycleDate]/opengraph-image.tsx
│   │   │   ├── archive/page.tsx  # Archive shot + accessible chronological index
│   │   │   ├── leave/page.tsx    # Leave a moment composer
│   │   │   ├── leave/receipt/page.tsx        # Check status / withdraw with receipt code
│   │   │   └── about/page.tsx
│   │   ├── (pages)/              # Plain editorial pages without scene emphasis
│   │   │   ├── privacy/page.tsx
│   │   │   └── guidelines/page.tsx
│   │   ├── editor/               # Operator-only moderation UI (plain, functional)
│   │   │   ├── layout.tsx        # Session + allow-list gate
│   │   │   ├── page.tsx          # Dashboard: today, tomorrow, queue counts, alerts
│   │   │   ├── submissions/…     # Review queue + detail (approve/reject/hold/request edit/edit)
│   │   │   ├── responses/…       # Response queue
│   │   │   ├── reports/…         # Report queue
│   │   │   ├── schedule/…        # Calendar of cycles, assign/replace, reserve queue
│   │   │   └── audit/…           # Moderation event log
│   │   ├── api/
│   │   │   ├── release/current/route.ts
│   │   │   ├── moments/[cycleDate]/responses/route.ts
│   │   │   ├── cron/release-guard/route.ts
│   │   │   ├── health/route.ts
│   │   │   └── auth/[...all]/route.ts
│   │   ├── lab/                  # DEV-ONLY scene sandbox (404 in production), tuning panels
│   │   ├── not-found.tsx
│   │   └── error.tsx
│   │
│   ├── scene/                    # ALL Three.js / R3F code. Client-only. No story text, no fetching.
│   │   ├── SceneRoot.tsx         # <Canvas>, renderer settings, tier-aware DPR, Suspense
│   │   ├── assets.ts             # Asset manifest per quality tier (URLs from ASSET_BASE_URL)
│   │   ├── building/
│   │   │   ├── Building.tsx      # Loads building GLB, applies lightmaps/materials
│   │   │   ├── Windows.tsx       # All windows: instanced glass + interior-mapping + per-slot state
│   │   │   ├── windowSlots.ts    # Slot ids ↔ positions (generated from GLB node names)
│   │   │   ├── HeroWindow.tsx    # Hinged sash/casement, curtain, active-state light
│   │   │   └── HeroRoom.tsx      # Modeled interior placed behind the current slot
│   │   ├── environment/
│   │   │   ├── Sky.tsx  City.tsx  Ground.tsx  Atmosphere.tsx (fog/haze/rain)
│   │   ├── materials/
│   │   │   ├── interiorMapping.ts  # Fake-room shader (onBeforeCompile / custom material)
│   │   │   ├── glass.ts
│   │   │   └── windowLight.ts
│   │   ├── camera/
│   │   │   ├── CameraRig.tsx     # Owns camera; idle drift + pointer parallax; plays shots
│   │   │   └── shots.ts          # Named, data-defined shots (desktop + mobile variants)
│   │   ├── timelines/            # GSAP timeline factories (pure functions over scene refs)
│   │   │   ├── approachWindow.ts  openWindow.ts  returnToBuilding.ts  releaseSequence.ts
│   │   ├── interaction/
│   │   │   └── WindowPicking.tsx  # Enlarged invisible hit proxies, hover/focus highlight
│   │   ├── quality/
│   │   │   ├── detectTier.ts     # Capability + GPU tier detection
│   │   │   └── PerformanceGuard.tsx # Runtime step-down on sustained low FPS
│   │   └── post/
│   │       └── Effects.tsx       # Tier-gated tone mapping, vignette, grain, restrained bloom
│   │
│   ├── experience/               # Glue between URL, scene, and DOM
│   │   ├── ExperienceShell.tsx   # Poster → canvas cross-fade, overlay host, fallback switch
│   │   ├── store.ts              # Zustand store: state machine, quality, motion, sound prefs
│   │   ├── machine.ts            # Pure transition table + types (unit-tested)
│   │   ├── useRouteSync.ts       # pathname ⇄ state machine
│   │   ├── Poster.tsx            # Responsive poster image (loading + static fallback)
│   │   └── Chrome.tsx            # Minimal persistent controls (home, archive, leave, sound, motion)
│   │
│   ├── features/                 # DOM features: UI + client logic + server actions
│   │   ├── release/              # Countdown, ClockOffset, useReleaseWatcher, ReleaseAnnouncer
│   │   ├── reader/               # MomentReader, MomentMeta, UnavailableMoment
│   │   ├── responses/            # ResponseList, ResponseComposer, actions.ts
│   │   ├── submission/           # LeaveMomentForm, ConsentNotice, Confirmation, ReceiptLookup, actions.ts
│   │   ├── archive/              # ArchiveIndex (DOM twin of archive windows)
│   │   ├── reports/              # ReportDialog, actions.ts
│   │   ├── sound/                # Ambience player, SoundToggle
│   │   └── editor/               # Editor tables, forms, actions.ts (all operator-gated)
│   │
│   ├── server/                   # server-only. Domain logic + data access.
│   │   ├── env.ts                # Zod-validated environment
│   │   ├── db/
│   │   │   ├── client.ts
│   │   │   ├── schema/           # moments.ts releases.ts responses.ts reports.ts moderation.ts rateLimits.ts auth.ts
│   │   │   ├── migrations/       # drizzle-kit output (committed)
│   │   │   └── seed.ts           # Labeled "opening collection"/fixture data only
│   │   ├── release/              # service.ts (current/by-date/schedule/replace), guard.ts
│   │   ├── moments/              # service.ts, dto.ts (PublicMoment mapper)
│   │   ├── responses/            # service.ts, dto.ts
│   │   ├── reports/              # service.ts
│   │   ├── moderation/           # transitions.ts (allowed status changes), audit.ts
│   │   ├── abuse/                # rateLimit.ts, turnstile.ts, hashing.ts
│   │   └── auth/                 # auth config, requireOperator()
│   │
│   ├── shared/                   # Pure, isomorphic, dependency-light
│   │   ├── time/cycle.ts         # THE release math (03:17 UTC). Exhaustively tested.
│   │   ├── schemas/              # Zod: submission, response, report, public DTOs
│   │   └── types.ts
│   │
│   └── ui/                       # Design system (no business logic)
│       ├── tokens.css            # Color, type, spacing, motion tokens (CSS custom properties)
│       ├── fonts.ts              # next/font definitions
│       ├── Button/ (incl. icon-only) TextLink/ Dialog/ TextArea/ VisuallyHidden/ LiveRegion/ StatusPage/
│       └── (each: Component.tsx + Component.module.css)
│
└── tests/
    ├── e2e/                      # Playwright specs per flow (A–G), timezone/clock/fallback specs
    ├── integration/              # DB-backed service tests (disposable DB only)
    └── fixtures/                 # Seed helpers, time helpers
```

Unit tests sit next to their file as `*.test.ts(x)`.

## Responsibilities and boundaries

| Area | Owns | Must not |
|---|---|---|
| `app/` | URLs, layouts, data loading in server components, wiring | contain business rules or 3D code; pages stay thin |
| `scene/` | Everything rendered in WebGL, camera, timelines | fetch data, render text, import from `server/` |
| `experience/` | Which state we are in, poster/fallback switch, prefs | contain feature UI beyond the minimal chrome |
| `features/` | Visitor-facing DOM UI and server actions | access the DB directly (go through `server/*/service.ts`) |
| `server/` | Rules, transactions, audit, DB, auth, abuse prevention | be imported by client code (`server-only` guard) |
| `shared/` | Pure functions and schemas used on both sides | import React, Three, or Node-only APIs |
| `ui/` | Visual primitives and tokens | know about moments, releases, or the scene |
| `art/` | Source files and build scripts for assets | be imported by the app |

Data flow into the scene is one-way. Server components load release and archive data and pass it to `experience/store`. The scene reads slot states (`current`, `archived`, `dormant`, `removed`) from the store. The scene never knows story content.

## Naming conventions

- Components: `PascalCase.tsx` + `PascalCase.module.css`. Hooks: `useThing.ts`. Other modules: `camelCase.ts`.
- GLB node names follow `docs/art/BUILDING_SPEC.md` (for example `WIN_F07_B03` = floor 7, bay 3). `windowSlots.ts` is generated from them so code never hard-codes positions.
- Cycle dates are always ISO `YYYY-MM-DD` strings in URLs and DTOs. Instants are ISO 8601 strings with a `Z` suffix.

## Additions for the explorable world (07 §11)

```
content/world/                 spaces.ts, discoveries/<space>.ts: typed fiction (labelled)
src/world/                     discovery engine, conditions, effects, progress store, daily echoes (pure)
src/scene/exterior/ interiors/ life/ audio/   new scene modules; camera/ gains ExploreRig, orbitMath, standpointMath
src/features/explore/          hints, ExitControl, Notebook, "things here" lists, FloorPicker
src/app/(experience)/room/[slug]/page.tsx
art/scripts/rooms/<slug>.py    one Blender script per space, sharing art/scripts/kit/room_kit.py
```
