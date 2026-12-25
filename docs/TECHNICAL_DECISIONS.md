# Technical Decisions — The Window at 03:17

Status: every decision below is **Proposed** until the project owner approves it. When a decision is accepted or changed, update its status line and date here. Do not silently diverge.

Versions are not pinned in this document. CP01 installs the **current stable** release of each library, records the exact versions in `package.json` and `CHECKPOINT.md`, and checks the R3F ↔ React ↔ Next compatibility matrix at that time.

---

## D1. Application framework: Next.js (App Router) + React + TypeScript (strict)

**Why this product:**
- Reading URLs must be server-rendered with full story text. This serves the non-WebGL fallback, share links, link previews and fast first content.
- The 3D layer is client-only, so it needs a framework that renders HTML on the server and loads a heavy client island lazily.
- One deployable for the public site, the API, the editor and cron endpoints means no second backend.
- Route groups and nested layouts let the canvas persist across navigation.

**Alternatives:**
- *Vite + React SPA plus a separate API*: excellent for 3D, but it loses SSR text, needs a second deployable and makes share previews harder.
- *Astro with React islands*: good HTML-first story, but the persistent canvas across routes and the server actions/editor are less natural.
- *Remix/React Router v7*: viable. Next's hosting, OG image generation and cache tagging fit slightly better, and Next is the documented recommendation (`05 §1`).

**Trade-offs:** the App Router's caching semantics are complex. We will be explicit (dynamic rendering + manual `Cache-Control` for release endpoints, tags for archive pages) instead of relying on defaults (see R3).

## D2. Styling: CSS Modules + CSS custom-property design tokens

**Why:** the UI is small, bespoke and editorial: a reader, a few composers, minimal chrome and a utilitarian editor. CSS Modules keep typography-heavy styles readable and colocated, with zero runtime. Tokens in `ui/tokens.css` are also readable from JS for scene-UI color matching.

**Alternative:** *Tailwind CSS*. Faster for generic UI, but expressive editorial typography and long transition definitions become class soup. Tailwind is also no help inside the canvas. **Rule:** only one styling system. Tailwind is not added later "for the editor".

## D3. 3D rendering: Three.js + React Three Fiber + selected Drei helpers

**Why:** R3F lets the scene share React state (the experience store), Suspense loading and component structure with the rest of the app, while still giving raw Three.js access for custom shaders (interior mapping). Drei saves real work on `useGLTF` (with KTX2/Meshopt loaders), `PerformanceMonitor`, `AdaptiveDpr`, `Bvh` and `useTexture`.

**Discipline:** Drei is used **selectively**. No `OrbitControls` free-fly (`02 §3`): we write a constrained `CameraRig`. Each Drei helper is listed in `DESIGN_IMPLEMENTATION_GUIDE.md` when introduced.

**Also:** `@react-three/postprocessing` (tier-gated, minimal passes) and `detect-gpu` for initial tier choice.

**Alternatives:** *plain Three.js* (more boilerplate, a second state world to sync with React); *Babylon.js* (strong engine, weaker React integration, a larger runtime); *PlayCanvas* (editor-centric, poor fit for a Next app).

## D4. Animation: GSAP for scene and cinematic timelines; CSS transitions for DOM micro-interactions

**Why:** the camera approach, window opening, release sequence and reader hand-off are **sequenced, interruptible, reversible timelines** with precise easing. GSAP timelines (`reverse()`, labels, `timeScale`) model this directly, and GSAP is free to use, including its plugins. DOM UI motion (fades, focus, button feedback) stays in CSS with shared duration and easing tokens.

**Alternatives:** *Motion (Framer Motion)*, which is great for DOM but weaker for imperative camera paths; *react-spring / @react-spring/three*, which is physics-based and harder to choreograph to exact beats; *Theatre.js*, which is a superb keyframe editor but adds a studio dependency and runtime. Theatre.js is worth reconsidering only if hand-tuned camera choreography becomes the bottleneck.

**Rule:** do not add a second JS animation library.

## D5. Client state: Zustand store with a pure, typed transition table

**Why:** R3F components need to read state inside `useFrame` without re-rendering, and Zustand supports that (`getState`, transient subscriptions). The experience has a small, finite set of states (`PROJECT_ARCHITECTURE.md §3.3`), so a hand-written transition table in `machine.ts` is enough and easy to unit-test.

**Alternative:** *XState*, which is more formal, but it is a heavyweight dependency for about 8 states. Revisit only if the states multiply.

## D6. 3D asset workflow: Blender → glTF/GLB → gltf-transform (KTX2 + Meshopt) → CDN

**Why:** Blender is the documented tool and supports scripting (bpy), so the building kit can be **procedurally generated and regenerated** from a spec. It can bake lightmaps in Cycles and export glTF natively. `gltf-transform` makes optimization a repeatable script, not a manual export ritual.

- **Meshopt over Draco**: faster decoding, works well with instancing, and is good for architectural meshes. Draco remains an option if a mesh-heavy asset benefits.
- **KTX2 (UASTC for normal maps and hero detail, ETC1S for large color maps)**: GPU-compressed textures cut VRAM usage on phones a lot.

Details are in `DESIGN_IMPLEMENTATION_GUIDE.md §3`.

**Constraint:** Blender is **not installed** on the development machine (checked 2026-12-23). See R1 and Q12.

## D7. Database: PostgreSQL + Drizzle ORM + Zod

**Why:** the data is small, relational and correctness-critical. It has unique constraints (one active release per cycle), partial indexes, transactions (takedown + replacement + audit) and generated columns (`release_at`). Postgres's `now()` is the single authoritative clock. Drizzle stays close to SQL, gives typed queries and plain committed migrations, and has no heavy runtime. Zod schemas in `shared/schemas` validate input on server actions and API routes, and drive client-side form hints.

**Alternatives:** *Prisma* (heavier client and generated engine, less SQL-transparent); *Supabase as a full platform* (see D8); *SQLite/Turso* (fine for reads, but a weaker fit for concurrent writes and managed backups at launch).

## D8. Managed Postgres provider: Neon (recommended), Supabase (acceptable alternative)

**Why Neon:** serverless driver for Vercel functions, **database branching** (a disposable DB per preview deployment and for integration tests), point-in-time restore, and plain Postgres with no extra platform surface.

**Supabase** would bundle storage and auth. But we would use only Postgres (auth comes from D9, storage from D11), and its row-level-security, client-side-query model is a different architecture we do not need. Choose Supabase only if the owner already operates on it.

**Decision needed:** provider and region (Q19).

## D9. Authentication: operators only, via Better Auth (Drizzle adapter), email allow-list

**Why:** the public needs no accounts (`05 §1`). Operators need secure sessions, a sign-in method that does not involve passwords we must manage (magic link or GitHub OAuth), and an allow-list. Better Auth integrates with Drizzle and Next. (The Auth.js project is now maintained under the Better Auth umbrella. Verify at CP26.)

**Alternatives:** *Clerk* (third-party hosted identity and cost, overkill for 1–3 operators); *HTTP Basic Auth on `/editor`* (no per-operator audit identity, so rejected because the audit trail needs actors).

**MFA** for operators: magic link + GitHub 2FA is acceptable for the MVP. Revisit before scaling the moderation team.

## D10. Release scheduling: derive at read time + hourly guard cron

**Why:** the release must be exact and must not depend on a job running at 03:17:00. Computing "current" from `release_at <= now()` makes the release instant correct by construction. The cron only *guards* (fills from the reserve, alerts, self-checks, prunes), and it is idempotent. Full design is in `PROJECT_ARCHITECTURE.md §4`.

**Alternatives:**
- *A cron that flips statuses at 03:17*: fragile, because of minute-level scheduling jitter, missed runs and double runs.
- *A queue/workflow engine*: unnecessary infrastructure for one event per day.
- *Client-side switching by local clock*: forbidden (`01 §3`).

**Live updates:** polling at a known instant (with jitter) instead of WebSockets. There is one predictable event per day, so a persistent connection per visitor would be waste.

## D11. Asset storage and CDN: `public/` during prototype → Cloudflare R2 + CDN domain before launch

**Why:** GLB, KTX2 and audio are large, immutable and bandwidth-heavy. R2 has no egress fees and serves from Cloudflare's CDN. Content-hashed filenames + `immutable` caching make updates safe. `NEXT_PUBLIC_ASSET_BASE_URL` makes the move a configuration change.

**Alternative:** *Vercel Blob or Vercel static hosting*, which is simplest but has bandwidth costs that scale with 3D asset size × visitors. It is acceptable for the prototype and previews.

No user-uploaded media exists in the MVP.

## D12. Hosting: Vercel

**Why:** first-class Next.js support (App Router caching, OG images, server actions), preview deployments per branch, built-in cron, global edge cache, and simple env management.

**Alternatives:** *Netlify* (comparable, slightly less Next-native); *self-hosted Node on Fly.io/Render + Cloudflare* (cheaper at scale, more ops); *Cloudflare Workers via OpenNext* (attractive cost profile, more adapter friction).

The architecture has no Vercel-only logic beyond cron configuration, so moving later is feasible.

**Note:** cron frequency and precision depend on the Vercel plan. Our design needs only hourly runs, which keeps us plan-agnostic. Confirm the plan and budget (Q19).

## D13. Abuse prevention: Zod + honeypot + Cloudflare Turnstile + Postgres rate limits + pre-moderation

**Why:** anonymous text input invites spam. Turnstile is privacy-friendly and usually invisible. Rate limits keyed by a rotating-salt HMAC of the IP avoid storing raw IPs. Postgres-backed limits avoid adding Redis at MVP volume. Move to Upstash Redis only if limit checks show up in latency or write volume.

## D14. Testing: Vitest + Testing Library + Playwright (+ axe)

**Why:** Vitest is fast, ESM-native and handles TypeScript. Playwright can emulate **timezones** (`timezoneId`), **control time** (`page.clock`) to cross 03:17, emulate **reduced motion**, run with **WebGL disabled**, and emulate mobile viewports. Those are exactly the product's riskiest behaviors (`06 §8`). DB integration tests run against Docker Postgres locally and Neon branches in CI.

## D15. Observability: Sentry (errors + performance) + cookieless analytics + external uptime check

**Why:** release failures and scene crashes must be visible immediately. Sentry captures server and client errors and WebGL context-loss events, with a `beforeSend` scrubber that drops story and response text (`05 §4`). Cookieless analytics (Vercel Web Analytics or Plausible: Q11) record aggregate events (`window_opened`, `reader_completed`, `submission_sent`, `quality_tier`) with no free text. An external monitor hits `/api/health` around 03:17 UTC.

## D16. Package manager and runtime

npm (installed: npm 12, Node 26 on the dev machine). Pin the Node version in `.nvmrc` and `engines` to the **active LTS supported by the hosting platform**, decided at CP01. Node 26 locally may be newer than Vercel supports. pnpm is not installed, and npm is sufficient for a single app.

## D17. Typography

The direction asks for an "expressive display face for short titles" and a "highly readable sans-serif for body" (`02 §5`). Proposal (to be confirmed visually in CP13; Q13): a literary serif display face (candidates: *Cormorant Garamond*, *Newsreader Display*, *Fraunces* at low softness), with body text in a humanist sans (candidates: *Inter*, *Source Sans 3*, *IBM Plex Sans*). All are open-license and self-hosted via `next/font`, with no third-party font requests. Note: long-form *story* text might read better in a text serif. Evaluate in CP15 and flag it if we deviate from "sans-serif body".

## D18. Explicitly rejected for MVP

Microservices, Kubernetes, separate API server, GraphQL, WebSockets/realtime, Redis (until needed), headless CMS, i18n framework (until Q9 is answered), public accounts, payment providers (no provider assumed; Nepal merchant eligibility must be verified first, `05 §6`), AI moderation or generation services (possible later as moderator assists only; never presented as human submissions).

---

## Decisions recorded during CP01 (2026-12-23)

### D19. Pinned versions
Exact versions are pinned (`--save-exact`):

| Package | Version | Why this version |
|---|---|---|
| next, eslint-config-next | 16.5.3 | current stable |
| react, react-dom | 19.3.1 | current stable; within R3F 9.8's peer range (`>=19 <19.4`) |
| typescript | **6.0.3** | `eslint-config-next@16.5.3` requires `typescript <6.1.0`, so TypeScript 7.x is **not** used yet. Revisit when the Next lint config supports it |
| zod | 4.6.7 | current stable |
| eslint | 10.17.0 | current stable (config requires ≥9) |
| vitest | 5.1.2 | current stable |
| @playwright/test | 1.66.1 | current stable |

Node: `.nvmrc` = 24 and `engines.node >=24`. The dev machine runs Node 26 (current LTS), which works. Confirm the hosting runtime version in CP35 (R15).

