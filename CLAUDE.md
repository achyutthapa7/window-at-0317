# CLAUDE.md — The Window at 03:17

An immersive, explorable 3D building at night. Once per UTC day, at **03:17 UTC**, one window opens and reveals one curated, anonymous human moment. The whole world sees the same moment. **The building is a place:** visitors orbit it, enter rooms, inspect objects and discover connected fictional stories (`docs/07_IMMERSIVE_EXPLORATION_SPEC.md`, approved 2026-12-24). The daily moment is the central event, not the only experience.

## Read before working

1. `docs/CHECKPOINT.md`: where we are and the approved next step. **Start here every session.**
2. Product source of truth (do not edit without the owner's approval): `docs/README_CLAUDE.md`, `docs/01_…` to `docs/07_…`, and the PDF. **`07` wins where it conflicts with 01–06** (see its §12). Conflicts are flagged, never silently resolved.
3. Implementation docs: `docs/PROJECT_ARCHITECTURE.md`, `docs/PROJECT_STRUCTURE.md`, `docs/TECHNICAL_DECISIONS.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DESIGN_IMPLEMENTATION_GUIDE.md`, `docs/RISKS_AND_OPEN_QUESTIONS.md`.

## Product invariants (never change without explicit approval)

- One global release per UTC day at 03:17 UTC; one shared moment worldwide; no per-timezone releases.
- Release state comes from **server/DB time** and the release schedule. **Never** from the client clock.
- Unreleased content is never sent to the client (not in APIs, page data, OG images, prefetch or sitemaps).
- The current moment stays until the next release; earlier moments stay in the archive (windows in the building).
- Reading needs no account. No profiles, likes, followers, feeds, chat or leaderboards.
- Moments are reviewed before publication; responses are moderated; publication is never guaranteed.
- The original moment always dominates responses visually.
- Story text is semantic DOM, never canvas text. A non-WebGL fallback, reduced motion and sound off by default are mandatory.
- Editorial or fictional seed content is labeled as such. Never present it as real submissions. All room stories, notes and clues are fiction and labeled "Fiction".
- Discovery is not gamification: no points, badges, percentages, achievements or leaderboards. Progress is stored on the device only.
- Everything explorable must also be reachable without WebGL and by keyboard (DOM twins), including the 307 clue chain.
- No payment integration; do not assume Stripe.

## Architecture rules

- One Next.js app (App Router, TS strict). No microservices, separate API server, WebSockets, Redis, CMS or monorepo unless approved in `TECHNICAL_DECISIONS.md`.
- Boundaries: `src/server/**` is server-only (domain services + Drizzle); `src/scene/**` is client-only WebGL with no fetching or text; `src/shared/**` is pure; `src/ui/**` is design-system primitives only; `app/` stays thin.
- All 03:17/UTC math lives in `src/shared/time/cycle.ts`. Do not duplicate it anywhere.
- Public data leaves the server only through allow-listed DTO mappers (`server/*/dto.ts`).
- Every operator state change writes a `moderation_events` audit row in the same transaction.
- Styling: CSS Modules + tokens in `src/ui/tokens.css`. No second styling system.
- Animation: GSAP for scene and cinematic timelines; CSS for DOM micro-interactions. No other animation library.
- New dependency → justify it in `TECHNICAL_DECISIONS.md` first.
- Files stay focused (about 200 lines max); no god components; no weakening of types (`any`, `@ts-ignore`) to make things compile.

## 3D rules

- Follow the budgets, tiers and techniques in `DESIGN_IMPLEMENTATION_GUIDE.md`. Static lighting is baked; dynamic light only for the current window.
- Assets go through `art/scripts/optimize.mjs` (KTX2 + Meshopt, hashed names). Asset URLs come from `NEXT_PUBLIC_ASSET_BASE_URL`.
- GLB node names follow `docs/art/BUILDING_SPEC.md`. Never hard-code window positions.
- Camera: bounded exterior orbit, authored room standpoints with look-around, and guided GSAP transitions between modes (07 §2). **No free-fly** (WASD or pointer-lock), and never let the camera clip into geometry or lose the building.
- Rooms load on demand (one in memory at a time); world content lives in `content/world/**` as typed data, never hard-coded in scene components (07 §5).
- Avoid neon, heavy bloom, particle soup, glassmorphism and low-poly/toy looks. If real 3D assets are needed, say what must be made in Blender. Never fake it with CSS.
- Run the visual review checklist (guide §15) at every scene checkpoint.

## Workflow

- Work only on the approved checkpoint in `docs/CHECKPOINT.md`. Do not start the next one without approval. Do not implement future features early.
- Each checkpoint (~1.5–2 h): implement → run `lint`, `typecheck`, `test` (+ relevant `test:e2e`) → update `docs/CHECKPOINT.md` (work done, files changed and why, **actual** check results, issues, decisions, next step) → leave the project runnable.
- Never claim a test passed unless it was run. Never claim production readiness for unverified moderation, release reliability, accessibility or mobile performance.
- Integration tests use disposable databases only. No destructive operations against shared or production data.
- Undocumented architectural decisions are not allowed: record them in `TECHNICAL_DECISIONS.md` (or as a question in `RISKS_AND_OPEN_QUESTIONS.md`) and ask.
- Never commit secrets. Every env var is documented in `.env.example`.
- Commit or push only when asked.

## Must-test behaviors (whenever touched)

Same moment across timezones (Asia/Kathmandu, Europe/Berlin, America/Los_Angeles); same moment after refresh; transition exactly at the 03:16:59.999 → 03:17:00.000 boundary; a skewed client clock does not change the release; previous moment archived; no future leakage; submission, response and report validation and rate limits; moderation transitions + audit; reduced motion; WebGL disabled; keyboard-only; mobile viewport.

## Commands

- `npm run dev`: dev server (http://localhost:3000)
- `npm run build` / `npm start`: production build / serve it
- `npm run check`: lint + typecheck + Prettier check + unit tests. Run it before ending any checkpoint.
- `npm run test:e2e`: Playwright against a production build (desktop-chromium, mobile-chromium, mobile-webkit)
- Individually: `npm run lint`, `npm run typecheck` (runs `next typegen` first), `npm test`, `npm run format`

## Framework notes

- Next.js 16.5 with **Cache Components** enabled: rendering is dynamic unless explicitly cached. Read the version-matched docs in `node_modules/next/dist/docs/` before using an unfamiliar Next API (see the generated `AGENTS.md`).
- TypeScript is pinned to 6.0.x because `eslint-config-next` does not yet support 7.x (D19). Do not upgrade it independently.
