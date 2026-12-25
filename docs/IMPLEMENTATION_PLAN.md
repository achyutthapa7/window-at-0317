# Implementation Plan — The Window at 03:17

Status: **Proposed, awaiting approval.** Do not start CP01 until the owner approves this plan and answers (or defers) the blocking questions in `RISKS_AND_OPEN_QUESTIONS.md`.

Each checkpoint is about **1.5–2 hours** of focused work. It ends with the project runnable, with checks run and their real results recorded, and with `docs/CHECKPOINT.md` updated (`06 §7`).

## Ordering rationale

1. **Foundation first** (CP01), and only what everything else needs.
2. **Visual prototype next** (CP02–CP12). The scene is the most uncertain and most important part. If it cannot reach the quality bar on real devices, the rest of the product changes, so we find out before building forms and databases. The prototype is built **inside the real app structure** (`src/scene`, viewed at `/lab` and then `/`) with mock data. It is not a throwaway repository.
3. **Shell and reader** (CP13–CP15) connect the scene to real UI on mock data.
4. **Data and release** (CP16–CP21) make it true: the 03:17 UTC mechanism, the archive and sharing.
5. **Participation** (CP22–CP25), then **editorial operations** (CP26–CP29). Submissions are collected before the editor exists, which is safe because nothing is shown publicly without approval. The editor must exist before any public launch.
6. **Hardening and launch** (CP30–CP36).

**Gates** need explicit owner sign-off before work continues: **G1** after CP12 (prototype quality), **G2** after CP21 (release correctness), **G3** after CP35 (launch readiness).

Legend: **Obj** objective · **Tasks** · **Files** · **Deps** dependencies · **Accept** acceptance criteria · **Verify** tests and checks · **Outcome**.

---

## Stage 0 — Foundation

### CP01 — Project foundation and tooling
- **Obj:** a clean, strict, runnable Next.js app with the quality tooling in place and no product code.
- **Tasks:** create the Next.js app (App Router, TS strict, `src/`, alias `@/*`); ESLint + Prettier; Vitest + Testing Library; Playwright (chromium + webkit + mobile project); `.nvmrc` + `engines` (hosting LTS); `server-only` and `client-only` packages; `src/server/env.ts` with Zod and `.env.example`; `git init`, `.gitignore`, `.gitattributes` (LFS patterns for `art/`); README (setup, scripts); npm scripts `dev build lint typecheck test test:e2e`; record exact library versions.
- **Files:** `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.env.example`, `src/server/env.ts`, `src/app/layout.tsx`, `src/app/(experience)/page.tsx` (a minimal blank dark page, not a placeholder product UI), `README.md`, `tests/e2e/smoke.spec.ts`.
- **Deps:** plan approved.
- **Accept:** `dev`, `build`, `lint`, `typecheck` and `test` all succeed. The Playwright smoke test loads `/`. No unused dependencies.
- **Verify:** run every script and record the output in CHECKPOINT.md.
- **Outcome:** a foundation to build on.

## Stage 1 — Visual prototype (de-risking)

### CP02 — Art direction and building spec
- **Obj:** fix *what* we are building before modeling.
- **Tasks:** reference board (real buildings at night, CC-licensed or links only); write `docs/art/BUILDING_SPEC.md` (architecture style, floors × bays, dimensions, slot naming, never-story slots, materials list, palette values, camera shots with framing sketches, asset budgets from the guide §6); pick CC0 texture sources and record licenses; confirm Blender is installed (Q12).
- **Files:** `docs/art/BUILDING_SPEC.md`, `docs/art/REFERENCES.md`, `art/textures/LICENSES.md`.
- **Deps:** CP01; owner input on architecture style (Q14).
- **Accept:** the owner approves the spec, including the slot count and archive capacity implications.
- **Verify:** owner review.
- **Outcome:** an unambiguous modeling brief.

### CP03 — Blender blockout and modular kit (scripted)
- **Obj:** believable proportions and a reproducible building.
- **Tasks:** `art/scripts/build_building.py` (bpy) generating the kit (bay, recess, frame, sill, balcony, cornice, roof elements) and assembling it per spec with correct node names; a headless export script; first GLB into `public/assets/models/`; `/lab` route (dev-only) with an R3F Canvas, a temporary neutral light and a fixed `establishing` camera.
- **Files:** `art/blender/building.blend`, `art/scripts/build_building.py`, `art/scripts/export_glb.py`, `src/app/lab/page.tsx`, `src/scene/SceneRoot.tsx`, `src/scene/building/Building.tsx`, `src/scene/assets.ts`.
- **Deps:** CP02; Blender available.
- **Accept:** the building is regenerable with one command; proportions read as a residential block at the establishing shot; node names match the spec.
- **Verify:** run the script headless (`blender -b -P`); screenshot from `/lab`; node-name check script.
- **Outcome:** a correct massing in the browser.

