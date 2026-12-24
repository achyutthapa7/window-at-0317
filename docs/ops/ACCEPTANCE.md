# MVP acceptance checklist (draft for CP36)

Status: **draft, written before launch hardening.** CP36 re-runs everything on the preview deployment and fills in the last column there. Until then, the evidence is the local test suites (`npm run check`, `npm run test:integration`, `npm run test:e2e`), run on 2026-12-24 (results in `CHECKPOINT.md`). Nothing here is a claim about production.

Sources: `01_PRODUCT_REQUIREMENTS.md` §9 and the product requirements PDF §15.

| # | Criterion | Evidence today (local) | Still needed |
|---|---|---|---|
| 1 | The same daily moment worldwide during one UTC cycle (Nepal, Europe, the Americas) | e2e `release.spec`: "shows the same current window and never the unreleased one" in Asia/Kathmandu, Europe/Berlin and America/Los_Angeles; integration `release.test`: "is identical for the same instant regardless of how it was expressed" | Staging dry run on two real devices in different time zones (CP35) |
| 2 | The release happens at 03:17 UTC, not at each visitor's local 03:17 | integration: "one millisecond before 03:17 the previous moment is current…", "at exactly 03:17:00.000 UTC the new moment becomes current"; e2e `release-transition.spec`: "a client clock pushed past 03:17 cannot open the next window", "local equivalent of 03:17 UTC is 09:02" (Kathmandu) | The staging dry run across a real 03:17 UTC (CP35) |
| 3 | Refresh does not change the current moment | e2e `release.spec`: "refresh keeps the same moment, and the reader shows it fully" | — |
| 4 | Local time zones never create separate releases | as #1 and #2; the only time constants live in `src/shared/time/cycle.ts` | — |
| 5 | The previous moment becomes archived without disappearing; the archive stays accessible | integration: "lists only released cycles before the current one, newest first"; e2e `archive.spec` (Flow G), `release.spec`: "an archived moment opens in the same reader, marked as archived" | — |
| 6 | A visitor can read without signing up | every public route works without an account (e2e flows A–G run signed out) | — |
| 7 | Reading is comfortable on a phone | e2e on mobile Chromium and mobile WebKit for every flow; `smoke.spec`: "layout does not overflow horizontally" | A real-phone read (Q15) |
| 8 | Submissions explain review and publication consent | e2e `leave-moment.spec`: "explains consent, validates, and returns a receipt code once" | The owner's review of the consent and policy texts (CP34); legal review (Q18) |
| 9 | A response never clutters or overwhelms the story | e2e `responses.spec`: "shows three, reveals one more at a time…", "the story stays dominant over responses" | — |
| 10 | Content can be reported and removed | e2e `report.spec` (moment and response, keyboard only); `takedown.spec`: "emergency takedown removes a published moment from public pages at once"; `docs/ops/TAKEDOWN.md` | — |
| 11 | The 3D building is immersive and still navigable and readable | e2e `explore.spec`, `room.spec`, `discovery.spec` (orbit, rooms, the whole 307 chain in WebGL and simple view); `a11y-scene.spec`, `a11y-world.spec` (axe clean; keyboard alone) | The owner's G1 and G1b reviews |
| 12 | Mobile and low-performance fallback works | e2e `lab-tiers.spec`: the low tier loads only the light files; `poster.spec`: "a lost WebGL context falls back to the static poster"; budgets within 07 §10 on both tiers (`docs/art/G1B_REVIEW.md`) | Frame rates on named real devices (Q15) |
| 13 | Reduced motion and sound off work | e2e `a11y.spec`: "removes animation and transition time"; `room.spec`: "reduced motion › enters with a fade only"; reduced motion freezes the life loops (D74). Sound is off by default and there is no audio yet | Sound itself: CP30, needs licensed or CC0 audio |
| 14 | The site stays navigable without WebGL | e2e `poster.spec` (no-WebGL home with a selectable window), simple view across every room (`room.spec`, `discovery.spec`); `a11y.spec`: without JavaScript, streamed pages explain what is needed | — |
| 15 | A documented fallback if a scheduled story is withdrawn | integration: "a withdrawn current release falls to holding; a replacement takes over"; `guard.test` (reserve fill, holding state, never invents content); `docs/ops/RELEASE_RUNBOOK.md` and `TAKEDOWN.md` | The runbooks confirmed on the real host (CP35) |

## Also required before launch (not in the checklists above)

- The reserve queue seeded with at least 7 approved moments (CP36).
- Hosting, domain, production database, backups and a restore test (CP35, Q19).
- Error monitoring (Sentry DSN, CP33) and the uptime check on `/api/health` around 03:17 UTC.
- Production operator sign-in (Q16).
- The owner's reviews: G1, G1b, the CP34 texts and the room fiction.
