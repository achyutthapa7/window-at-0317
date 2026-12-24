# Project Architecture — The Window at 03:17

Status: **Proposed, awaiting approval** (2026-12-23). Nothing here has been implemented yet.

This document describes how the product defined in `01`–`05` is built. It does not restate the product requirements: it refers to them by document and section (for example `01 §3` = `01_PRODUCT_REQUIREMENTS.md`, section 3). Technology choices and their alternatives are argued in `TECHNICAL_DECISIONS.md`; the folder layout is in `PROJECT_STRUCTURE.md`.

---

## 1. Product understanding (what the architecture must serve)

- **One building, one window, one moment, every day.** The 3D building is the interface. Windows are the navigation and the archive.
- **One global release per UTC day at 03:17 UTC.** Every visitor sees the same current moment until the next release. The server decides when it changes; client clocks never do (`01 §3`, `05 §3`).
- **Reading needs no account.** Submitting moments and responses is anonymous to the public, reviewed before publication, and rate-limited.
- **Editorial, not social.** Moments are chosen by editors. Responses are short, moderated and progressively revealed. There are no likes, profiles or feeds.
- **Atmosphere never beats access.** All story text is semantic HTML outside the canvas. A non-WebGL path, reduced motion and sound-off-by-default are requirements, not polish.

Architectural consequence: the system is **two very different halves in one codebase**:

1. A **cinematic client**: a persistent WebGL scene, camera and animation timelines, and an editorial DOM layer on top.
2. A **small, strict, server-side content system**: release schedule, moments, responses, reports, moderation and audit.

These halves meet at a narrow, typed boundary: the **public release state** and **published moment** data.

---

## 2. System overview

```
                        ┌────────────────────────────────────────────┐
 Visitor browser        │ Next.js app (one deployable, one repo)     │
 ┌─────────────────┐    │                                            │
 │ DOM layer       │◄──►│ App Router pages (SSR/ISR)                 │
 │ (reader, forms, │    │   /  /m/[date]  /archive  /leave  /about   │
 │  chrome)        │    │                                            │
 │ ─────────────── │    │ Route handlers / server actions            │
 │ WebGL scene     │    │   release state, responses, submissions,   │
 │ (R3F, client-   │    │   reports, cron guard, health              │
 │  only, lazy)    │    │                                            │
 └───────┬─────────┘    │ Editor (operator-only) /editor/*           │
         │              │                                            │
         │ GLB/KTX2/    │ server/ domain services ─► Drizzle ─► Postgres
         │ audio/posters└────────────────────────────────────────────┘
         ▼                         ▲                 ▲
   Asset CDN (object storage)      │ scheduled guard │ errors / analytics
                                   └── cron ─────────┘   (Sentry, cookieless analytics)
```

- **One Next.js application** (App Router, TypeScript) serves the public experience, the public API, the operator editor and scheduled endpoints. There is no separate backend service (`05 §5`).
- **PostgreSQL** is the only datastore. Rate limiting is also stored there at MVP scale.
- **Object storage + CDN** serves immutable, content-hashed 3D assets, posters and audio.
- **A scheduled job** guards the release. It never *performs* the release (see §4).

---

## 3. Client architecture

### 3.1 Two layers, one experience

| Layer | Technology | Holds | Never holds |
|---|---|---|---|
| Scene layer | Three.js via React Three Fiber, selected Drei helpers, GSAP timelines | building, windows, hero room, camera, atmosphere, hit-testing | any story text, any business logic |
| DOM layer | React server and client components, CSS Modules | reader, responses, composers, countdown, chrome, archive index, editor | 3D state beyond what the experience store exposes |

The canvas is mounted **once** in the experience layout and **persists across route changes**. Navigating from `/` to `/m/2027-01-14` does not remount the scene. The route change drives a camera timeline instead. This is what makes it feel like one continuous place rather than pages.

### 3.2 URL is the source of truth for "where am I"

| URL | Experience state | Scene shot |
|---|---|---|
| `/` | Building (current window active, or before-opening countdown) | `establishing` |
| `/m/[cycleDate]` | Moment reading (current or archived) | `window:<slot>` → open |
| `/archive` | Archive exploration | `archive-wide` |
| `/leave` | Leave a moment | `quiet` (scene dimmed) |
| `/about`, `/privacy`, `/guidelines` | Static editorial pages | dimmed |

Why: share links (`03 §12`), the back button, deep links and the non-WebGL fallback all work for free. Every reading URL is **server-rendered with the full story text**, so it is readable before (or without) any 3D loading.

### 3.3 Experience state machine

A small typed state machine in a Zustand store (`src/experience/`) coordinates route, scene and DOM:

```
loading ─► building ─► approaching ─► reading ─► returning ─► building
               │  ▲                       │
               ▼  │                       └─► (responses / compose sub-states in DOM)
            archive ─► approaching(archived slot) ─► reading(archived)
any ─► releaseTransition (03:17 event) ─► building
any ─► fallback (no WebGL / scene error)
```

- Transitions are explicit and typed. Illegal transitions are ignored and logged in development.
- GSAP timelines are started *by* state transitions and report completion back. They can be interrupted (for example, a fast "back" during an approach reverses the timeline instead of jumping).
- With reduced motion, the same states are used with short cross-fades instead of camera flights.

### 3.4 Progressive delivery

1. **HTML first**: SSR delivers chrome, countdown, the current moment's metadata and, on `/m/*`, the full text.
2. **Poster**: a Blender-rendered still from the exact initial camera position (desktop and mobile crops) shows instantly as the loading state *and* as the non-WebGL fallback.
3. **Scene**: the R3F bundle is dynamically imported, client-only, after first paint. It loads the GLB for the selected quality tier and then cross-fades from the poster with matching framing.
4. **Deferred**: hero room interior details, rain, audio and archive window states load after the scene is interactive.

### 3.5 Quality tiers

`high` (capable desktop GPU) / `medium` / `low` (most phones) / `static` (no WebGL2, very weak GPU, or the user chooses "simple mode"). Tier comes from capability detection (WebGL2, GPU tier, device memory, viewport). It **steps down at runtime** if the frame rate stays low. Details are in `DESIGN_IMPLEMENTATION_GUIDE.md §6`.

### 3.6 Accessibility of a 3D interface

- Every interactive window has a **DOM twin**: the archive index (`/archive`) is a real, keyboard-navigable list of dates. Focusing an entry highlights its window in the scene, and activating it navigates to `/m/[date]`.
- The canvas is `aria-hidden`. All meaning lives in the DOM.
- A persistent "simple mode / reduce motion" control overrides OS preferences in both directions and is stored in `localStorage`.

---

## 4. The global release mechanism

This is the most important correctness property in the product. It is designed so that **no job has to run at 03:17 for the release to happen**.

### 4.1 Definitions

- **Release instant** for cycle date `D` (a UTC calendar date) = `D` at `03:17:00.000Z`.
- **Current cycle** at server time `t` = the UTC calendar date of `t − 3h17m`. For example, at `2027-01-15T03:16:59Z` the current cycle is `2027-01-14`. At `03:17:00Z` it becomes `2027-01-15`.
- **Release record**: one row per cycle date in `releases`, linking `cycle_date` → `moment_id` and `window_slot`. It is created ahead of time by editors when they schedule a moment.

All of this time math lives in one pure, isomorphic module (`src/shared/time/cycle.ts`) with exhaustive unit tests. It is the only place the constants `03:17` and `UTC` appear.

### 4.2 Release by derivation, not by mutation

The current moment is **computed at read time**:

> current release = the non-withdrawn release whose `release_at ≤ server_now()`, with the greatest `release_at`.

- The database clock (`now()` in Postgres) is the authority. It is a single clock shared by every server instance.
- A moment scheduled for tomorrow is in the table today, but no public query can return it before its `release_at`. Public queries always filter on `release_at <= now()`. A future cycle date requested by URL returns 404, so the response does not even reveal that a moment exists.
- "Published" and "archived" are **derived**, not stored: the latest released cycle is current, and earlier released cycles are archived. A missed job therefore cannot leave stale state behind (see `RISKS_AND_OPEN_QUESTIONS.md`, Q1).

### 4.3 Caching without crossing the boundary

- Public release responses carry `Cache-Control: s-maxage = min(60, secondsUntilNextRelease)`. They have **no `stale-while-revalidate` window that could extend past the release instant**.
- Moment pages for *archived* cycles are immutable apart from removals. They are cached long and purged by tag when an editor removes content.
- The current-moment page and `/` are revalidated at the boundary by the same TTL clamp.

### 4.4 Visitors already on the page at 03:17

1. Every release payload includes `serverNow` and `nextReleaseAt`. The client stores `offset = serverNow − Date.now()` (corrected by half the round-trip) and uses it **only to display** the countdown.
2. At `nextReleaseAt` plus a random 0–20 s jitter (which spreads load), the client asks `/api/release/current`.
3. The client starts the release transition **only when the server returns a new cycle**. If the server still reports the old cycle (because of clock skew or cache), the client retries with backoff. It never guesses.
4. The release transition: the old window dims to its archived state and the new window warms up through a lighting sequence. A polite `aria-live` announcement plays, and nothing reloads the page (`03 §6`).
5. On `visibilitychange` (tab refocus after sleep), the client re-fetches the release state.

### 4.5 The release guard (scheduled job)

A cron-invoked, secret-protected route `POST /api/cron/release-guard` runs **hourly**, plus extra runs at 02:30 and 03:20 UTC. It:

- Verifies the next 7 cycles have scheduled, approved, non-withdrawn moments.
- If the **next** cycle is empty within 6 hours of its release, auto-assigns the top item of the **reserve queue** (pre-approved, editor-flagged fallback moments) and alerts operators.
- After 03:17, confirms the new release is publicly visible (a self-check through the public read path) and alerts on failure.
- Is idempotent. Running it twice, or missing a run, cannot double-publish anything.

If no scheduled moment exists *and* the reserve is empty, the product shows an explicit **holding state** ("The window stays closed tonight"). It never invents content (`PDF §3`). Exactly what the holding state displays is open question Q3.

### 4.6 Emergency takedown

An operator marks the moment `removed`. In one transaction, the service:

1. withdraws its release,
2. assigns a reserve moment to the same cycle (flagged `is_replacement`), or leaves the cycle in the holding state,
3. writes audit entries.

It then purges cache tags. Visitors already viewing get the change on their next fetch, and the reader shows a neutral "This moment is no longer available" state. The runbook is written in CP35.

---

## 5. Server architecture

### 5.1 Layers

```
app/ (routes, server actions)  →  server/<domain>/service.ts  →  server/db (Drizzle)  →  Postgres
          ▲ validate with Zod (shared/schemas)       ▲ business rules, transactions, audit
```

- **Route handlers and server actions** are thin. They parse input with Zod, call one service function, and map results to HTTP or UI states.
- **Domain services** (`release`, `moments`, `responses`, `reports`, `moderation`, `abuse`) own all rules and transactions. Every state change made by an operator writes an audit row in the same transaction.
- Everything under `src/server/` imports `server-only`, so it cannot be bundled to the client.

### 5.2 Public API surface (MVP)

| Method & path | Purpose | Auth |
|---|---|---|
| `GET /api/release/current` | `{ cycleDate, moment: PublicMoment \| null, state: 'open' \| 'holding', serverNow, nextReleaseAt }` | public |
| `GET /api/moments/[cycleDate]/responses?cursor=` | next page (3–5) of approved responses | public |
| server action `submitMoment` | create submission, returns receipt code | public, Turnstile + rate limit |
| server action `submitResponse` | create pending response | public, Turnstile + rate limit |
| server action `submitReport` | report moment/response | public, rate limit |
| `GET/POST /leave/receipt` | check status / withdraw by receipt code | receipt code |
| `POST /api/cron/release-guard` | guard job | `CRON_SECRET` header |
| `GET /api/health` | liveness + release self-check summary (no content) | public, minimal |
| `/editor/*` (pages + actions) | moderation, scheduling, reports, audit | operator session |

Reading pages fetch data in server components directly through services, not through the HTTP API. The `GET` endpoints exist for the live client: the release check at 03:17 and the response pagination.

`PublicMoment` and `PublicResponse` are explicit DTOs built by allow-list mapping. Internal fields (IP hashes, notes, original text, statuses) can never be serialized to the public by accident. Contract tests assert this.

### 5.3 Data model (conceptual)

| Table | Key fields | Notes |
|---|---|---|
| `moments` | `id`, `title?`, `body`, `original_body`, `source` (`submission`/`editorial`/`fiction`), `status`, `is_reserve`, `consent_version`, `consent_at`, `receipt_hash`, `submitter_hash`, `internal_mood?`, `submitted_at`, `updated_at` | `status`: `pending`, `in_review`, `changes_requested`, `held`, `approved`, `rejected`, `withdrawn`, `removed`. `scheduled/published/archived` are derived from `releases` |
| `releases` | `id`, `cycle_date` (unique), `release_at` (generated = cycle_date + 03:17Z), `moment_id`, `window_slot`, `withdrawn_at?`, `is_replacement`, `created_by` | One active release per cycle date (partial unique index where not withdrawn) |
| `responses` | `id`, `moment_id`, `body`, `status` (`pending`/`approved`/`rejected`/`removed`), `submitter_hash`, `submitted_at`, `approved_at?` | Pre-moderated (recommended; open question Q6) |
| `reports` | `id`, `target_type`, `target_id`, `reason`, `note?`, `status` (`open`/`actioned`/`dismissed`), `reporter_hash`, `created_at` | |
| `moderation_events` | `id`, `actor_id`, `target_type`, `target_id`, `action`, `from_status`, `to_status`, `note?`, `created_at` | Append-only audit trail |
| `rate_limits` | `key`, `window_start`, `count` | Pruned daily |
| auth tables | operators, sessions | From the auth library; plus an `operators` allow-list role |

**Privacy by construction**: `*_hash` = HMAC-SHA256(IP, secret salt that rotates monthly). Hashes are used only for rate limiting and abuse correlation, and are nulled after 30 days by the guard job. Raw IPs are never stored. The user agent is not stored.