### CP04 — Materials, textures and optimization pipeline
- **Obj:** non-plastic materials and a repeatable compression pipeline.
- **Tasks:** UV and trim sheets; PBR sets for brick, concrete, painted metal, wood frame and glass base; grime and streak variation (vertex color / masks); `art/scripts/optimize.mjs` using gltf-transform (KTX2 UASTC/ETC1S, Meshopt, dedupe, prune, content-hash names); KTX2/Meshopt loaders wired in `useGLTF`.
- **Files:** `art/scripts/optimize.mjs`, updated `building.blend`, `src/scene/building/Building.tsx`, `src/scene/assets.ts`.
- **Deps:** CP03.
- **Accept:** materials read distinctly under neutral light; GLB + textures within the high-tier budget; the pipeline is one command.
- **Verify:** payload size report; `/lab` screenshots; GPU memory via Spector.js or `renderer.info`.
- **Outcome:** a textured, optimized building.

### CP05 — Night lighting and baked lightmaps
- **Obj:** the "warm inside, cool outside" look at near-zero runtime cost.
- **Tasks:** UV2 lightmap unwrap; Cycles bake (AO + sky + warm window spill); export lightmaps as KTX2; apply via `lightMap` in Three.js; night sky fill; tone mapping and exposure look-dev with a histogram helper in `/lab`.
- **Files:** `art/scripts/bake_lightmaps.py`, `src/scene/building/Building.tsx`, `src/scene/environment/Sky.tsx`, `src/app/lab/*` (tuning panel, dev-only).
- **Deps:** CP04.
- **Accept:** the facade is dark but readable; window spill is visible on sills and balconies; no real-time shadows needed for the facade.
- **Verify:** before/after screenshots; frame time unchanged within ±10%.
- **Outcome:** the scene starts to "feel like a place".

### CP06 — Windows: glass, interior mapping and slot states
- **Obj:** windows with depth and a per-slot visual state system.
- **Tasks:** render a small interior cubemap atlas in Blender (6–10 rooms); interior-mapping material; glass reflection + Fresnel; instanced attributes for room id, curtain, light temperature and `state`; `windowSlots.ts` generated from node names; mock slot-state data.
- **Files:** `src/scene/materials/interiorMapping.ts`, `src/scene/materials/glass.ts`, `src/scene/building/Windows.tsx`, `src/scene/building/windowSlots.ts`, `art/scripts/render_interiors.py`, `public/assets/textures/interiors.ktx2`.
- **Deps:** CP05.
- **Accept:** windows show parallax depth from moving viewpoints; states `dark / inhabited / archived / current` are distinguishable but restrained; draw calls within budget.
- **Verify:** `/lab` slot-state toggles; `renderer.info` draw calls; unit test for the slot-map generator.
- **Outcome:** a living facade.

### CP07 — Environment and atmosphere
- **Obj:** supporting context that never competes.
- **Tasks:** sky gradient + slow clouds; distant city silhouette cards; street and ground with a damp-asphalt material; height fog; optional rain (high tier); tier-gated post (tone mapping, vignette, grain, emissive-threshold bloom).
- **Files:** `src/scene/environment/{City,Ground,Atmosphere}.tsx`, `src/scene/post/Effects.tsx`, `art/blender/city.blend`.
- **Deps:** CP06.
- **Accept:** passes guide §15 items 1, 3 and 5; adding the environment costs ≤ 25% frame time.
- **Verify:** screenshots with and without each element; FPS measurements.
- **Outcome:** a complete night scene.

### CP08 — Hero window and hero room
- **Obj:** the physical window that opens, and the room behind it.
- **Tasks:** model the hero room (fits any bay) with baked lighting; hero window rig (hinge pivot, sash/casement, curtain shape keys); place it behind a mock current slot; dynamic warm light + facade spill card; `dormant → expectant → current → open` light states.
- **Files:** `art/blender/hero-room.blend`, `src/scene/building/HeroWindow.tsx`, `src/scene/building/HeroRoom.tsx`, `src/scene/materials/windowLight.ts`.
- **Deps:** CP06.
- **Accept:** the current window is findable within 3 s without looking like a button (guide §15.2, tested with at least 2 people); the room reads as real at the `window:<slot>` shot.
- **Verify:** hallway test notes; screenshots at three distances.
- **Outcome:** the focal point exists.