### D20. Next.js Cache Components on
The Next 16.5 scaffold enables `cacheComponents` and `partialPrefetching`. They are kept because they make rendering **dynamic unless explicitly cached**, which matches D1/D10: caching around the 03:17 boundary must always be a deliberate choice.

Partial prefetching only prefetches routes the server would render anyway, and those routes never contain unreleased content (R4). Re-evaluate both in CP18.

### D21. Environment handling
Public variables are validated in `src/shared/env.ts` (Zod, fail-fast, empty string = unset). `src/server/env.ts` (server-only secrets) and the `server-only` and `client-only` packages are **deferred** to CP16, when the first secret and the first server-only module arrive. Creating them now would be an empty placeholder.

### D22. Typefaces (provisional)
Cormorant Garamond (display, 400/500, normal and italic) + Inter (body). Both are OFL, self-hosted by `next/font` at build time. Final choice is in CP13/CP15 (Q13). Note: `next build` needs network access to fetch them the first time.

### D23. Playwright projects
`desktop-chromium`, `mobile-chromium` (Pixel 7), `mobile-webkit` (iPhone 15). E2E runs against a production build (`next build && next start` on port 3100).

### D24. Framework-generated AGENTS.md
`next dev` writes and maintains `AGENTS.md` (managed blocks pointing to the version-matched docs in `node_modules/next/dist/docs/`). It is kept and committed as generated. Project rules stay in `CLAUDE.md`.

## Decisions recorded during CP13 (2026-12-23)

### D25. Dialog on the native `<dialog>` element
`showModal()` gives the top layer, inert background, focus containment and Escape-to-close natively, so no focus-trap library is needed. We add focus return to the trigger and close on backdrop click. **Gotcha:** the global `* { margin: 0 }` reset removes the browser's `margin: auto` centering, so `Dialog.module.css` restores it; an e2e test asserts the centering.

### D26. IconButton folded into Button
The plan listed `IconButton` separately. Instead, `Button` takes `icon` + `label` and throws in development if an icon-only button has no accessible label. That is one component and one style source.

### D27. `@axe-core/playwright` (dev dependency, 4.14.1)
Automated WCAG checks in e2e (CLAUDE.md must-test list, CP31). It is dev-only, with no runtime cost.

### D28. `/lab` gating
`src/app/lab/layout.tsx` returns 404 in production unless `ENABLE_LAB=1` is set at build and run time. Only the Playwright build sets it, so accessibility tests can reach `/lab/ui`. Never set it in deployed environments. Verified: a normal production build returns 404 for `/lab/ui`.

### D29. Token contrast enforced by test
`src/ui/tokens.test.ts` parses `tokens.css` and asserts WCAG ratios: story and reading text AAA (≥ 7:1), muted, accent and danger text AA (≥ 4.5:1), on all three night surfaces. Changing a color that breaks contrast fails `npm test`.

## Decisions recorded during CP16 (2026-12-23)