### 5.4 Submissions and anonymity

- No account, no email required. On submission the contributor receives a **receipt code** (high-entropy and shown once; only its hash is stored). With it they can check status, see an editor's "changes requested" note and resubmit, or **withdraw before publication**. This answers `03 §9` and makes the `04 §4` "request edit" action possible without collecting contact details (open question Q8).
- The consent text is versioned. `consent_version` is stored with each submission.

### 5.5 Operator authentication

The public site has no accounts. `/editor` is protected by an auth library session (magic link or OAuth), restricted to an **allow-list of operator emails**. It is checked in middleware *and* again in every editor server action. See `TECHNICAL_DECISIONS.md` D9.

### 5.6 Abuse prevention

Layered and invisible for normal visitors:

1. Zod validation (lengths, control characters, link limits),
2. a honeypot field,
3. Cloudflare Turnstile on submit (privacy-friendly, no cookies required),
4. per-hash rate limits (for example 3 moments/day, 10 responses/day, 20 reports/day),
5. human pre-moderation.

Nothing a visitor submits is shown publicly without review.

---

## 6. Assets and storage

- **No user-uploaded media in the MVP.** All contributions are text-only, so there is no UGC storage or scanning surface.
- **3D, posters, audio**: built locally from `art/` sources, optimized by a scripted `gltf-transform` pipeline (KTX2 textures, Meshopt geometry), written with content-hashed names, and served with `Cache-Control: immutable`.
  - During the prototype they live in `public/assets/`.
  - Before launch they move to object storage behind a CDN domain. Because every URL is built from `NEXT_PUBLIC_ASSET_BASE_URL`, the move is a configuration change.
- **Blender sources** (`.blend`) are versioned with Git LFS under `art/`. They are not deployed.

---

## 7. Deployment topology (proposed)

| Concern | Choice (see `TECHNICAL_DECISIONS.md`) |
|---|---|
| App hosting | Vercel (Next.js-native, preview deployments, cron, edge caching) |
| Database | Managed Postgres (Neon recommended) with branch databases for previews and tests |
| Assets | Cloudflare R2 + custom CDN domain (no egress fees for large GLB/KTX2 files) |
| Scheduler | Vercel Cron → `/api/cron/release-guard` (release correctness does not depend on it) |
| Bot protection | Cloudflare Turnstile |
| Errors | Sentry, with story and response text scrubbed from events |
| Analytics | Cookieless (Vercel Web Analytics or Plausible), with no text in events |
| Uptime | External monitor checking `/api/health` every minute around 03:17 UTC |

Environments: `local` (Docker Postgres) → `preview` (per-branch Neon branch, seeded fixtures) → `production`. A **staging dry run across a real 03:17 UTC boundary** is a launch gate (CP35).

---

## 8. Testing strategy (summary)

| Level | Tool | Focus |
|---|---|---|
| Unit | Vitest | cycle/time math at the 03:16:59.999 / 03:17:00.000 boundary and month/year/leap edges; Zod schemas; DTO mappers; state machine |
| Integration | Vitest + real Postgres (Docker or Neon branch) | release derivation, never leaking future releases, scheduling, takedown + replacement, moderation transitions + audit |
| E2E | Playwright | flows A–G (`03`); `timezoneId` emulation (Asia/Kathmandu, Europe/Berlin, America/Los_Angeles) shows the same moment; `page.clock` across 03:17; reduced motion; WebGL disabled → fallback; mobile viewports |
| Accessibility | @axe-core/playwright + manual keyboard/screen-reader pass | |
| Visual / 3D | Manual review checklist + fixed-camera screenshots + FPS measurements on named real devices | the scene cannot be meaningfully asserted by unit tests |

Integration tests run only against disposable databases. They never touch production (`06 §5`).

---

## 9. What is deliberately not in the architecture

Microservices, a separate API server, WebSockets/realtime infrastructure (polling at a known instant is enough), Redis (until rate limiting outgrows Postgres), a CMS product, public accounts, i18n framework (until the language question is answered), payment providers, and a monorepo.

## 10. Explorable world (07, approved direction 2026-12-24)

The client gains four parts. See `07_IMMERSIVE_EXPLORATION_SPEC.md` §11 for the module map and §2 for the camera modes.
- **Camera modes:** a custom `ExploreRig` handles overview, orbit, approach, room, inspect and exit.
- **On-demand rooms:** `RoomHost` keeps one room in memory at a time.
- **World engine:** `src/world/**` is pure (no React, no three). Typed fiction content lives in `content/world/**`, and progress is stored on the device in `localStorage`.
- **DOM twins:** every interactable has one, so the experience works by keyboard and without WebGL.

Server-side nothing changes. The release DTO stays as it is, and world echoes derive only from the public cycle date.