### CP09 — Camera rig and the opening timeline
- **Obj:** the cinematic interaction end-to-end on mock data.
- **Tasks:** `CameraRig` (shots, idle drift, clamped parallax); `shots.ts` (desktop set); GSAP `approachWindow`, `openWindow` and `returnToBuilding` timelines (interruptible and reversible); hit proxies + hover/focus; reduced-motion variants; a temporary reader stub (plain DOM) to verify the hand-off timing.
- **Files:** `src/scene/camera/{CameraRig.tsx,shots.ts}`, `src/scene/timelines/*.ts`, `src/scene/interaction/WindowPicking.tsx`.
- **Deps:** CP07, CP08.
- **Accept:** select → approach → open → reader hand-off → return works smoothly; a fast "back" mid-approach reverses cleanly; reduced motion uses cross-fades only; no free-fly camera.
- **Verify:** screen recording; Playwright test that clicks the hit proxy (via a test hook) and asserts the state sequence; `reducedMotion: 'reduce'` run.
- **Outcome:** the core moment of the product works.

### CP10 — Quality tiers and the mobile composition
- **Obj:** the right experience on every device class.
- **Tasks:** `detectTier.ts` (WebGL2, detect-gpu, deviceMemory, viewport); `PerformanceGuard` (step-down only); low-tier GLB variant (merged, 1K lightmap); portrait shot set; touch targets ≥ 44 px; `frameloop="demand"` while reading; measure on real devices.
- **Files:** `src/scene/quality/{detectTier.ts,PerformanceGuard.tsx}`, `src/scene/camera/shots.ts` (mobile), `public/assets/models/building.low.glb`.
- **Deps:** CP09.
- **Accept:** targets from guide §6 are met or deviations are documented with numbers on named devices (at least one mid-range Android phone and one iPhone; Q15).
- **Verify:** FPS and payload table in CHECKPOINT.md; Playwright mobile viewport screenshots.
- **Outcome:** performance is known, not hoped for.

### CP11 — Poster, loading and non-WebGL fallback
- **Obj:** first paint is beautiful and the site works without WebGL.
- **Tasks:** render posters (desktop + mobile) from the exact establishing shot; AVIF/WebP; `Poster.tsx` and `ExperienceShell` cross-fade (pixel-aligned with the canvas); static tier with a DOM focal hotspot; WebGL context-loss handling; loading copy.
- **Files:** `src/experience/{ExperienceShell.tsx,Poster.tsx}`, `public/assets/posters/*`, `art/scripts/render_posters.py`.
- **Deps:** CP10.
- **Accept:** poster visible on first paint (LCP element); the poster → scene transition has no visible jump; with WebGL disabled, the site is navigable and the current window is selectable.
- **Verify:** Playwright with `--disable-webgl` / `--use-gl=disabled`; Lighthouse LCP on `/`.
- **Outcome:** a resilient arrival.

### CP12 — Prototype review and polish pass → **Gate G1**
- **Obj:** an honest quality assessment before building the platform.
- **Tasks:** run the guide §15 checklist; fix the top issues found; write a short prototype report (screenshots, recordings, FPS and payload table, what Blender work remains); list deviations from `02`.
- **Files:** `docs/art/PROTOTYPE_REVIEW.md`, scene fixes.
- **Deps:** CP11.
- **Accept:** **owner signs off** on the visual direction and performance, or requests a specific polish checkpoint.
- **Verify:** owner review of `/` on desktop and phone.
- **Outcome:** confidence that the experience is achievable.

## Stage 2 — Shell, design system and reader

### CP13 — Design system and tokens
- **Obj:** the editorial visual language for all DOM UI.
- **Tasks:** `tokens.css` (color, type scale, spacing, motion, focus); fonts via `next/font` (finalize D17/Q13); primitives: Button, IconButton, TextLink, TextArea, Dialog (focus trap, Escape), VisuallyHidden, LiveRegion; contrast verification; a dev-only `/lab/ui` page.
- **Files:** `src/ui/**`, `src/app/globals.css`, `src/app/lab/ui/page.tsx`.
- **Deps:** CP01 (can run in parallel with Stage 1 if needed).
- **Accept:** all primitives are keyboard-operable with visible focus; text tokens meet AA on their surfaces.
- **Verify:** unit tests for Dialog focus management; axe on `/lab/ui`.
- **Outcome:** consistent, accessible building blocks.

### CP14 — Experience shell, state machine and route sync
- **Obj:** one persistent scene driven by URLs.
- **Tasks:** `(experience)/layout.tsx` mounting `ExperienceShell`; `machine.ts` (pure transition table) + `store.ts`; `useRouteSync`; minimal `Chrome` (home, archive, leave, about, sound placeholder state, simple-mode toggle); canonical time display component (mock `nextReleaseAt`); stub routes `/archive`, `/leave`, `/about` with their scene shots.
- **Files:** `src/experience/{machine.ts,store.ts,useRouteSync.ts,Chrome.tsx}`, `src/app/(experience)/**`.
- **Deps:** CP12, CP13.
- **Accept:** navigating between routes never remounts the canvas; back/forward drive the correct shots; illegal transitions are ignored.
- **Verify:** unit tests for `machine.ts` (every transition); Playwright navigation test asserting a single canvas instance.
- **Outcome:** the building *is* the navigation.