### D30. Database packages
`drizzle-orm` 0.45.4 + `pg` 8.23.1 (node-postgres: standard TCP driver; works locally and with Neon's pooled endpoint), `drizzle-kit` 0.31.11 (migrations, dev), and `server-only` 0.0.1.

**Neon's serverless driver is deferred to CP35** and adopted only if serverless cold-start latency shows it is needed. The driver choice is isolated in `src/server/db/client.ts`.

### D31. `tsx` for TypeScript scripts (dev, 4.23.16)
It runs `scripts/db.ts` with the `@/` path alias and `--conditions=react-server`, which makes `server-only` a no-op outside Next. Node's native type stripping cannot resolve tsconfig path aliases.

### D32. Release time in the database
`releases.release_at` is a **stored generated column**: `(cycle_date + time '03:17') at time zone 'UTC'`. The database therefore cannot hold a release time that disagrees with its cycle date. This is the only 03:17 knowledge outside `src/shared/time/cycle.ts`. CP17 adds a test cross-checking the two.

### D33. Constraints live in Postgres, not only in the app
- Partial unique indexes (where `withdrawn_at is null`): one active release per cycle, per moment, and per window slot.
- Slot id format check.
- Consent is required for `submission` moments.
- Only approved moments can be in the reserve.
- `approved_at` is consistent with response status.
- A moment with a release cannot be deleted (`restrict`).
- The **audit trail is append-only**, enforced by triggers that block UPDATE, DELETE and TRUNCATE (migration 0001).

Application-level length limits (Q7) are stricter and come in CP22. The database limits are generous backstops.

### D34. Local database and test isolation
Docker `postgres:17-alpine` runs on host port **54317**. User and databases are named `w0317` (`window` is a reserved word in Postgres). Integration tests use `w0317_test` only: the helper refuses any database whose name does not end in `_test`. `db:reset` and `db:seed` refuse non-localhost hosts.

### D35. Slot reuse
The partial unique index frees a slot when its release is **withdrawn**. "Never reused" (BUILDING_SPEC §5.3) applies to *released* cycles and is enforced by the assignment logic in CP28, not by this index. A takedown after release keeps the slot dark through that logic.

## Decisions recorded during CP14–CP23 (2026-12-23)

### D36. Order adapted while the 3D track is blocked
The scene (CP03–CP12) is blocked on spec approval and Blender, so the DOM halves of CP14, CP15, CP19 and CP20 were built now and their scene halves deferred until after G1:
- the experience state machine and route→camera sync,
- the release lighting sequence,
- archive windows in 3D.

CP15's mock data was skipped because CP17's real service already existed. No scene-coordination modules were created without a consumer.

### D37. Request-time reads under Cache Components
Every release-dependent read goes through `src/server/queries.ts`, which calls `connection()` and uses React `cache()`, inside `<Suspense>`. Pages keep static shells (partial prerendering). Release data is never prerendered or cached across requests. Cross-request caching of public data stays limited to the clamped `s-maxage` on `/api/release/current`.

### D38. Not-found for streamed routes
`/m/[cycleDate]` streams its reader. `notFound()` therefore renders the not-found UI with `noindex`, but the HTTP status may be 200. Unknown and future dates are identical in output, metadata and share image, so nothing leaks. A hard 404 status, if wanted for SEO, is reconsidered in CP32.

### D39. Contributor actions in the audit trail
Withdrawals and resubmissions write `moderation_events` with `actor_id = 'contributor'`. The receipt code is the only credential, stored as a SHA-256 hash, and lookups are rate limited (30/hour per hashed requester).

### D40. E2E database
Playwright resets, migrates and seeds a dedicated `w0317_e2e` database in global setup. The e2e `expect` timeout is 10 s, because WebKit with server actions under parallel load exceeded the 5 s default once.

## Decisions recorded during CP24–CP25 (2026-12-23)

### D41. Responses: order, paging and caching
- Approved responses are listed oldest approval first: a fixed order with no popularity signal. 3 are shown first, then "Reveal another response" fetches one at a time from `GET /api/moments/[cycleDate]/responses?offset&limit` (limit capped at 5). The API returns `hasMore`, never a count.
- That API is the second cross-request cache (extends D37): `public, s-maxage=60` on success. Approved responses do not depend on the release boundary. A not-found (unknown or unreleased date) is `no-store`, so it cannot outlive a release.
- Q5 default applied: submission only during the moment's own cycle (server checks the DB clock); approved responses stay visible on archived moments. Q6 default applied: all responses are pre-moderated (`pending`).

### D42. Public handle for responses
`PublicResponse` is `{ id, body }`. The id is the row's random UUID. It carries no information and is needed so a visitor can report a response (CP25). Moments are reported by cycle date, so moment ids stay private.

### D43. Reports: no Turnstile, uniform result
CP25 requires a report in ≤ 3 interactions, so the report form has no Turnstile challenge. Abuse is bounded by the per-hashed-requester rate limit (20/day), the honeypot, and the fact that reports are private and only enter an operator queue. Only public targets (a published moment by cycle date, an approved response on a published moment) are stored. Any other target is silently ignored and the visitor sees the same confirmation, so reporting reveals nothing about what exists. Release lookups shared by responses and reports go through `getPublishedMomentRef` in the release service, so the "published" rule exists once.

### D44. Policy pages live in the experience route group
CP34 named `src/app/(pages)/…`. `/privacy` and `/guidelines` were placed in `src/app/(experience)/` next to `/about` instead, so they share the chrome, skip link and quiet layout. No second layout was created. Until the owner approves them, a `DraftNotice` marks them (`POLICY_TEXTS_APPROVED` in `src/features/editorial/DraftNotice.tsx`). The consent text changed (age 16, English only, policy links), so `CONSENT_VERSION` is now `2026-12-v2`.

### D45. No-JavaScript behaviour of streamed pages
Under Cache Components, request-time content streams after the static shell and needs JavaScript to be swapped in. Reading without JavaScript is not a product requirement (the mandatory fallback is non-WebGL), but a page must never wait forever. Every streaming fallback now contains a `<noscript>` notice (`src/ui/NoScript`). Static pages (about, guidelines, privacy) read fully without JavaScript.

### D46. E2E requesters and timeouts
All e2e browsers share 127.0.0.1, so submitting tests shared one rate-limit bucket (3 moments/day) and failed by order. This was the real cause of the "WebKit flake" first seen in CP20. Each submitting test now sends its own `x-forwarded-for` (`tests/e2e/requester.ts`). The per-test timeout is 60 s, because the suite grew to about 200 tests.

## Decisions recorded during CP26 onward (2026-12-23, owner asleep; review requested)

### D47. Operator sign-in built so that Q16 stays open
The owner asked for progress overnight while Q16 was still unanswered. CP26 therefore supports **both** Q16 options and leaves the choice to configuration:
- **GitHub OAuth** turns on when `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are set.
- **Magic link** works in development and in the e2e build through an in-memory outbox (`src/server/auth/outbox.ts`, read via the dev-only `GET /api/dev/outbox`, which is 404 in production). **No production email provider is wired**: in a production deployment magic links are disabled until the owner picks a provider (Q16). Without GitHub credentials, sign-in fails closed with "Sign-in is not configured".
- Allow-list: an `operators` table (emails lower-cased, revocable), managed with `npm run operator:add|revoke`. It is enforced when a link is sent (non-operators are dropped silently, and the visible answer is identical), at user creation and at session creation (Better Auth database hooks), and again on every request by `requireOperator()`, so revocation is immediate.
- `src/proxy.ts` (Next 16's renamed middleware) only checks that a session cookie exists. The gated layout (inside Suspense, as Cache Components requires) and every editor action call `requireOperator()`.
- Sessions last 12 h. Better Auth telemetry is disabled. Its tables (`user`, `session`, `account`, `verification`) hold operators only. The session table stores the operator's IP and user agent, which Better Auth needs; visitors never appear there.
- Dependency: `better-auth` 1.7.31 (exact), already chosen in D9.

### D48. Moderation rules
- Status changes are tables in `src/server/moderation/transitions.ts` (pure, unit-tested). `withdrawn` and `removed` are terminal. Removal applies only to approved moments (before or after release).
- Taking an approved moment out of the pool (hold, reject…) withdraws its **unreleased** schedule in the same transaction, because public queries trust an active release. A **released** moment can only be removed (CP28 adds takedown with replacement).
- Light edits change `body` and `title`; `original_body` never changes. Source relabeling allows only `editorial` ↔ `fiction` and submission → either; nothing can be relabeled **as** a visitor submission (04 §9).
- Acting on a report removes its target in the same transaction; dismissing changes only the report.
- Audit `actor_id` = the Better Auth user id; the audit view shows the operator email via a join. Contributor actions stay `contributor` (D39).
- Editor UI = plain server-rendered forms, one per decision (works without client JS). Each server action calls `requireOperator()` before parsing input.

### D49. Scheduling, slots and takedown
- **Slots (Q4, BUILDING_SPEC §5.3 proposal, which the owner has not approved yet):** `src/shared/slots/catalog.ts` is a **provisional** name-only catalog of the spec's 143 slots, with 128 story-eligible and the other 15 held back by seed (one per floor at least). `assign.ts` is the seeded scatter: not near the last 3 cycles, at most 14 per floor in 30 cycles, launch band A/F03–F09 for the first 30 cycles, relaxing preferences in reverse when nothing fits. CP06 replaces the catalog with one generated from the GLB; the rules stay.
- **Never reused:** a slot is taken if its release is active or was ever released. A slot frees only when a release is withdrawn **before** it opened (D35). A replacement before release keeps the slot; a takedown replacement gets a new slot.
- **Reserve queue:** `moments.reserve_position` (migration 0003), lowest first, nulls last, then oldest. Editors can move a moment to the top. Scheduling a reserve moment takes it out of the reserve.
- **Takedown** (architecture §4.6), one transaction: remove the moment, withdraw its release, and, for the current cycle only, open a replacement (the top reserve, or none → holding state) with `is_replacement`. The editor form requires typing "TAKE DOWN".
- **Cache purge:** none is needed. Pages read at request time (D37), and the only shared caches are the ≤ 60 s `s-maxage` on the two public APIs, which meets "updates within ≤ 60 s". A taken-down moment's page becomes the same not-found as any unknown date (no special "no longer available" message, so a takedown reveals nothing).

### D50. Release guard, retention and alerts
- `runGuard` (`src/server/release/guard.ts`): it checks the next 7 cycles; fills the **next** cycle from the top reserve only when that cycle is empty and opens within 6 h; self-checks today's window through the public read path (it alerts when the window is in the holding state within 2 h of the release); then prunes. It only ever inserts into an empty future cycle, and the unique active-cycle index backs that up, so repeated or missed runs are safe. It never fills a cycle that has already opened.
- Automatic fills are audited with actor `system:release-guard`.
- `prune` implements the Q18 retention defaults stated in the privacy draft: requester hashes on moments, responses and reports cleared after 30 days; rate-limit rows deleted after 2 days; withdrawn submissions deleted at the next run; rejected submissions 90 days after the decision. A moment whose window ever opened is never deleted. **This resolves the CP34 caveat** for hashes and withdrawn or rejected moments.
- Route: `GET|POST /api/cron/release-guard` with `Authorization: Bearer CRON_SECRET` (constant-time compare; closed if unset). `GET /api/health` returns `{ ok }` only.
- Alerts (Q17): `ALERT_WEBHOOK_URL` (Slack/Discord-compatible JSON), always also logged. Alerts carry cycle dates and states only, never text. Email alerts wait for an email provider (Q16).
- Cron: `vercel.json` (hourly + 02:30 + 03:20 UTC) on the Q19 default host. **Vercel Hobby allows only daily crons**, so hourly runs need Pro or an external scheduler calling the route (CP35).

### D51. Observability without a vendor until accounts exist
- No Sentry DSN exists yet, and `@sentry/nextjs` 11.x also pulls Bun and Deno SDK peers. The SDK is **not installed** until a DSN exists, so it can be verified against a real project (CP33 acceptance).
- For now, `src/instrumentation.ts` uses Next's `onRequestError` to log every server error as one scrubbed JSON line (`src/shared/observability/scrub.ts`): error name, a message with quoted strings and sentence-like text replaced by `[text]`, the digest, the route path without its query, and stack locations. Sentry's `beforeSend` will reuse the same scrubber.
- Analytics: `src/shared/analytics/events.ts` is a closed vocabulary of strict schemas (enums, buckets, cycle dates only; any extra key is rejected). `track()` validates and drops anything else. The transport is a no-op until Q11 (Vercel Web Analytics or Plausible) is decided. Events are wired into components since D78 (2026-12-24) and still go nowhere.

## Decisions recorded during the 3D track (CP03 onward)

### D52. Building generation and node names
- The building is generated by `art/scripts/build_building.py` (bpy, Blender 5.3.1) from the dimensions in `art/scripts/kit/spec.py`, which transcribe BUILDING_SPEC §2–§4. Regeneration: `npm run art:build` (build → export → node check). The output is deterministic: a rebuild produces a byte-identical GLB.
- Boxes are merged **per material** into one mesh each, to keep draw calls low (12 in CP03).
- Node names beyond the spec's slot names:
  - `BUILDING` (root) > `BLD_Frame`, `BLD_Infill`, `BLD_Trim`, `BLD_Rails`, `BLD_GlassPlaceholder`, `BLD_Ground`, `BLD_Voids`, `BLD_StairTower`, `BLD_Sides`, `BLD_Roof`, `BLD_RoofProps`.
  - `SLOTS` > `WIN_F##_B##_{A|B}` locators with the spec's extras.
  - `BLD_GlassPlaceholder` is replaced by real glass and interiors in CP06.
- Story eligibility and frame variants are computed in Python with the same FNV-1a rules as `src/shared/slots/catalog.ts`. `art/scripts/check_nodes.ts` fails the build if the two ever disagree. From CP06 the TS catalog is generated from the GLB.
- Facades C and D are plain closing walls (`BLD_Sides`) until the archive extension (Q4).
- Dependencies (approved in D3): `three` 0.188.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9, `@types/three`. `.blend` files are stored in Git LFS (`.gitattributes`).

### D53. Mobile establishing shift tuned
BUILDING_SPEC §10 lists mobile shift 0.10, but at that value the roof sits about 10% from the top of the frame. That contradicts the spec's own framing check ("the building takes the middle about 52% of the height"). Solving for that intent gives **0.24**, now used in `src/scene/camera/shots.ts`. The spec calls these "starting values, tuned in /lab". Desktop values are unchanged.

### D54. Texture compression and the optimize step
- KTX2 encoding calls KTX-Software's `ktx create` directly from `art/scripts/optimize.mjs` (ETC1S for colour and roughness; UASTC + Zstd for normals; mipmaps). `@gltf-transform/cli` was not used: its library entry point crashes on import under Node 26, and its `toktx` wrapper only shells out to the same tool.
- New dev dependencies: `@gltf-transform/core`, `extensions`, `functions` 4.5.1 and `meshoptimizer` 1.3.0.
- New runtime dependency: `three-stdlib` 2.36.1, already installed by Drei. Declaring it directly lets the KTX2 loader and Meshopt decoder match the `GLTFLoader` that `useGLTF` uses.
- The vendored Basis transcoder lives in `public/assets/basis/`, copied from `three/examples`; it is ignored by lint and Prettier.
- Runtime files get content-hashed names through `src/scene/assets.manifest.json`, so a CDN can cache them immutably (D11). The raw export stays out of git.
- Low-tier assets (1K → 512 textures, lighter normals) are generated in CP10, when tiers exist. CP04 produces the high-tier file only.

### D55. Night lighting: baked lightmaps, no runtime lights
- `art/scripts/bake_lightmaps.py` bakes Cycles DIFFUSE (direct + indirect, without albedo) on a Metal GPU. Measured: CPU and GPU together were 4× slower than GPU alone.
- Three atlases, defined in `art/scripts/kit/lightmap.py`:
  - **facade** 2048² (4K would exceed the 2.0 MB lightmap budget at ETC1S);
  - **street** 1024²;
  - **context** 512².
- UV2 is packed by Smart UV Project plus pack islands across every object in a group. Ground is tiled into 12 m pieces so it packs densely.
- Normal maps are flattened during the bake, because three.js does not apply them to lightmap irradiance.
- The lightmaps are normalised by their 99.7th-percentile luminance, sRGB-encoded as 8-bit, and stored as ETC1S KTX2. The scale is recorded in `assets.manifest.json` and restored at runtime: `lightMapIntensity = scale × π × look.lightmap`.
- **The static lived-in pattern** (about 25% of slots, 3 temperature buckets 2500, 2900 and 3300 K) is chosen by FNV-1a hash. It is exported in the slot extras (`lit`, `kelvin`), so CP06's interior mapping lights exactly the windows whose spill is baked.
  - Until CP06, lit windows are emissive stand-in panes (3 draw calls), and unlit windows keep the dark glass placeholder.
  - The bake uses full pane emission (strength 6) for the spill. At runtime the panes show at `look.emissive` = 0.45 of that, because AgX clips them to white otherwise.
- Other light sources:
  - 3 stair landings (4000 K timer light);
  - 2 street lamps (3000 K spots, 2500 W in Cycles units);
  - sky fill (world colour (0.010, 0.016, 0.034) × 3).
- Runtime:
  - **no light objects at all**: the facade is lightmap-only;
  - AgX tone mapping, exposure 1.2 (`src/scene/look.ts`, tuned in `/lab/scene?panel=1` with the luminance histogram);
  - a gradient sky sphere (`src/scene/environment/Sky.tsx`, spec §7 colours).
- Dynamic light only arrives with the current window (CP08), as the guide requires.

### D56. Windows: single-image interior mapping, generated slot catalog
- **Interiors.** `art/scripts/render_interiors.py` renders 8 rooms (4 × 2 cells of 512 px) under neutral light, from a pinhole camera 1.2 m outside the window covering ±1.3 m.
  - `interiorMapping.ts` intersects the true view ray with the room box (window space) and re-projects the hit point through that camera. This gives correct parallax from one 2D image per room, which is cheaper than six-face cubemaps.
  - The projection constants travel through the manifest, so they cannot drift from the render.
  - Per slot: room, mirror, curtain and seed come from FNV-1a.
  - The colour temperature comes from the slot (2500/2900/3300 K) or the state (current 2700 K, archived 3000 K, dimmer, curtain drawn).
- **Glass** is in the same pass (`glass.ts`): Schlick Fresnel over the spec §7 sky gradient, a green edge tint, per-pane wobble. One draw for all 143 windows, one for the 33 loggia balcony doors.
  - Doors sample the same room through a per-instance offset, computed at runtime from the `DOOR_<slot>` locators.
- **Frames** are Blender meshes (`KIT > FRAME_steel|upvc|wood`, `art/scripts/kit/frames.py`), instanced at the locators: 3 draws.
  - They have no lightmap. Their `MeshBasicMaterial` night fill is warmed per slot state through instance colour.
- **Bake-only stand-ins** (glass placeholder, lit panes) carry `bake_only`. `export_glb.py` removes them, and `check_nodes.ts` fails if they reach the export.
- **Catalog.**
  - `src/shared/slots/building.generated.ts` is generated from the GLB (`art/scripts/gen_slots.ts`, pure parser `fromGltf.ts` with tests). It holds metadata only, no positions.
  - `catalog.ts` derives `STORY_SLOTS` from it, in the original facade → floor → bay order that `assign.ts` relies on.
  - A unit test re-derives the never-story rule in TypeScript, to catch drift from the Python implementation.
  - Positions are read from the loaded GLB's locators (`windowSlots.ts`).
- **gltf-transform `prune()`** deletes empty leaf nodes by default, so it runs with `keepLeaves: true`. This was found because the CP04/CP05 runtime GLBs had silently lost every locator. `npm run art:check:runtime` now checks the optimized file too.
- **Visual states** (`slotStates.ts`): dark, inhabited, archived, current, expectant, removed (renders as dark). The scene only ever receives public states (current and archived); never a future slot.

### D57. Environment, atmosphere and post (CP07)
- **Dependencies:**
  - `@react-three/postprocessing` 3.2.2 + `postprocessing` 6.39.6, both approved in D3.
  - `postprocessing` 6.39.6 requires three < 0.188, so **three is pinned to 0.187.0** (`@types/three` 0.187.0), one minor version back. The Basis transcoder is byte-identical between the two.
- **City** (`art/scripts/build_city.py` → `city.<hash>.glb`, 61 KB):
  - three layers of blocks at about 300, 600 and 1,200 m from the establishing camera, plus the low neighbour on facade B's far end;
  - black bodies with a faint night fill, and a procedural sparse-window emissive texture (8% lit, 1.5 m windows in 3 m cells);
  - 4 draw calls.
- **Fog:** linear, 60 → 2,100 m (`#0d1422`), not exponential: FogExp2 either barely separated the layers or erased the farthest one.
- **Clouds** are in the sky shader: 4-octave fbm on a cloud deck, drifting at about 1 m/s at 1 km, underlit by the city glow. They are frozen by `still`.
- **Wet ground:** a noise mask lowers the roughness of road and pavement, and a PMREM of the night sky serves as their environment map (only theirs).
  - A planar reflection of the lit windows (spec: high tier) was **tried and dropped**. drei's `MeshReflectorMaterial` mixes the reflection into the diffuse colour, which stays black in this light-free, lightmap-only scene, and it doubled the draw calls. It is an open item (R-list) for a custom reflection pass later.
- **Post:**
  - high tier: bloom (threshold 1.0 HDR, intensity 0.35, half resolution, 4 mip levels) → exposure → AgX → vignette → grain;
  - medium tier: exposure → AgX → vignette;
  - low tier: renderer AgX only.
  - `ExposureEffect` exists because postprocessing's tone mapping ignores `renderer.toneMappingExposure`.
- **DPR cap per tier: high 1.5, medium 1.5, low 1.25.** The guide (§6) says 2 for high. Measured uncapped on an M1 at 1600×900: high tier 22.3 ms at 2× (≈45 FPS) versus 12.1 ms at 1.5× (≈82 FPS). The guide calls these initial budgets to validate in CP10.
- **Camera far plane is 3,000 m.** At 600 m it had been silently clipping the sky dome and the far city layer.
- **The lab probe counts every pass of a frame** (`renderer.info.autoReset = false`). Previously only the last composer pass was counted.

### D58. Hero window and hero room (CP08)
- **One generic room** (owner's choice: "one room for MVP"), sized to fit any bay. It is built in `art/scripts/hero_room.py` + `kit/hero.py`, with its own 1024² Cycles lightmap (512 spp, Metal) baked from a 2700 K table lamp plus a faint cool sky fill. Outputs: `hero.<hash>.glb` 75 KB and `lightmap-hero.<hash>.ktx2` 163 KB.
- The `HeroRoom` component loads them on its own Suspense boundary after the building is visible.
- **Window rig:**
  - glTF empties `HERO_PivotL` / `HERO_PivotR` at the hinges are the pivots, because Meshopt quantization re-centres mesh nodes and an empty keeps the hinge exact;
  - curtains carry an `Open` morph target (shape key);
  - the rig is placed only from the current slot's `WIN_*` locator matrix, never a hard-coded position;
  - the instanced pane and frame of that slot are hidden only once the rig has loaded, so there is never a hole.
- **Light states** are in `src/scene/materials/windowLight.ts` and are pure and tested: dormant → expectant (an 18 s breath) → current → open (+20% light, the casement at 32°, inside the guide's 25–40°). Easing is exponential, so it doesn't depend on frame rate. With `still` (reduced motion) the state jumps straight to its target. CP09's GSAP timeline will drive the same channels.
- **The only dynamic light:** one shadowless point light inside the room, 0.35 cd and 3.2 m range, tuned so the outer wall is not floodlit. Together with an additive **facade spill card** at the sill, it makes the current window findable from the establishing shot without a beacon.
- **Hero glass** is genuinely transparent, with the same Fresnel night-sky reflection as the instanced panes.
- **Cost:** about 26 extra draw calls, from many small room meshes; 60 per frame in total, within the guide's high-tier budget of fewer than 150. Merging them by material is a possible CP10 optimisation.
- `bake_lightmaps.py` was refactored: the Cycles setup, bake and encode helpers are now in `kit/bake.py`, shared with the hero bake. It was re-run at a tiny scale to verify, then the committed full-quality lightmaps were restored.

### D59. Camera rig and the opening timeline (CP09)
- **`gsap` 3.15.1 is installed** (approved in D4). It drives the opening: approach, open, hand-off and return are **one timeline**. `back()` reverses it from wherever the playhead is, at 4 / 2.5 × speed, so a fast "back" mid-approach retraces the path exactly. The beats are in `src/scene/timelines/beats.ts`, and the **phase is a pure function of time and direction**: idle | approaching | reading | returning.
- **A shared sequence store** (`src/scene/interaction/sequence.ts`) is a tiny external store (`useSyncExternalStore`) read by the scene and the DOM, so nothing has to cross the R3F reconciler through context. The per-frame `path` value is a plain field and never re-renders React.
- **`CameraRig` replaces `ShotCamera`.**
  - The home pose is `current` (spec §10: 30% of the way toward the slot, so about 70% of the distance; lens-shifted) when a current slot exists, and `establishing` otherwise.
  - The approach is a centripetal Catmull-Rom path to `window:<slot>`. It is tested to have no overshoot and never to climb above sill height.
  - Idle drift is ±5 cm and ±0.3° over 20 s. Pointer parallax is clamped to ±0.6° and applies to fine pointers only. Both fade to zero at the window.
  - There is no free-fly or orbit input.
- **Slot placement:** the building publishes the current slot's centre and normal from its locator (`slotFrame`).
- **Hit proxy:** `WindowPicking`, an invisible plane over the opening, 0.4 m larger. Hover warms the window by 10% (beat 1). The canvas stays aria-hidden: the DOM control is the keyboard and screen-reader route.
- **Reduced motion:** `prefers-reduced-motion` gives a 250 ms timeline with no flight and no drift or parallax, and the window shows as open (`src/ui/useReducedMotion.ts`).
- **Hand-off:** the timeline sets the phase, and the DOM scrim (to 25%) and the reader fade are CSS transitions (D4: DOM micro-interactions). This is a lab stub only; the real reader is CP15, and URL/back-button wiring is CP15/CP17.

### D60. Quality tiers, the low variant and the runtime guard (CP10)
- **Detection** (`src/scene/quality/`):
  - `chooseTier.ts` is pure and tested. It implements guide §6's table with signals for WebGL2, detect-gpu tier, coarse pointer or mobile, `deviceMemory` and simple mode / Save-Data.
  - **Unknown GPUs start at medium on desktop and low on mobile, never high.** The guard can only step down, so starting too high costs a visible stutter.
  - Desktop with ≤ 4 GB memory is capped at medium.
  - `detectTier.ts` reads the signals. The **detect-gpu benchmark JSON (712 KB, MIT) is self-hosted** under `NEXT_PUBLIC_ASSET_BASE_URL/gpu-benchmarks`, so there is no request to unpkg. Only the one file for the visitor's GPU vendor is fetched.
- **Runtime guard:** `FrameGuard` is pure and tested, and `PerformanceGuard` runs it.
  - It steps down one tier after about 3 s under the tier's floor of 50 / 40 / 26 FPS, after a 1 s warm-up.
  - Frames longer than 1 s are ignored (tab switches).
  - It never steps up, and low is the floor; the static fallback is CP11.
  - The lab's `?tier=` pins a tier and disables the guard.
- **Low GLB variant** (`npm run art:low`, part of `art:build`): the same raw export without normal maps, and colour/roughness at 512 px, giving **708 KB** against a ≤ 1.2 MB budget. Lightmaps are resampled to half: facade 1K (224 KB), street 512, context 256.
  - **Meshes are not merged** (the plan said "merged"). The building already uses about 20 draw calls, the low tier measures 49 in total against < 60, and merging would break the named nodes the runtime relies on (`BLD_Road`, locators, `KIT`).
- **`frameloop="demand"` while reading:** the scene behind the scrim is static.
- **GSAP lag smoothing is off** (`lagSmoothing(0)`). The opening beats keep wall-clock timing on a slow device (frames are skipped) instead of stretching into slow motion. At about 1 FPS under test load, the 2.5 s return had taken over a minute.
- **DPR caps stay as in D57** (high 1.5, medium 1.5, low 1.25). The guide says 2 for high; see the measurements in CHECKPOINT CP10.

### D61. Posters, the arrival and the static tier (CP11)
- **Posters are captured from the real-time renderer, not rendered in Blender** (the plan named `render_posters.py`). `art/scripts/render_posters.mjs` (`npm run art:posters`, against a lab build) screenshots `/lab/scene?poster=1` on the GPU: high tier, 2× DPR, all motion stilled, the ambient pattern only.
  - **Why:** a Cycles render can never match the real-time image exactly, and the acceptance is "no visible jump". Measured poster → first scene frame: **0 px shift and a mean difference of 1–2 / 255** at 1440×900, 2560×1080 and 390×844.
  - The poster shows **no current window**, so it is the same every day; the current window lights when the scene takes over.
- **Encoding:** `sharp` 0.35.6 as an explicit devDependency (it was already present through Next and gltf-transform; this pins it for the art script). Outputs are AVIF q52 + WebP q80, desktop at 1280/1920/2560 and portrait at 414/828, with content-hashed names in `public/assets/posters/` and `src/experience/posters.manifest.json`. Desktop 1920 is 36 KB AVIF and 54 KB WebP.
- **Cover-exact camera:** `coverView` (pose.ts, tested) makes the camera crop exactly like the poster's `object-fit: cover` at every aspect. On viewports wider than the frame, the vertical FOV narrows and the lens shift is rescaled; narrower viewports already matched.
- **Arrival:**
  - The poster paints first (server-rendered `<picture>`, `fetchpriority=high`).
  - The tier is detected, and the scene mounts behind the poster. `SceneReady` waits 3 frames after the building's Suspense resolves, then the poster fades (600 ms; 250 ms with reduced motion).
  - Only then does the camera **settle** from the poster's establishing shot to `current` (GSAP, 2.4 s; instant with reduced motion).
  - **Idle drift fades in with the settle.** The drift (±0.3°, about 6 px) had caused a 5 px jump at the cross-fade.
- **Static tier** (no WebGL2, simple mode / Save-Data, or a lost context): the poster stays, and the current window becomes a DOM hotspot placed from **slot rectangles the poster script records through the live camera** (`PosterProbe`), so nothing is hard-coded. It is a warm pane + spill like the 3D hero window, not a button. It is a pointer convenience only: `tabIndex=-1` inside the aria-hidden stage, while the content layer's "Open the window" link is the accessible route.
- **WebGL context loss** → static fallback, without trying to restore (simple and predictable).
- **The poster is now the stage background of every experience page.**
  - `/` gets a soft left/bottom night gradient behind the text block.
  - Quiet pages (about, leave, archive, guidelines, privacy, receipt) get the `quiet` scrim (82%).
  - The full shell mounts in the layout in CP14; until then it is exercised at `/lab/shell`.
- **LCP:**
  - measured LCP on `/` is 320–600 ms on desktop and 52 ms on a Pixel 5, or 1.3 s with slow 4G and 4× CPU;
  - Chromium credits either the poster or the headline depending on the viewport, and both are in the first paint;
  - Lighthouse itself was not run (not installed).

### D62. The persistent stage, URL-driven scene and simple view (CP14)

- **Persistent stage.** `(experience)/layout.tsx` renders the static `<Poster/>` (the LCP image, never removed) and then, inside Suspense, the streamed `Stage` server component. `Stage` sends only the released slot and cycle date to `ExperienceShell`; on a read failure it renders nothing and the poster stays. Layouts do not remount on navigation, so the canvas persists (verified by an e2e test).
- **URL is the source of truth.** `machine.ts` is a pure route → view table, with `transition` ignoring same-view and repeated events. `useRouteSync` opens the hero window only on `/m/<today's date>` and runs `sequence.back()` when that route is left, by link or by back/forward. Archived readers leave the camera alone until the archive shots (CP20 scene part).
- **Simple view.** A chrome toggle (`aria-pressed`), stored in `localStorage` (`w0317.simple`), forces the static tier. A lost WebGL context outranks every other choice, including a lab pin.
- **e2e.** Non-scene specs run in simple view through the default `storageState`, because a live WebGL scene in every parallel test starved the CPU: 9 timeouts and focus failures. Scene specs opt back in with an empty `storageState`.
- **Deferred:** the scene shots for `/archive`, `/leave` and `/about` (the plan's "stub routes with their scene shots"). They need archive-wide and side camera poses (CP20 scene part). The shell already reports the view.

### D63. Release lighting as a pure state function (CP19)

`releaseLight(t, reduced)` maps time since a confirmed new cycle to a hero light state. The hero's frame-rate-independent `approach()` supplies the warm-up and cool-down easing. A GSAP tween supplies the clock, so the timing follows the one animation library. This keeps the sequence unit-testable (a single flicker, no strobe) without a WebGL context.


### D64. Explorable world: custom ExploreRig, on-demand rooms, pure discovery engine (approved direction, 2026-12-24)

- **Camera.** A custom `ExploreRig` with pure, unit-tested clamps (`orbitMath`, `standpointMath`). drei `OrbitControls` is not used: we need per-facade radius clamps, a height floor, mode transitions via GSAP, and URL sync, and fighting a generic control would be harder than writing about 150 lines. This supersedes the "no orbit input" part of D3 and D59; free-fly stays excluded.
- **Rooms.** Each room is a separate hashed GLB plus lightmap through the same `optimize.mjs` pipeline, loaded by `RoomHost` on intent, one room in memory at a time. The exterior render pauses inside a room.
- **World content.** Typed TypeScript data in `content/world/**` (git-reviewed, no CMS), consumed by a pure engine in `src/world/**` (no React, no three). Effects reach the scene as node ids and states only, so the scene keeps no text.
- **Progress.** `localStorage` only, with no server copy, so there is no account and nothing personal leaves the device.
- **No new runtime dependencies** are expected. Any needed later (for example an audio helper) is justified here first.

### D65. Phase publishing on back, and e2e timing under software GL (CP37)

- `opening.back()` publishes `returning` synchronously when it reverses the timeline. With `lagSmoothing(0)` (D60), one slow frame can jump past the whole return, so a phase written only from `onUpdate` could be skipped by the DOM.
- E2E tests read phases from a synchronous store log (`window.__phaseLog`, lab only) instead of sampling on rAF. Mid-animation inputs are scheduled inside the page, not over a Playwright round-trip.
- Navigation tests wait for each URL commit before the next click.
- 8-angle review captures use `npm run art:angles` (lab `?cam=`, port 3300). No new dependency.

### D66. ExploreRig orbit: intent vs. world clamp, DOM-layer input (CP38)

- **Pure clamps:** `orbitMath.ts` holds padded no-go boxes (the building, the neighbour) and ray–box tests. The goal stores the user's intent (global bounds only); the shown orbit is `clampOrbit(goal)`, damped and re-clamped every frame. Pitch climbs over the neighbour where it would pin the camera within 45 m, and settles back once past.
- **Blending:** entering fades a fixed offset (authored pose minus the first orbit pose). Returning flies in orbit space and blends only once next to home, so no blend ever crosses the building.
- **Damping:** exponential, frame-rate independent, with no GSAP tween. Damping is a continuous filter, not a timeline; GSAP stays for the authored timelines (CLAUDE.md animation rule).
- **Input lives in the DOM layer** (`features/explore`): the stage is aria-hidden with `pointer-events: none` under a full-height content layer, so drags are read on the document (ignoring interactive elements) and queued in the `explore` store. The rig consumes them per frame. Controls sit in the content layer so they stay accessible.
- **Selection gate:** `sequence.select` passes through a gate set by the rig. While orbiting it flies home first, so the approach always starts from the authored pose.
- **Touch:** `touch-action: none` on `/` only, or `pan-y` when the page overflows. The wheel zooms only when the page doesn't scroll.
- No new dependency.

### D67. Rooms: placed at their window, director-driven visits, URL as truth (CP39)

- **Placement:** a room GLB is modelled in its window's local space (like the hero room) and placed at that slot's locator. The view out of the window is therefore the real city. While inside, the building group is hidden: it draws nothing, so the exterior is effectively paused (07 §10). Measured: 27 draw calls and 4.1k triangles inside, vs. 60 outside.
- **Room windows are never-story slots** (602 → `WIN_F06_B02_C`), so the daily moment can never land in a room. The never-story set also has matching floors for 404, 811, 203, 905 and 307 (to confirm with the owner as rooms are added).
- **Transitions:** the director (`timelines/visit.ts`, GSAP) is driven by `visit.wanted`, which the shell sets from `/room/<slug>`.
  - Enter: the orbit aims at the window in orbit space (`aimFor`), so the flight never crosses the building. Then a short approach flight, a fade to black, and a swap once the room has loaded.
  - Exit: the reverse, ending at that orbit pose ("the orbit pose you left", 07 §2). Escape, the Exit link and browser back are all just URL changes.
  - Reduced motion: 200 ms fades only.
- **One room in memory:** `RoomHost` mounts at visit start and is freed on unmount: geometry and material dispose, `useGLTF.clear`, and the new `releaseKtx2`. Measured: geometries and textures return to baseline after each visit.
- **Content split:** `content/world/stage.ts` holds ids and numbers only and may be imported by the scene; `content/world/spaces.ts` holds the DOM text, labelled "Fiction". There is a new `@content/*` path alias (tsconfig, vitest).
- **Not-found:** Cache Components streams a request-time `notFound()` with status 200 plus `noindex` (Next docs); unknown rooms and 307 show the not-found UI.
- **Pipeline:** `npm run art:room <id>` (`build_room.py` plus `kit/room<id>.py`, `roomshell.py`). The optimizer writes `manifest.rooms[id]`, with lightmap file family `lightmap-room-<id>`.
- No new dependency.

### D68. `@vitest/coverage-v8` (dev only) for the world engine's 100% coverage (CP40)

- 07 §5 and CP40 require the pure discovery engine (`src/world/**`) to have 100% unit coverage. Vitest needs a coverage provider to measure that.
- `@vitest/coverage-v8` is Vitest's own first-party provider: dev-only, pinned to the installed Vitest version (5.1.2), using V8's built-in coverage with no instrumentation step and nothing shipped to users.
- `npm run test:coverage:world` enforces 100% lines, branches, functions and statements on `src/world/**`. It runs inside `npm run check`, so a gap fails the check.
- Alternatives: istanbul (a second instrumenter, slower); no measurement (would make the "100%" claim unverifiable).

### D69. Discovery engine, device progress, ids-only scene bridge, URL notebook (CP40)

- **Engine:** `src/world/` is pure TypeScript (no React, three or DOM), at 100% coverage enforced in `npm run check` (D68).
  - Conditions: `found`, `allFound`, `afterRelease`, `dateRange`, `cycleParity`. Effects: `reveal`, `setState`, `unlock`, applied in found order.
  - `find` ignores unknown, hidden or gated ids, so a stale DOM or a crafted call cannot skip the 307 chain.
- **Progress:** `localStorage["w0317.found"]` = `{ v: 1, found: [{ id, at }] }`, parsed defensively and capped at 500, with cross-tab sync through the `storage` event. No server copy, no account. Toggles pressed again (the lamp off) are session-only, not progress.
- **Public context:** the shell passes the released cycle date (`released` = a released moment exists). Nothing unreleased is ever needed.
- **Content:** `content/world/discoveries/<space>.ts`, typed fiction text, with tests for the 07 §4 kind mix, node naming (`R<space>_*`, checked against the exported GLB), resolvable reveals and gamification wording.
- **Scene bridge** (`scene/interaction/roomWorld.ts`): the DOM publishes node states and the pickable node ids. The DOM drag hook reports taps (no drag) and hover in NDC. The scene raycasts and answers with a node name; solid surfaces occlude, glass does not. Text never enters the scene.
- **DOM twin:** "Things here" lists the items you can notice now; activating one runs the same effects as a 3D tap. The noticed state is shown only as a quieter colour: no ticks, counts or percentages.
- **Notebook:** opened by `?notebook` (URL is truth; `useSearchParams` in its own Suspense boundary). The button appears after the first discovery. It groups by space in found order, and its empty state reads "You haven't noticed anything yet."
- **Lamp:** a node in state "on" glows (emissive 0.35) and gets one practical point light (07 §10: at most a key and a practical light).
- **Layout:** on wide screens (≥ 900 × 600) the room UI is pinned to the bottom edge (story left, things right); smaller screens scroll, with a night falloff for legibility.

### D70. Rooms 404 and 811: open parts, per-node glow, quantized-mesh adoption (CP41)

- **Windows (never-story slots):** 404 → `WIN_F04_B03_A` (street front, unlit in the ambient pattern); 811 → `WIN_F08_B09_C` (rear, unlit). Both are standard windows, so the hero rig frames them like 602. To confirm with the owner, as noted in D67.
- **Node extras written in Blender** (`roomshell.link`, a `post(objects)` hook per room kit) and read at runtime (`scene/interiors/nodeStates.ts`):
  - `closed: [x, y, z]`: a part modelled **and baked open** (the 404 drawer), so its inside is lit when you look into it. At runtime it rests at this offset unless its state is "open". It eases there (`damp`), or snaps with reduced motion. A fresh room always starts in its state's pose. The cost: a faint baked shadow of the open drawer remains when it is closed (accepted).
  - `on_color` and `on_light`: how a node "on" glows (the 811 banker's shade glows green) and how strong its one practical light is. Default: warm, 0.6, as in CP40.
  - Small parts are parented to the node their discovery is attached to (the key tag to the drawer, the stand to the lamp shade). Taps walk up to that node, and the parts move with it.
- **Toggles:** pressing a found toggle again flips its node between the effect's state and "off" for this visit (CP40 assumed "on"; now generic, so the drawer closes again).
- **Quantized-mesh adoption:** meshopt quantization (`optimize.mjs`) moves the mesh of any node that has children into an **unnamed child node**, which has no name and no extras. Without a fix, the lightmap, glow and picking all missed those meshes, and they rendered black (found in the CP41 screenshots). `adoptQuantizedMeshes` (`roomSetup.ts`), run when the room is loaded, gives such a mesh its node's name and extras, except `closed`. It detects the case by the missing `userData.name`: GLTFLoader sets that only for named nodes. Fixing this in the pipeline was rejected: GLTFLoader de-duplicates repeated node names, so the runtime would rename the copied name anyway.
- **307 chain, provisional:** the 404 key tag (07 §5 step 5) needs only the calendar for now. CP42 adds the radio's voice (905) to that condition, once the radio room exists. A content test checks that condition ids resolve.
- **Bake notes:** 404's key light is an amber standard lamp behind the table. Its shade casts no shadow in the bake, so the point light inside it can reach the room. A lamp on the sideboard was tried first, but its front, the drawer and the chairs stayed black. 811 bakes window light only (the lamp is off at entry); turning the lamp on adds the warm practical light.
- No new dependency.

### D71. Rooms 203 and 905; the :17 broadcast without a client clock (CP42)

- **Windows (never-story slots):** 203 → `WIN_F02_B09_C` (rear, unlit); 905 → `WIN_F09_B08_C` (rear). Both are standard windows. 905's slot is lit in the static ambient pattern (2900 K), so from outside it reads as a lived-in light while the room inside is dark. Accepted for now; to confirm with the owner, as for D67 and D70.
- **The :17 broadcast:** 07 §4 has a voice that reads numbers at :17 past each hour. It is **told in the text** of the hidden link "Wait for seventeen past", revealed by tuning the dial. It is never gated on the visitor's clock. World and release state stay server-derived or progress-only (CLAUDE.md invariant), and nothing requires being online at a given minute (07 §6). Sound stays CP30 (licensed audio).
- **Dial interaction:** the tuning dial is a toggle ("on": an amber glow and a practical light), the same mechanism as the lamps, keyboard- and DOM-reachable. A frequency slider was considered and rejected for now: it adds a control with no DOM-twin meaning beyond "tuned". It can come later as polish.
- **The 307 chain:** step 1 is the 203 print, revealed by the enlarger (a toggle with a reveal). Step 4: the voice's numbers, "one seven, zero three", decode to 17 March, which matches 404's calendar, the photograph and 811's postmark. The 404 key tag (step 5) now needs `allFound(["404-calendar", "905-voice"])`, as 07 §5 specifies. A content unit test covers it, and so does e2e (with and without the voice). 307's unlock effect follows in CP43/CP44 (stairwell door).
- Same pipeline as CP41 (D70): node extras for glow, adoption of quantized meshes. No new dependency.

### D72. Shared spaces: locator anchors, room-to-room fades, the floor picker (CP43)

- **Anchors:** `RoomStage.slot` became `anchor`. An apartment's anchor is still its window, a never-story slot. The stairwell and the roof each have their own building locator: `SPACES` > `SPACE_STAIRWELL` (the stair door's centre) and `SPACE_ROOFTOP` (the parapet top, centre of facade A). Both are oriented like facade A and placed from `kit/spec.py`; BUILDING_SPEC §5.1 names them, and `art:check` requires them. The space GLB is modelled in its locator's local space (shared building coordinates), so the same placement, approach flight (`aimFor` + `windowShot` on the locator's frame) and director serve every space. Cost: one full `art:build` to add two empties. The rebake changed the street lightmap and interiors atlas only by noise.
- **Space kits:** `WINDOW = False` skips the hero window rig, and `SKY` sets the night world strength for the bake. The roof props' positions (tanks, mast, vents) moved to `spec.py`, so the building and the rooftop share them. The Kit gained one primitive, `beam` (an oriented box between two points), for the sloped flights, rails, cables, the telescope and the tally strokes.
- **Room to room:** when the URL asks for another space while you are inside one, the director fades to black, swaps the room (one in memory), and fades in once it has loaded. It never flies out to the exterior. This is used by the floor picker and by "Out to the stairs" / "Down the stairs".
- **Long moves cut:** a standpoint move longer than `CUT_DISTANCE` (4 m: the stairwell's ground floor ↔ third-floor landing) snaps instead of gliding, so the camera never passes through flights or floors.
- **Floor picker:** a DOM nav "Floors" in the stairwell. Its stops are pure and tested (`features/explore/floors.ts`), bottom to top: the stairwell's ground floor and third-floor landing (standpoints, offered while the 3D stairwell is shown) and every apartment (links; the floor is read from its window's slot id). The roof is a link too. Without WebGL the links remain, so every floor is reachable by keyboard.
- **Marks that appear:** a node extra `appears` draws a node only while its state is "shown". The key-shaped mark in the dust under 307's mailbox (07 §5 step 3) is shown by the effects of 811's letter to 307, which also reveal its link. Picking skips invisible meshes.
- **307:** its door stands on the third-floor landing, locked (a look item). The light under the door and its unlock are CP44.
- No new dependency.

### D73. Apartment 307: a locked space, its door, and device-only opening (CP44)

- **Window (never-story slot):** 307 → `WIN_F03_B01_C`, the rear, third floor, unlit in the ambient pattern: the one window in 203's print and the roof's telescope. To confirm with the owner, as for D67, D70 and D71.
- **Locked spaces:** `LOCKED_SPACES` (`content/world/stage.ts`) lists the spaces that start closed (only 307). A space opens on this device when a found discovery has an `unlock` effect for it (the 404 key tag, 07 §5 step 6). Progress stays device-only (CP40), so the server always renders the closed door. `LockedGate` swaps in the room after hydration once `world.unlocked` holds it.
- **The way in is the door itself (07 §5: "no button appears anywhere"):** `content/world/doors.ts` ties a locked space to its door's discovery in another space (307 → `stairwell-door307`). Once opened, that discovery's panel adds one sentence and a "Go into 307" link. In 3D, tapping the door opens the same panel. The key tag's effects also show `Rstairwell_DoorGap307` (an `appears` node, D72): a warm line of light under the door.
- **Where 307 is hidden while closed:** the home list never shows it (it is found in the building). The floor picker shows it only once opened. Its page is `noindex` and shows only "A locked door" and the way back to the stairs. The 3D director enters it only once opened, and only if the room's art is in the asset manifest (a guard for spaces without art).
- **Accepted:** the 307 fiction ships in the client bundle and the page payload, like every hidden discovery since CP40. It is fiction, not unreleased content, so no invariant applies. Hiding it from view-source would need a server copy of progress, which 07 §5 rules out.
- **Room 307 art (`kit/room307.py`):** dust sheets, a clean path in the dust, two chairs at the window, the table with the lamp (the toggle: dark in the bake, `on_color` warm, `on_light` 0.9), the cassette recorder, the book, the note, and the timer on the side wall. The bake uses night light through the window only.
- **Review captures:** `npm run art:rooms -- <dir> <space…> [--progress <json>]` (`art/scripts/rooms.mjs`) screenshots every standpoint on desktop and portrait against the lab server. It counts draw calls and triangles per frame by wrapping WebGL's draw calls, so the app needs no probe. `--progress` seeds `w0317.found` (for example, to open 307).
- **Build machine:** CP44 was the first checkpoint built on a Linux cloud machine (Blender 5.3.1, KTX-Software 4.4.2, Node 24, local PostgreSQL 16 instead of the Docker Postgres 17, which has no Docker daemon there). The stairwell was rebaked there for the door gap; its lightmap differs from the macOS bake only by noise.
- No new dependency.

### D74. Life and atmosphere: loops, tier gates, reduced-motion freeze (CP45)

- **Which windows (`scene/life/pick.ts`, pure, tested):** 4 lit windows sway (a curtain in a draught), 2 lit windows show someone crossing behind drawn sheers, and 5 dark never-story windows switch their lights on a slow schedule. The picks are deterministic from the slot ids (every visitor sees the same building). They are spread out (no two in one flat, and never an explorable room's flat), and story slots are never switched (the release owns them).
- **Curtains and silhouettes are in the interior shader**, not a vertex shader as 07 §7 suggests: the windows' sheers are already procedural in `interiorMapping.ts` (fragment), so a new per-instance attribute `aLife` marks the loop and a uniform `uLife` gates it. The draught breathes over 9 s (±10 cm on the curtain's edge, the folds shift). The figure crosses the room in 26 s as a soft-edged torso and head, darkening the room and the sheer. Both show only while the slot is "inhabited", so a window that becomes current or archived drops its loop.
- **Lights on a schedule (`scene/life/schedule.ts`):** each switching window has a cycle of 70–150 s and is lit for 35–65 % of it, from a phase fixed by its id. `Windows` checks once a second and re-applies states only when the lit set changes. The overlay applies only where the world has no state or "dark".
- **Turning parts in rooms (`scene/life/spinners.ts`):** a node extra `spin` (`axis`, `pivot`, `rate`, optional `step`, written by the room kit) wraps the node in a pivot group once per loaded room. 602 has a ceiling fan (a lap in 8.5 s). 404's clock has a red second hand that ticks once a second. The bake does not move: the fan's faint baked shadow on the ceiling stays put (accepted, it is barely visible).
- **Rain on glass (`scene/life/rain.ts`, `interiors/RainOnGlass.tsx`):** on high tier, in apartments only, the room glass gets a few slow streaks (lanes 2.5 cm wide, about a quarter carry a run, 8–20 s down the pane, a lighter bead at the head). No particles. The swap is re-checked each frame because `setupRoom` resets the glass when the lightmap arrives.
- **Tier gates:** high has everything; medium has the loops but no rain; low has only the switching lights, the fan and the clock (cheap; 07 §9 "fewer animated loops"). **Reduced motion** freezes all of it at t = 0: the switching lights keep their t = 0 state, the fan and the clock stay where the bake left them, and the streaks and figures stand still.
- **Fog:** 07 §7's "light fog" is the existing distance haze (CP07). It stays on every tier, because it is part of the G1 look and costs one fog factor per fragment. An extra mist layer was rejected: a translucent plane at street level reads as a sheet of glass (guide §1, "restrained"). Easy to revisit.
- **TV flicker:** unchanged (it exists since CP08).
- **Review tool:** `art:rooms --high` reports a desktop GPU to the tier detection and runs a steady 60 FPS clock (one step per real frame), so high-tier features can be captured on SwiftShader without the guard stepping down. Captures only, never a measurement.
- No new dependency.

### D75. Daily-release echoes from the public cycle date only (CP46)

- **What changes each release (07 §6):** every released day, a new line in the caretaker's notebook on the roof (weekday, date, a weather line, "a new window lit at 03:17"). On even cycle days, a new print on 203's drying line, which also appears in 3D (`R203_PrintEcho`, an `appears` node). On odd days, new numbers on 905's notepad: the date spoken as two pairs, which are not the voice's pair. So each release changes at least two connected objects.
- **Inputs:** only the public context the shell already has: the cycle date (YYYY-MM-DD) and "released". `content/world/echoes.ts` turns them into text (`echoBody`, `contentOf`) and scene states (`echoStates`, ids only). Nothing reads the day's moment, its slot or anything unreleased. A unit test checks the text function's arity, day-to-day variation and determinism; e2e checks the roof's line against `/api/release/current`'s cycle date and that it holds nothing of the moment's title or body.
- **Engine:** a new condition `all` (every part holds), used as `afterRelease` + `cycleParity`. A discovery's `echo: true` keeps it outside the room's authored 07 §4 mix (the content test skips echoes) and marks its body as date-written. Echoes have no effects and are never hidden, so they never touch the 307 chain.
- **Notebook:** an echo found on an earlier day shows its text for the current cycle date (no text is stored with progress, which stays ids and timestamps only). Accepted: the notebook re-reads things as they are now.
- **Picking:** the 905 and roof echoes share their object's node with the existing item (the notepad, the notebook); a tap opens the existing item, and the echo is in "Things here". The 203 print has its own node.
- No new dependency.

### D76. Mobile exploration: portrait framing, touch hints, low room variants (CP47)

- **Portrait framing (`standpointMath.roomFov`, `roomLift`):** landscape keeps the room camera's 62° vertical FOV. Portrait widens it so the room spans at least 56° across, capped at 84°. A 390×844 phone gets 84° (it was 72° vertical, about 37° across: a sliver of wall). The view is also shifted down by 16 % of the height (a lens shift, `setViewOffset`), so the room shows above the text that covers the lower part of the screen. Tested as pure maths.
- **Touch hints:** the room's hint says "Drag to look around, tap a thing to notice it" on a coarse pointer, and keeps the arrow-key wording otherwise. `useCoarsePointer` is now shared with the exterior's hint.
- **Low room variants (07 §9):** `optimize.mjs` writes each room's lightmap twice: full and half resolution (`lightmapLow`, `lightmap-room-<id>-low.<hash>.ktx2`, about 35 % of the bytes). The low tier loads the half-resolution one. Rain is already high-only, and the loops on low were already cut (D74). All 8 spaces were rebuilt for it (their full lightmaps changed by noise only).
- **Bug found and fixed:** the room's lightmap is chosen **once per visit**. The first version picked it on every render, so the guard's step-down to low while inside (common on a slow GPU) swapped the asset, which freed the loaded room: it stopped drawing. The review captures caught it (4 draw calls in a room).
- **Orbit:** the exterior's portrait shots, the one-finger orbit, pinch, the two-finger no-op and the safe-area insets already met 07 §9 (CP38, CP11); unchanged.
- **Real devices (Q15):** still the owner's. SwiftShader numbers are not FPS.
- No new dependency.

### D77. Performance and accessibility pass: measured budgets, a folding floor picker (CP48)

- **Payload is measured on the wire (`art/scripts/payload.mjs`):** the home page and every room on the lab server, high tier (a desktop GPU reported to the detection) and low tier (a phone profile), summing what the browser received under `/assets/` (DevTools Protocol, encoded length). Next's server gzips GLBs; KTX2 barely compresses. All within 07 §10 (high exterior 4.52 MB of 5, low 1.58 of 2.5; rooms ≤ 0.25 MB). The script exits non-zero over budget. Not in `npm run check`, because it needs a built server and a browser.
- **Texture memory is estimated from the files (`art/scripts/texmem.mjs`):** KTX2 headers, standalone and inside the GLBs, at 1 byte per pixel (0.5 for ETC1S) plus a third for mips, and a worst case at RGBA8 for a GPU with no compressed format. A real GPU readout is not possible on SwiftShader. Low, exterior and the largest room together: 4.3 MB, 34.3 MB worst case (budget 64).
- **Hosting requirement (R-X7):** without HTTP compression the high exterior is 5.7 MB, over budget. CP35 must check the real host with the payload script.
- **The floor picker folds in narrow portrait** (found in CP47): a "Floors" button with `aria-expanded` shows below 40 rem in portrait, and the list is hidden until it is opened. CSS decides when the button shows, so the server's HTML is the same for everyone and nothing jumps on hydration. Wider screens always show the list. The e2e helper `tests/e2e/floors.ts` opens it where it is folded.
- **Accessibility:** axe on all eight spaces and on the open panel and notebook, and the whole clue chain with the keyboard alone (`tests/e2e/a11y-world.spec.ts`). No violations were found, so no app change was needed for them. The screen reader pass is listed for the owner in `docs/art/G1B_REVIEW.md`, because no screen reader runs here.
- No new dependency (the scripts use Playwright, glTF Transform and meshoptimizer, already in the project).

### D78. Analytics events wired, with no transport yet (CP33, continued)

- **Where each event comes from:** `window_opened` when a reader renders (cycle date, current or archived); `reader_completed` when the end of the story scrolls into view (an empty `aria-hidden` marker watched by IntersectionObserver); `response_revealed` after "Reveal another response" succeeds; `submission_sent`, `response_sent` and `report_sent` (moment or response) when the server action answers ok; `quality_tier` once per page, the tier the visitor starts on (a lab pin is not sent); `fps_bucket` once per page, an average over 10 s after a 2 s warm-up, taken in the guard's frame loop (`scene/quality/fpsSample.ts`, pure, tested) and handed up to the shell, so the scene holds no analytics; `webgl_context_lost` with the tier it was on.
- **Still nothing leaves the browser:** `track()` validates against the closed vocabulary (enums, buckets, cycle dates; no text, no identifiers) and hands the event to the transport, which drops it (development logs it). Q11 installs the provider's transport in one place (`setAnalyticsTransport`); tests use the same hook to listen.
- **Once per mount:** `useTrack` sends an event once, also under React's development double effects, and a changed event once more.
- No new dependency.

### D79. The previous window cools gradually at 03:17 (CP19, continued)

- **Before:** at the release the old window jumped to `archived` the moment the shell saw the new cycle (CP19's known limit; architecture §4.4 asks for it to dim).
- **Now:** a seventh visual state, `cooling` (code 5), held by the previous slot for the first 2.5 s of the release sequence, while the new window is still dark. In the interior shader its light goes from the current level (1.55, curtain open) to the archived level (0.42) and the sheer closes, driven by one shared uniform `uCool` (only one window can be cooling at a time). Then the slot is plain `archived`.
- **Timing (`releaseSequence.coolAt`, pure, tested):** a smoothstep over 0–2.5 s; reduced motion is archived at once. `useReleaseLight` now returns the hero light, the cooling slot and how far it has cooled.
- **Accepted:** the hero room and its facade spill move to the new slot at once (the hero window is keyed by slot), so the old window loses its real 3D room and spill at the start of the dim and continues with the interior-mapped room. At street distance the two read alike (`art/review/cp19/cooling-*.png`).
- **Lab:** `/lab/scene?cooling=<slot>&cool=<0..1>` shows any slot part-way through.
- No new dependency.

### D80. Real rooms: keep the systems, rebuild the rooms (CP49, owner's brief 2026-12-25)

- **Audit result:** the exploration systems the brief asks for mostly exist (rooms at their window locators, standpoints, look-around, the discovery engine, the notebook, the clue chain, DOM twins). What reads as "miniature" is the art and the framing: box-only geometry with flat colours, few and no small objects, the distant city silhouettes as the only view out of a room's window, thin bake lighting, wide lenses near walls, and text over a third of the frame (`docs/ROOMS_AUDIT_AND_PLAN.md` §2).
- **So:** rooms are rebuilt with a scripted furniture kit, cloth-simulated soft furnishings, procedural materials baked to an albedo atlas (kept separate from the lightmap so lamps can still be toggled), a Blender-rendered view out of each window, and richer bake lighting. The runtime adds exterior window picking, a fly-through entry, an inspect camera and zoom, and a quieter UI. The engine gains `open`, `listen`, `locked` and `visited`.
- **Not a game (the owner's lead line):** still no free movement, no HUD, no counters or objectives; the existing invariants (no gamification, device-only progress, DOM twins, sound off by default) hold.
- **Sound** is synthesised in the browser (Web Audio), so it needs no licence and no download; recorded audio can replace it later (CP30).
- **Checkpoints:** CP49–CP56 (`IMPLEMENTATION_PLAN.md` Stage 5c).

### D81. Blender-first rooms: files, collections, interactive names, two-renderer QA (brief §15, 2026-12-25)

- Every room, piece of furniture and interactive object is modelled in Blender (scripted, as before: reproducible and reviewable); three.js renders, toggles lights and handles interaction.
- One `.blend` per room named for the room (`room-602-bedroom.blend` …), plus `shared_assets.blend` for the reusable furniture and prop library; collections `Environment`, `Props`, `Interactive`, `Lights`.
- Interactive objects are named `interactive_<what>` and carry `extras.room` and `extras.interactive`; `art:check` fails when a discovery's node is missing or an interactive object is unused. Progress keys are discovery ids, so renaming nodes loses nothing.
- Baked PBR textures (base colour, roughness, normal where it shows) on a designed UV atlas, the lightmap kept separate; Meshopt + KTX2 as before; a decimated LOD for any room over 40k triangles.
- Each build writes Blender reference renders from every standpoint to compare with the browser capture; the browser decides.
- The brief's suggested file names (`room_01_bedroom.blend` …) are kept in spirit: the numbers in the names are the apartment numbers the site already uses, so a file, a URL and a node prefix always agree.

### D82. Entering from the building: pickable entrances, a fly-through, a quieter room screen (CP50)

- **Entrances:** every enterable apartment's window and the stairwell's street door has an invisible proxy on its locator (`scene/building/RoomEntrances.tsx`). The stage takes no pointer events (D66), so the page queues the pointer and taps in a small store (`scene/interaction/entrances.ts`) and the scene raycasts the proxies once per frame. Only an entrance facing the camera counts: the building is a block, so one that faces you is not hidden by it, and no raycast against the whole building is needed. A locked 307 has no entrance until it is open on this device. The roof has none (reached by the stairs).
- **Hover:** the window takes a new visual state, `pointed` (code 6: warm, a little brighter than lived-in, curtains open), and the exterior hint line names the room ("Apartment 404 · The tea living room") — never a label on the facade. The room's model starts loading. A click goes through the shell to the same URL as the directory's link. Hovering or focusing a link in the home page's directory warms the same window (`RoomLink point`).
- **Fly-through (`scene/interaction/flyThrough.ts`, pure, tested):** each apartment gains an `inside` standpoint (just inside the glass, looking in; label "Inside the window"). Entering: the orbit turns to the window while the room loads, the flight waits for it, then flies to just outside the glass (62 % of 3.4 s) and on through the opening's centre to the `inside` pose, with the room's casements swinging open (`interiors/casements.ts`, pivots made at runtime from the leaves' bounds) and the building's pane and frame for that slot hidden, so the real room shows through the hole. No fade. The near plane drops to 5 cm for the last part. Leaving glides back to `inside`, then plays the flight backwards. Arrivals by the stairs start at the `doorway`. Shared spaces and reduced motion keep the fades.
- **Quieter room screen (brief §12):** inside the 3D room the description folds behind "About this room" and "Things here" behind a button of that name; the panel for what you noticed still opens beside the room; the scrim is lighter; the look hint fades after the first look. Simple view and no-WebGL keep everything open.
- **Standpoints:** up to six per room now (07 §2 said 2–4; the brief asks for corners).
- **Test hook:** a test may set `window.__w0317Probe = {}` before load; the entrances then publish their screen positions on it (`tests/e2e/entrances.spec.ts`). Visitors never set it.
- No new dependency.


### D83. The real-rooms kit: furniture in Blender, a colour atlas on the lightmap UV, CC0 photo textures (CP51)

- **Kit** (`art/scripts/kit/`): `furniture.py` (the `Builder`: bevelled boxes, turned profiles, panels, joins per material, the `Environment` / `Props` / `Interactive` / `Lights` collections), `cloth.py` (sheets, cushions, hanging curtains and cloth dropped by Blender's solver: bedding, a cardigan over a chair, a hoodie on a chair back), `props.py`, `living.py`, `study.py` (pieces at real sizes), `realshell.py` (walls, a 25 cm window reveal and sill, skirting, cornice, a panelled door with a gap at the floor) and `materials.py`. A room module that defines `build(b)` is a real room; `build_room.py` keeps the old box kit for the rest until they are rebuilt.
- **Materials:** procedural or CC0 photo textures (Poly Haven: wood floor, plaster, linen, jersey, carpet, oak and walnut veneers, leather, bouclé; `art/scripts/fetch_cc0.py`, listed in `art/textures/LICENSES.md`), box-projected in object space and tinted to the room's palette by their average colour. The build bakes every baked object's colour into one **albedo atlas** (2048²) on the same UV as its lightmap, then rewrites each material as an ordinary glTF material: that atlas as base colour on `TEXCOORD_1`, a roughness factor, not metallic. Metals are not metallic in the bake: a metal has no diffuse colour, and three.js lights a room by its lightmap alone. Toggles still work, because lamps light the room at runtime (`on_light`) and glow by emissive, not by the bake.
- **Light:** the bake lights now sit inside the glass (the bake's glass is opaque): a soft cool panel for the night sky and the city, a warm one low in the reveal for the street, practicals (a phone, a clock, a lamp) and the hallway's light under the door. A real room's root carries `extras.real`; the runtime then lights it at the bake's recorded scale (`roomSetup.ts`). The old rooms were tuned with the lightmap at 1 and the recorded scale ignored, which is why every room read darker in the browser than in Blender. `EXPOSURE` in a room module trims it.
- **Interactive objects** are `interactive_<what>` nodes with `extras.room` and `extras.interactive`; parts in other materials are parented to them (a glTF node keeps one material, and three.js would otherwise split it into unnamed children without the lightmap). `npm run art:check:rooms` fails if a discovery's node is missing from its room's optimized GLB or an `interactive_` node is used by none. Discoveries moved to the new names; progress keys are discovery ids, so nothing a visitor found is lost.
- **QA:** `build_room.py --preview <dir>` writes a Cycles reference render from every standpoint (`art/review/<cp>/<room>-blender-<standpoint>.png`) before the bake; `--preview-only` stops there, for quick looks while modelling. The browser captures (`npm run art:rooms`) are the ones that decide.
- **Camera:** the room's landscape field of view is 55° (was 62°: too wide beside walls, it made rooms read as small). Opening a thing's panel leans the camera toward it, at most half the way and never nearer than 60 cm, and narrows the view to 62 % (`camera/inspectPose.ts`); it eases back on close. The hovered thing warms a little (`applyHover`, emissive 0.05): an affordance, never a marker. Pinch, the wheel (where the page does not scroll) and + / − zoom the view down to half its field of view; the zoom resets at each standpoint. Still no walking: the eye never leaves its standpoint except to lean toward an open thing.
- **Budgets met by 602:** 30k triangles, one 2048² colour atlas and a 1024² lightmap, about 0.85 MB optimized.
- **The view out of the window** stays the runtime city for now; a rendered backdrop moves to CP55 with the atmosphere work, as it touches every room at once.
- No new runtime dependency. Blender's cloth solver and Cycles are build tools already in use.

### D84. Things that open, sounds you can read, locks, visits, and the story across the rooms (CP54)

- **Engine (`src/world`, pure, 100 % covered):** two kinds, `open` (a container: a drawer, a compartment, an album) and `listen` (a sound whose words are the item's body). A discovery may be `locked` with a condition and a line that says what stops it: it is listed, opening it shows that line, and the engine refuses to record it until the condition holds (`isLocked`, `lockedIn`). The condition `visited` holds for a space visited on this device; progress keeps the first visit to each space (`visit`, `explored`), parsed defensively like the rest. Old progress (no `visited`) reads as before.
- **Notebook:** it names the rooms you have been in, in the order you first went in, as a sentence. No count, no total.
- **Sound (`src/features/sound`, data in `content/world/sound.ts`):** synthesised with Web Audio (filtered noise, low tones, a clock's tick; one-shots as tone sequences), so there are no files, licences or downloads. Off by default; "Sound off / Sound on" in the room's controls is the only control and the visitor's choice is kept on the device. Every sound that carries meaning has its words in the item's body, so nothing is lost with it off. The noise is deterministic (no `Math.random` in the mix).
- **The story across the rooms (fiction, content only):** Grace was on Ward 6, where Mira (602) is the night sister; her unfinished letter in 404's bookcase says so, the pier photograph in 602 is signed "With G.", and 203's contact sheet holds the same picture. A small window drawn in pencil with one pane shaded in recurs on 404's key tag, 811's letter, 602's diary margin and 905's notepad, and is drawn on 307's sill. 811's drawer with no pull stays shut until the magnifier is found and holds the dial setting for 905. The chain to 307 itself (905 → 404 → the key, 811 → the stairwell) is unchanged, so existing progress still opens it.
- **Content rules:** a room may hold up to 14 things now (07 §4 said 6–10): looks 2–6, inspect and read 3–7, toggles 1–3, one link. Node names are `R<id>_*` or a room's own `interactive_*`.

### D85. The view out of the window, and the stairwell and the roof in real materials (CP55)

- **Neighbours (`art/scripts/build_views.py`, `scene/environment/Views.tsx`):** a seven-storey block 26 m across the courtyard behind facade C, a twelve-storey one 62 m away above it, and a row of five-storey houses 30 m across the street from facade A. Each facade is a window grid drawn at real size (3 m cells, framed 1.5 m windows, sills, curtains part drawn, some rooms lit warm, a few cool), emissive only, 3 draw calls, 0.14 MB. They show only while the visitor is inside a room, so they never stand in front of the building's own views; the distant city stays behind them.
- **Stairwell and roof:** they keep their box-kit geometry but take real materials by name (`REAL_MATERIALS` in their room modules: plaster, concrete, brick, wood and carpet photo textures), bake a colour atlas like the real rooms and are lit at the bake's scale.
- No new dependency.

### D86. Clean light on the walls: a lightmap filter and UASTC for room lightmaps (CP56)

- **What the browser captures showed:** grain and pink and green blocks on the dim walls of every real room, which the Blender reference renders did not have. Two causes: Cycles' bake has no denoiser, so a 1024² lightmap at 128 samples keeps speckle in the indirectly lit areas; and ETC1S (basis-lz) turned the lightmap's soft gradients into blocks of the wrong hue (chroma error 18.7 against the PNG; 1.0–4.5 for UASTC).
- **Filter (`art/scripts/kit/denoise.py`):** a 3×3 median for isolated fireflies, then a two-pass joint bilateral filter in log luminance (radius 3, edge-aware, so light pools, shadow edges and chart borders stay). Pure numpy: `build_room.py` applies it to real-room bakes; `art/scripts/denoise_lightmaps.py` applied it to the lightmaps baked before it existed.
- **Encoding (`kit/encode.mjs`, `optimize.mjs`):** the high tier's room lightmaps are UASTC with RDO (quality 1, λ 4, zstd 22): 0.30–0.53 MB each instead of 0.16. The low tier keeps ETC1S at 512². To stay within the 1.5 MB room budget, room albedo atlases encode at ETC1S clevel 4 / qlevel 128 (PSNR 40.7 against 40.9, about 55 KB less). The exterior and the hero room are unchanged.

### D87. The master brief: window tiers, a moving moment room, CC0 assets and sound, bigger rooms (CP57)

- **Context:** the owner's master brief (`docs/09_MASTER_BRIEF.md`) and its audit (`docs/AUDIT.md`). The owner approved both in full on 2026-12-25, with the audit's recommended answers to Q1–Q6.
- **Q1, every window:** three tiers in one window registry generated from the building's slots. **A**, authored rooms entered through the window (602, 404, 811, 203, 905, 307 once unlocked, and the daily moment room); **B**, glimpse windows the camera approaches to look into a modelled interior, then returns; **C**, a subtle hover response. Building 242 rooms to the quality bar is not feasible, and the brief forbids variants of one generic room.
- **Q2, rooms:** the six existing stories map to the brief's Rooms 01–05 + 307 (602 sleepless bedroom, 404 tea living room, 811 unsent-letters study, 203 memory room, 905 radio room). Their fiction is revised as they are rebuilt.
- **Q3, the daily moment:** one moment room that is placed at whichever window the server releases (as the hero rig is today). The moment is a physical object in it, chosen by the moment's type; its text is always DOM.
- **Q4, budgets:** an authored room may reach about 3–4 MB on the high tier (was 1.5 MB, 07 §10); the low tier stays small with downscaled textures. Texture memory is still checked by `art:texmem`.
- **Q5, sound:** CC0 recordings only (Freesound CC0, OpenGameArt CC0), with source, author and licence in `docs/SOUND_LICENSES.md`. Pixabay and Mixkit are not used: their licences restrict redistribution. The synthesised sound (D84) stays as the fallback. Off by default, no autoplay (invariant).
- **Q6, assets:** CC0 models (Poly Haven) may be imported into the room `.blend` files alongside hand-modelled story objects. Scripts still assemble, name, bake and export, so builds stay repeatable. Licences go in `art/textures/LICENSES.md` (renamed in scope to all CC0 art).
- **Invariant conflicts, resolved as recommended:** the DOM twins stay (keyboard, screen readers, simple view) but are folded out of view in 3D mode, so there are no visible apartment menus; "react" means the existing moderated responses, with no reaction counts.

### D88. Every window answers: one registry, one picker, glimpses (CP58)

- **Registry** (`content/world/windows.ts`, ids only, so the scene may import it): `windowRole(slot, context)` gives each of the 242 windows its role. Precedence: today's window → an archived window → an authored room's window (tier A, if enterable now) → a glimpse (tier B, 12 lit windows on all three facades) → plain (tier C). Positions and orientations are never in the data: they come from each `WIN_*` locator in the building GLB. Words are in `content/world/glimpses.ts` (DOM only, fiction).
- **One picker** (`scene/building/WindowEntrances.tsx`, replacing CP50's `RoomEntrances`): an invisible plane on every `WIN_*` locator and on the stairwell's street door, raycast once per frame from the queued pointer (D66), only those facing the camera. The proxies are **not drawn** (`visible = false`; three.js raycasts by layer, not visibility), so the 243 planes cost no draw calls. A hover publishes `{slot, role, lit}` in `entrances`; a tap does what the role says (a room: the URL; today's: the reader, `sequence.select()`; archived: `/archive`; a glimpse: the camera to the glass; plain: nothing, the hint only).
- **Hover response:** the hint line names any window ("Tonight's window", a room, a glimpse's title, or a stable line for a plain one chosen by a hash of its slot, so it never changes between visits). The window glints: `uHover` in the interior-mapping shader adds about 30% of its own light and a faint warm sheen near the pointed window's centre, so a dark window glints and never "turns on" (measured: a dark window's crop 16 → 27 mean, a lit one +4). A room's window still warms (`pointed`, CP50).
- **Glimpse** (`scene/interaction/glimpse.ts` store, `timelines/glimpse.ts` GSAP director, `features/explore/Glimpse.tsx`): the orbit turns to face the window (`explore.aim`), the camera flies the room approach path to the glass (`approachPath` → `windowShot`) and holds; Escape or "Step back" plays it backwards and leaves the orbit facing that window. While a glimpse is open the orbit takes no input, the reset control hides and the page text clears (`html[data-glimpse]`). Reduced motion: no flight. Without WebGL there is no director and the words show at once. The DOM twin is a "Through other windows" list in the home directory, named by what is in each window, never by number.
- **Featured window:** its curtains breathe (`curtainBreath`, ±0.035 on the curtain channel about every 11 s, none with reduced motion).
- **Known gap (planned for CP60–CP61):** behind a glimpse's glass is still the generic interior-mapped room from the atlas, so what the words describe (a cat on the sill, a chessboard) is not yet visible. Each glimpse needs a small Blender dressing set behind its glass, loaded on demand.

### D89. Rooms from sourced CC0 models with their own PBR sets (CP59)

- **Models:** furniture and props come from Poly Haven's CC0 model library (`art/scripts/fetch_cc0.py` downloads the glTF at 1K into `art/models/cc0/<id>/`, as Git LFS; every id is in `art/textures/LICENSES.md`). `art/scripts/kit/assets.py` `place()` imports one into the room's `.blend`, joins it, sizes it to real dimensions (`height` / `width`), stands it at a point, turns it, and optionally decimates it, drops faces (a picture's glass) and splits an interactive one per material (the part in `main` is the node; the rest are parented to it). Story objects (the clock, the phone, the sleep diary, the sticky notes, the bed and its cloth) stay hand-modelled in the kit. Builds stay one command: `npm run art:room <id>`.
- **Materials:** a CC0 model keeps **its own texture set** (base colour, normal, ORM) on its own UVs (`TEXCOORD_0`); only the light is baked for it (the lightmap on `TEXCOORD_1`, as before). Everything else still bakes its colour into the room atlas. The build no longer leaves normal maps at strength 0 after the bake (`flatten_normals()` now returns a restore). Texture sizes are chosen per model (`tex`, normal maps at half that: they ship in UASTC at about one byte a pixel).
- **Two models per rebuilt room:** `room-<id>.glb` (high) and `room-<id>-low.glb` (half-size textures, no normal maps), in the manifest as `rooms[id].model` / `modelLow`. The low tier loads the low model and the half-size lightmap.
- **Realtime light:** the room root's `key_light` extra (position, colour, intensity) is a realtime point light for the night through the window (high tier only), so the models' normal and roughness maps answer a light; the practical (a lamp turned on, CP40) is unchanged. That is 07 §10's "a key and a practical per room". No shadow maps.
- **The outside, tried and kept as it was:** drawing the real building while inside (audit §4.3) was built and captured, and rejected. A room is wider than its bay, so the neighbouring bays' brick, reveals and window glass stand inside the room (seen in the 602 doorway and desk captures). Doing it would need a clipping volume on every building material, including the window shader. The view out stays the CP55 neighbours and the city, with the building hidden while inside (07 §10).
- **Budgets (within D87's 3–4 MB):** a rebuilt room may reach **4 MB** on the high tier (model and lightmap; was 1.5 MB) and **1.6 MB** on the low tier (was 0.8 MB): `art:payload`. `art:check:rooms` gates each rebuilt room: at least 6 CC0 materials with all three textures, no normal maps in the low model, high model ≤ 3.5 MB, low model ≤ 1.5 MB.
- **Sound** stays for CP64 (recorded CC0 room beds, D87 Q5).
- **CP60 additions:** `place(swap={...})` puts a kit material in place of a model's own (the 602 print's CC0 artwork carried text, which `LICENSES.md` forbids); a swapped part is split off so the room atlas bakes it. A hand-modelled story object may get its own kit module: `kit/typewriter.py` (811's typewriter: 41 round keys in four stepped rows, carriage, roller, knobs, return lever, bail and the sheet), replacing the CP54 box stack. Decimation ratios are set per model so each rebuilt room's low model stays within 1.5 MB.
- **CP61 additions:** 203, 905 and 307 are rebuilt to the same bar, each with at least 6 CC0 sets and a realtime key. A CC0 model may itself be the story object: 203's camera on its tripod (`interactive_camera`), 905's older set (`interactive_old_set`) and 307's two chairs. `kit/cc0clean.py` paints out text and brand marks some CC0 textures carry (a camera maker's engraving and lens ring, a name on a strap, a radio's label plates, a kettle's dial word, travel stickers). It runs at import, using the median colour of a ring round each region, so the fetched files stay as downloaded and every build is clean. Dial numbers and scale marks are kept. `place()` now frees the node's name before naming it, so a node never gets Blender's ".001" suffix.

### D90. Glimpse windows show a small dressed set behind the glass (CP61)

- **Why:** D88's glimpses moved the camera to the glass, but behind it was still the facade's interior-mapped pane, while the panel described a real room. Each of the 12 glimpses now has a shallow set (2.8 m deep, the window wall plus a room) dressed with what its text describes. The sets use CC0 models where they exist (kitchen tables, chairs, kettles, a suitcase, plants, shelves, an armchair) and small kit props for the rest (`kit/glimpse_props.py`: a cat, a chessboard, an upright piano, an iron, a transistor radio, a candle, ceiling stars, a counter).
- **Build:** the 12 sets are one Blender build (`kit/roomglimpses.py`, `npm run art:glimpses`), 6 m apart, with one lightmap atlas (1024², UASTC). Each set has its own light, and none is drawn into its neighbours. `art/scripts/split_glimpses.mjs` then cuts one GLB per set out of the raw export (`optimize.mjs` `KEEP=GLIMPSE_<id>`, high and low), because only one set shows at a time: `manifest.glimpses = { lightmap, lightmapLow, sets: { <id>: { model, modelLow } } }`. A single 12-set file was 4.6 MB (low 2.5 MB) and was rejected.
- **Runtime:** `src/scene/building/GlimpseSet.tsx` mounts while a glimpse is open. It loads that set (the low model on the low tier), puts it at its window's slot locator as a room is placed (RoomHost) and hides that window's facade pane. Its GLB is freed when the glimpse closes; the shared lightmap stays cached. Hovering a glimpse window starts its set loading. The pencil window's breath-mist panels are translucent unlit materials, never baked.
- **Texts:** the five glimpse texts that described people who are not shown were rewritten to describe what is there: a shirt half ironed, a game left with both chairs pulled up, an empty child's bed, a radio left on in an empty room, a kitchen after a dance. Still fiction, still labelled.
- **Gates:** `art:check:rooms` checks that every glimpse has both models, holding its `GLIMPSE_<id>` node, high ≤ 2 MB and low ≤ 1 MB with no normal maps. The CC0-count gate does not apply: the sets are seen only through glass.

### D91. The moment room: one room behind whichever window is today's (CP63)

- **Why (audit §4.4, Q3, approved):** the daily moment was a window you could open but never a place. Today's window now has a room behind it that you can enter, with the moment in it as an object.
- **One room, placed daily:** `room-moment` (`kit/roommoment.py`) is an ordinary room at night, with CC0 furniture (11 sets), no story and no fiction. It stands at the current slot's locator: `MOMENT_STAGES.moment` has no fixed anchor, and `Building` resolves it to the slot whose state is `current`. A visit's room is `VisitRoom = RoomId | "moment"`, and `stageOf()` gives either stage. `ROOM_STAGES` and every story-space list (the floor picker, entrances, discoveries, the room pages) stay untouched. While the moment room shows through its window, the hero window rig steps aside.
- **The moment as an object:** a written page on the table by the window, under a lamp (`interactive_moment`). Its words are never in the scene. Picking it, or pressing "The page on the table", unfolds the moment in the DOM (`MomentPage`), and the camera leans toward the page. One object type for every moment: moments are text and carry no type. A letter, photograph or recording by type would need a moderated field (open question).
- **Route and DOM twin:** `/m/<date>/inside`, linked as "Step inside the room" from today's moment page only. The page reads the moment server-side (`readMoment`); an archived date redirects to its own page, and an unknown or unreleased one is not found. So no moment reaches the room before its release, and the room never shows an archived moment. Responses and the report link stay on the moment's page, linked from the panel. It works without WebGL and by keyboard.
- **Gates:** `art:check:rooms` counts the room like the others (CC0 sets and bytes); its one interactive node is the page, not a discovery.

### D92. Recorded room sound: CC0 beds, crossfades and panned one-shots (CP64)

- **Why (audit §4.5; audit Q5, CC0 only, approved with the audit):** the CP54 synth hummed the same way in every room. Each room, the stairwell, the roof and the moment room now have a recorded bed.
- **Sources:** seven OpenGameArt recordings, every one CC0 on its page: rain on a window, a ticking clock, radio static, wind, far traffic, a room hum and crickets. Each is listed with author and page in `docs/SOUND_LICENSES.md`. Freesound is not used, because it needs an account (audit Q5); Pixabay and Mixkit are not used because of their licences.
- **Build, no new dependency:** `art/scripts/fetch_sounds.py` (stdlib, generic User-Agent) fetches into `art/sounds/src/` (gitignored). `make_sounds.py` runs in Blender: its `aud` module decodes and filters, and numpy mixes, so no Python package is added.
  - Each bed loops for 16–30 s. The loop's seam is crossfaded over 1.5 s, the bed is levelled to -24 dBFS (peak ≤ 0.85), and the loop's first second is appended.
  - It is encoded as AAC (macOS `afconvert`, 48 kbit/s, mono, 32 kHz) into hashed files, 81–187 KB each, under `public/assets/sounds/`, listed in `src/features/sound/sounds.manifest.json`.
- **Playback (`beds.ts`):** an `AudioBufferSourceNode` loops from 0.5 s to 0.5 s + the loop length, so the encoder's priming silence at the file's start is never inside the loop. A decoded-seam correlation of 0.95–1.00 was measured for every bed.
  - The bed fades in over 1.8 s, and the one it replaces fades out over 1.2 s: a crossfade when you move between rooms.
  - A file is fetched only after the visitor turns sound on (e2e), and decoded once per page.
  - If it fails, the CP54 synth plays instead. One-shots stay synthesised.
- **Spatial:** a one-shot picked in the 3D room pans toward where it was tapped (`StereoPannerNode`, up to ±0.6); from a DOM button it is centred. Beds are ambient, not positioned. Full HRTF panning was judged too much for a quiet room.
- **Unchanged:** sound is off by default with no autoplay, the choice stays on this device, and every sound that carries meaning also has its words on screen.