### CP15 — Moment reader (mock data)
- **Obj:** the calm, focused reading experience.
- **Tasks:** `MomentReader` (title, meta, body, "Today's window" / "From the archive", source label for editorial/fiction, back control); `/m/[cycleDate]` server-rendered from a mock provider; the reader as the scene hand-off target; focus moves to the heading on open and returns to the trigger on close; mobile reading layout; `UnavailableMoment` state; evaluate the body typeface (D17).
- **Files:** `src/features/reader/*`, `src/app/(experience)/m/[cycleDate]/page.tsx`.
- **Deps:** CP14.
- **Accept:** a deep link shows the story with JS disabled; comfortable reading at 360 px width; the story is never over busy geometry.
- **Verify:** Playwright with JS disabled; axe; screenshots at 360/768/1440 widths.
- **Outcome:** the story is the hero.

## Stage 3 — Data, release and archive

### CP16 — Database foundation
- **Obj:** the schema and a migration workflow.
- **Tasks:** `docker-compose.yml` (Postgres); Drizzle config and client; schema for `moments`, `releases` (generated `release_at`, partial unique index), `responses`, `reports`, `moderation_events`, `rate_limits`; first migration; `seed.ts` with clearly labeled fixture or "opening collection" content (never presented as real submissions, `04 §9`); test DB helpers.
- **Files:** `docker-compose.yml`, `drizzle.config.ts`, `src/server/db/**`, `tests/fixtures/db.ts`.
- **Deps:** CP01.
- **Accept:** migrate and seed from scratch in one command; constraints reject a second active release for one cycle.
- **Verify:** integration tests for the constraints against a disposable DB.
- **Outcome:** durable, constrained storage.

### CP17 — Release time core and release service
- **Obj:** the 03:17 UTC rule, correct by construction.
- **Tasks:** `shared/time/cycle.ts` (`cycleDateAt`, `releaseInstantFor`, `nextReleaseAfter`, `isReleased`); exhaustive unit tests (03:16:59.999 vs 03:17:00.000, month and year ends, leap day, arbitrary client timezones, no DST influence); `server/release/service.ts` (`getCurrentRelease`, `getReleaseByDate`, `getArchive`) using DB `now()`; `PublicMoment` DTO mapper with allow-listed fields.
- **Files:** `src/shared/time/cycle.ts(+test)`, `src/server/release/service.ts`, `src/server/moments/dto.ts(+test)`, `tests/integration/release.test.ts`.
- **Deps:** CP16.
- **Accept:** a future-scheduled release is never returned by any public function; withdrawn releases are skipped; the holding state is returned when nothing is released for the current cycle.
- **Verify:** unit + integration tests with controlled DB time (set via a test-only `now` override at the service boundary).
- **Outcome:** a trustworthy release core.

### CP18 — Release API, caching and real data wiring
- **Obj:** the real current moment on `/` and `/m/[date]`.
- **Tasks:** `GET /api/release/current` (`serverNow`, `nextReleaseAt`, state, moment DTO); `Cache-Control` clamp to the boundary; wire the home and reader pages to the services; 404 for unreleased or unknown dates (same response for both); cache tags for archived pages; feed slot states to the scene store.
- **Files:** `src/app/api/release/current/route.ts`, `src/app/(experience)/page.tsx`, `src/app/(experience)/m/[cycleDate]/page.tsx`.
- **Deps:** CP15, CP17.
- **Accept:** refresh gives the same moment; Playwright in Asia/Kathmandu, Europe/Berlin and America/Los_Angeles timezones shows the same moment; a future date returns 404 with no existence leak.
- **Verify:** e2e timezone spec; header assertions on the TTL clamp; DTO contract test (no internal fields).
- **Outcome:** the global moment is real.

### CP19 — Live release transition and countdown
- **Obj:** visitors present at 03:17 experience the opening.
- **Tasks:** clock-offset hook; `Countdown` (UTC canonical + labelled local equivalent); `useReleaseWatcher` (fire at the boundary + jitter, refetch, accept only a server-confirmed new cycle, backoff, `visibilitychange`); `releaseSequence` timeline; idle-only camera move; `ReleaseAnnouncer` (aria-live + DOM notice for readers); retry state when release data fails (`03 §13`).
- **Files:** `src/features/release/*`, `src/scene/timelines/releaseSequence.ts`.
- **Deps:** CP18.
- **Accept:** with `page.clock` set to 03:16:50 UTC, the transition happens after the boundary only when the server reports the new cycle; with a skewed client clock (±10 min), the visible release still follows the server; a reader is never pulled away.
- **Verify:** Playwright clock specs (server time controlled via the test override); unit tests for the watcher's decision logic.
- **Outcome:** a shared ritual moment.

### CP20 — The archive in the building
- **Obj:** history explorable as windows.
- **Tasks:** `getArchive` (cycleDate, slot, short preview only); archive slot states in the scene; `archive-wide` shot + floor-band stepping on mobile; select an archived window → `/m/[date]` (archived styling); `ArchiveIndex` DOM twin (chronological, keyboard; focus highlights the window), also used by the static tier; empty-archive state.
- **Files:** `src/features/archive/ArchiveIndex.tsx`, `src/app/(experience)/archive/page.tsx`, scene slot-state wiring.
- **Deps:** CP18.
- **Accept:** archived windows are distinct from current; no labels on the facade; the full archive is usable by keyboard and without WebGL.
- **Verify:** e2e archive flow (Flow G) in 3D and fallback modes; axe.
- **Outcome:** the building remembers.

### CP21 — Share links and metadata → **Gate G2**
- **Obj:** exact, safe sharing.
- **Tasks:** canonical URLs; per-moment OG image (title, date, poster crop; no private data); `generateMetadata`; current vs archived state on the shared page; G2 review of release correctness (a demo of all release specs).
- **Files:** `src/app/(experience)/m/[cycleDate]/opengraph-image.tsx`, metadata in pages.
- **Deps:** CP19, CP20.
- **Accept:** the shared link opens the exact moment; the OG output contains only public fields; **owner signs off on release behavior.**
- **Verify:** OG snapshot tests; manual preview check.
- **Outcome:** the release model is proven.

## Stage 4 — Participation

### CP22 — Abuse-prevention foundation
- **Obj:** safe anonymous input infrastructure.
- **Tasks:** rotating-salt HMAC hashing; Postgres rate limiter; Turnstile server verification (test keys in dev); honeypot; Zod schemas for submission, response and report (lengths per Q7; control characters; link limits); a consistent action result shape (`{ ok } | { error: code, fieldErrors }`).
- **Files:** `src/server/abuse/*`, `src/shared/schemas/*`.
- **Deps:** CP16.
- **Accept:** limits enforce per hash per window; no raw IP is persisted anywhere.
- **Verify:** unit + integration tests; grep and assertion that the schema has no IP column.
- **Outcome:** reusable protection.

### CP23 — Leave a moment (submission + receipt)
- **Obj:** a quiet, honest submission flow.
- **Tasks:** `/leave` composer (one field, live length guidance, guidance on not including personal details); versioned consent notice (`04 §7`); `submitMoment` action; confirmation with receipt code shown once ("a dim window joins the building's future", with a scene cue); `/leave/receipt` to check status, read an edit request, resubmit or withdraw before publication.
- **Files:** `src/features/submission/*`, `src/app/(experience)/leave/**`, `src/server/moments/service.ts`.
- **Deps:** CP22, CP13.
- **Accept:** Flow F (`03 §9`) is fully satisfied; withdrawal blocked after publication with a clear explanation.
- **Verify:** e2e submission + withdrawal; validation error states; rate-limit e2e.
- **Outcome:** visitors can leave a moment.

### CP24 — Responses
- **Obj:** responses that stay subordinate to the story.
- **Tasks:** `ResponseList` (3 initially, "Reveal another", intentional empty state); paginated API; `ResponseComposer` with pre-moderation notice; `submitResponse` action; response availability rule for archived moments (Q5).
- **Files:** `src/features/responses/*`, `src/app/api/moments/[cycleDate]/responses/route.ts`, `src/server/responses/*`.
- **Deps:** CP15, CP22.
- **Accept:** Flow E rules (`03 §8`) hold: no avatars or counts, progressive reveal, the story remains visually dominant on mobile.
- **Verify:** e2e respond flow; component tests for reveal behavior; DTO contract test.
- **Outcome:** a thoughtful response layer.

### CP25 — Reporting
- **Obj:** any visitor can flag content quickly.
- **Tasks:** `ReportDialog` (reasons: privacy violation, harmful, illegal, other + optional note); report actions on the moment and each response; rate limit; calm confirmation.
- **Files:** `src/features/reports/*`, `src/server/reports/service.ts`.
- **Deps:** CP24.
- **Accept:** a report takes ≤ 3 interactions, is keyboard accessible and exposes nothing publicly.
- **Verify:** e2e report flow; axe on the dialog.
- **Outcome:** the community can protect itself.

## Stage 5 — Editorial operations

### CP26 — Operator authentication
- **Obj:** secure, audited operator access.
- **Tasks:** Better Auth (magic link or GitHub; Q16) with the Drizzle adapter; operator allow-list; `/editor` layout gate + middleware; `requireOperator()` in every editor action; sign-in and sign-out.
- **Files:** `src/server/auth/*`, `src/app/api/auth/[...all]/route.ts`, `src/app/editor/layout.tsx`, `middleware.ts`.
- **Deps:** CP16.
- **Accept:** non-allow-listed identities are rejected; editor actions fail without a session even if called directly.
- **Verify:** integration tests for `requireOperator`; e2e unauthorized access attempts.
- **Outcome:** a protected back office.

### CP27 — Moderation queues and audit
- **Obj:** review every submission, response and report.
- **Tasks:** transitions table (allowed status changes); submission review (approve, reject, hold, request changes with note, light edit preserving `original_body`, mark reserve, source label); response queue; report queue (action/dismiss → remove target); audit events in the same transaction; audit log view.
- **Files:** `src/server/moderation/*`, `src/app/editor/{submissions,responses,reports,audit}/**`, `src/features/editor/*`.
- **Deps:** CP23–CP26.
- **Accept:** every decision in `04 §4` is possible; every action leaves an audit row with its actor; private fields are never visible on public pages.
- **Verify:** integration tests per transition (allowed and forbidden); e2e moderation happy path.
- **Outcome:** an editorial workflow.

### CP28 — Scheduling, reserve and emergency takedown
- **Obj:** editors control what opens and when.
- **Tasks:** schedule calendar (next 30 cycles, gaps highlighted); assign an approved moment to a cycle (window-slot assignment per Q4); replace a scheduled moment before release; reserve queue ordering; emergency takedown of current or archived moments (withdraw + optional replacement + cache purge, in one transaction); holding-state preview.
- **Files:** `src/server/release/service.ts` (schedule/replace/takedown), `src/app/editor/schedule/**`.
- **Deps:** CP27.
- **Accept:** cannot schedule unapproved or removed moments; a takedown of the current moment updates public pages within cache TTL ≤ 60 s; audit complete.
- **Verify:** integration tests for takedown + replacement atomicity; e2e takedown flow.
- **Outcome:** a safe, controllable release pipeline.

### CP29 — Release guard job and alerts
- **Obj:** releases never silently fail.
- **Tasks:** `POST /api/cron/release-guard` (secret header); check the next 7 cycles; auto-fill the next cycle from the reserve within 6 h; post-release self-check; prune expired hashes and rate-limit rows; alerting (email or webhook; Q17); `GET /api/health`; cron configuration.
- **Files:** `src/server/release/guard.ts(+test)`, `src/app/api/cron/release-guard/route.ts`, `src/app/api/health/route.ts`, hosting cron configuration.
- **Deps:** CP28.
- **Accept:** idempotent (two runs produce the same result); a missing run causes no wrong state; an empty schedule + empty reserve produces the holding state and an alert.
- **Verify:** integration tests for each guard branch; manual invocation locally.
- **Outcome:** an operationally reliable daily release.

## Stage 6 — Hardening and launch

### CP30 — Sound
- **Obj:** optional restrained ambience.
- **Tasks:** source or record ambience (licensed); loops encoded; `features/sound` player (Web Audio, fades, off by default, persisted toggle, starts only after a user gesture); latch sound on opening; room tone in the reader.
- **Files:** `src/features/sound/*`, `public/assets/audio/*`, `art/audio/LICENSES.md`.
- **Deps:** CP14.
- **Accept:** silent by default; the toggle is persistent and obvious; no autoplay warnings.
- **Verify:** e2e toggle persistence; manual listen test.
- **Outcome:** atmosphere for those who want it.

### CP31 — Accessibility pass
- **Obj:** everything usable by keyboard, screen readers, reduced motion and no WebGL.
- **Tasks:** axe across all routes; manual keyboard walkthrough of flows A–G; VoiceOver (macOS and iOS) pass; reduced-motion and simple-mode audit; color-only signals; fix issues found.
- **Files:** fixes across `features/` and `ui/`; `tests/e2e/a11y.spec.ts`.
- **Deps:** CP25, CP20.
- **Accept:** zero serious or critical axe violations; all flows completed by keyboard and with VoiceOver.
- **Verify:** recorded results in CHECKPOINT.md.
- **Outcome:** inclusive by default.

### CP32 — Performance pass
- **Obj:** fast first content and a stable frame rate.
- **Tasks:** bundle analysis (the scene chunk isolated from the first load); asset budget audit; Lighthouse on `/` and `/m/*` (mobile); real-device FPS re-check; texture and draw-call reductions if needed.
- **Files:** targeted fixes; `docs/art/PERFORMANCE.md` (measurements).
- **Deps:** CP31.
- **Accept:** budgets from guide §6 met or deviations documented; the first-load JS excluding the scene chunk is small (target set at CP32 from measurements).
- **Verify:** Lighthouse reports; device FPS table.
- **Outcome:** a fast immersive site.

### CP33 — Observability and privacy-safe analytics
- **Obj:** see failures and aggregate engagement without surveillance.
- **Tasks:** Sentry (client + server, text scrubbing, WebGL context-loss events, release-guard failures); cookieless analytics events (no free text); scene tier and FPS-bucket beacons; external uptime monitor around 03:17 UTC.
- **Files:** `sentry.*.config.ts`, `src/lib/analytics.ts`, instrumentation.
- **Deps:** CP29.
- **Accept:** a test error appears in Sentry without story text; analytics payloads contain no user text.
- **Verify:** inspect captured payloads.
- **Outcome:** an observable product.

### CP34 — Editorial pages and policy texts
- **Obj:** honest explanations of the product, privacy and rules.
- **Tasks:** draft "How it works" / About (global 03:17 UTC explained), privacy policy (retention, hashing, deletion, anonymity limits), community guidelines (`04 §2`), final consent text v1, a label for the "opening collection". **Drafts require owner review; the legal text needs qualified review** (Q18).
- **Files:** `src/app/(experience)/about/page.tsx`, `src/app/(pages)/{privacy,guidelines}/page.tsx`, consent constants.
- **Deps:** CP23.
- **Accept:** texts are approved by the owner.
- **Verify:** owner review.
- **Outcome:** transparent policies.

### CP35 — Deployment and staging release dry run → **Gate G3**
- **Obj:** production-ready infrastructure with a proven release.
- **Tasks:** Vercel project; Neon production + preview branching; R2 bucket + CDN domain + asset upload script; env configuration (`docs/ops/ENVIRONMENT.md`); cron configuration; domain + TLS; backups and a restore test; **staging dry run across a real 03:17 UTC boundary** (with a scheduled fixture and two real devices in different timezones); write `RELEASE_RUNBOOK.md` and `TAKEDOWN.md`.
- **Files:** `docs/ops/*`, `art/scripts/upload_assets.mjs`, hosting configuration.
- **Deps:** CP29, CP32, CP33.
- **Accept:** the dry run releases correctly on both devices within about 30 s of 03:17:00 UTC; restore tested; **owner signs off.**
- **Verify:** timestamped dry-run log in CHECKPOINT.md.
- **Outcome:** ready to launch.

### CP36 — Launch readiness and final report
- **Obj:** a verified MVP and an honest report.
- **Tasks:** full e2e regression on preview; acceptance checklist (`01 §9`, `PDF §15`) with evidence per item; seed the reserve queue (at least 7 approved moments); final report per `06 §10`.
- **Files:** `docs/CHECKPOINT.md`, `README.md`.
- **Deps:** CP35, CP34.
- **Accept:** every acceptance item has evidence or is explicitly listed as deferred; no claim of production readiness for anything unverified.
- **Verify:** regression results recorded.
- **Outcome:** launch decision with full information.

---

## Effort summary

36 checkpoints ≈ **54–72 focused hours**. The visual prototype (CP02–CP12) is about 30% of that and carries the most variance. Blender iteration and art-direction feedback loops can add 2–4 polish checkpoints. Owner reviews at G1–G3 and policy-text review are outside this estimate.

## Parallelizable work (if more than one person)

CP13 (design system) can run alongside Stage 1. CP16 and CP17 (database and release core) can run alongside CP09–CP12. Asset authoring in Blender by a 3D artist can replace the scripted approach in CP03–CP08 without changing the code structure, as long as the node naming in `BUILDING_SPEC.md` is followed.


---

## Stage 5b — Immersive exploration (approved direction 2026-12-24; spec: `docs/07_IMMERSIVE_EXPLORATION_SPEC.md`)

Runs after the G1 review, before launch hardening (CP35–CP36). It ends at **Gate G1b**. Each checkpoint follows the 06 §7 routine (checks, docs, one commit).

- **CP37 — Complete building, all sides.** Blender: facades C (rear, courtyard, balconies, fire escape) and D (party wall), roof (parapet, motor room, tanks, rooftop door), entrance (mailboxes, buzzer panel), courtyard, neighbour rebuild; new lightmap groups; slots for C/D. *Accept:* 8-angle screenshots, node checks, guide budgets. *Verify:* `art:check`, lab screenshots, payload.
- **CP38 — ExploreRig: overview + bounded orbit.** `camera/orbitMath.ts` (pure clamps: 360° yaw, pitch 2–55°, radius 14–90 m, per-face radius clamp, height ≥ 1.2 m), damping, drag/pinch/keys, reset, first-use hint; the stage receives pointer input in explore mode (resolves Q-CP20). *Accept:* the camera never clips or loses the building; the arrival hands over control within 2 s. *Verify:* unit tests for the clamps; e2e drag, wheel, keys and reset.
- **CP39 — Interior framework + room 602.** `/room/[slug]`, `RoomHost` (on-demand GLB + lightmap, one room in memory), standpoints with look-around (yaw ±70°, pitch ±35°), enter/exit flights, Exit/Escape/back. *Accept:* enter and exit are smooth with reduced-motion fades; the exterior is paused inside. *Verify:* e2e enter/exit/back; memory and draw-call checks.
- **CP40 — Discovery engine + notebook.** `src/world/` (pure conditions and effects, progress in `localStorage`), `content/world/` typed data, the Notebook dialog, DOM "things here" twins, room 602 content. *Accept:* no scores or badges; full keyboard parity. *Verify:* engine unit tests (every condition and effect); e2e find → notebook → reload persists.
- **CP41 — Rooms 404 + 811.** *Verify:* §15 checklist per room; discoveries e2e.
- **CP42 — Rooms 203 + 905** (safelight, radio dial and the :17 broadcast).
- **CP43 — Stairwell, floor picker, rooftop.**
- **CP44 — Apartment 307 + clue chain.** *Verify:* e2e completes the chain both with WebGL and in simple view.
- **CP45 — Life and atmosphere** (curtains, fan, clock, silhouettes, rain, fog; tier gates; reduced-motion freeze).
- **CP46 — Daily-release world echoes** (deterministic from the public cycle date; `afterRelease` discoveries; leakage tests).
- **CP47 — Mobile exploration pass** (touch tuning, portrait framing, low variants, real devices, Q15).
- **CP48 — Performance and accessibility pass → Gate G1b** (owner review). Done 2026-12-24; review notes in `docs/art/G1B_REVIEW.md`.
- **CP30 (extended) — Sound:** exterior and room beds, discovery one-shots. Needs licensed or CC0 audio.

---

## Stage 5c — Real rooms (owner's brief 2026-12-25: `docs/08_REAL_ROOMS_BRIEF.md`)

Audit and full plan: `docs/ROOMS_AUDIT_AND_PLAN.md`. Each checkpoint follows the 06 §7 routine and is pushed to main.

- **CP49 — Audit and plan** (brief checkpoint 1). Done 2026-12-25.
- **CP50 — Exterior to interior** (2): pickable room windows with hover, the directory highlights windows, the fly-through entry and exit, the minimal room UI. Done 2026-12-25.
- **CP51 — The reference room** (3): 602 rebuilt with the new furniture kit, cloth, the albedo atlas, inspect and zoom (D83). The window backdrop moved to CP55. Done 2026-12-25.
- **CP52 — Rooms 404 and 811** (4). Done 2026-12-25.
- **CP53 — Rooms 203 and 905** (4). Done 2026-12-25.
- **CP54 — Discovery system** (5): `open`, `listen`, `locked`, `visited`; the deepened 307 chain; the recurring symbol; rooms explored; synthesised sound; 307 rebuilt (D84). Done 2026-12-25.
- **CP55 — Atmosphere and polish** (6), including the stairwell and the roof (D85). Done 2026-12-25.
- **CP56 — Final QA** (7): the brief's 16 acceptance criteria with evidence. Done 2026-12-25 (D86).


## Stage 5d — Windows into real rooms (owner's master brief 2026-12-25: `docs/09_MASTER_BRIEF.md`)

Audit and plan: `docs/AUDIT.md` (approved 2026-12-25, D87). Each checkpoint follows the 06 §7 routine and is pushed.

- **CP57 — Audit** (brief checkpoint 1). Done 2026-12-25.
- **CP58 — Window interaction** (2): the window registry, tiers A/B/C, every window responds, the featured-window treatment, entry and exit tested on several windows. Done 2026-12-25 (D88).
- **CP59 — The sleepless bedroom, 602** (3): sourced + modelled assets, PBR texture sets, realtime lamps, the real outside view, its sound. Gate: owner sign-off on captures (waived 2026-12-25). ✅ Done (D89): 8 CC0 models with their own PBR sets, a realtime key, a low-tier model and quality gates; the building-behind-the-window approach was tried and rejected (D89); its sound moves to CP64.
- **CP60–CP61 — The remaining rooms** (4): 404, 811, 203, 905, 307 to the same bar, and a small Blender dressing set behind each glimpse window's glass (D88 known gap). CP60 ✅ 404 and 811 (7 CC0 sets each, 811's typewriter modelled); CP61: 203, 905, 307 and the glimpse sets. CP61 ✅ 203, 905 and 307 (6–7 CC0 sets each) and the 12 glimpse sets, one GLB each (D90).
- **CP62 — Discoveries** (5): interactions, clues and 307 reworked against the new assets. ✅ Done: three CC0 pieces became things to inspect, texts checked against the rooms, the 3D chain test made robust.
- **CP63 — Daily experience** (6): the moment room and the moment as an object. ✅ Done (D91): one room behind whichever window is current, at `/m/<date>/inside`, with today's moment as a page on its table, unfolded in the DOM.
- **CP64 — Sound and polish** (7): CC0 recordings, crossfades, spatial audio, mobile and transitions. ✅ Done (D92): recorded CC0 beds per room with crossfades, panned one-shots, files fetched only once sound is on; manual listening is still owed by the owner.
- **CP65 — Final QA** (8). ✅ Done: every gate on one tree; full e2e 375 passed, 87 skipped, 0 failed; the texture-memory script corrected (low tier 55.7 MB worst case of 64).
