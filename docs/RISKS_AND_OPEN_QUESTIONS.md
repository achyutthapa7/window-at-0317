# Risks and Open Questions — The Window at 03:17

Status as of 2026-12-23. **Blocking** means it must be answered (or explicitly deferred with the proposed default accepted) before the listed checkpoint starts. Each question has a proposed default, so approving the plan without comment means accepting the defaults.

---

## A. Contradictions and ambiguities in the product documents

| # | Issue | Where | Proposed resolution | Blocks |
|---|---|---|---|---|
| Q1 | Moment statuses in `01 §6` include *scheduled, published, archived* as stored statuses. The architecture **derives** these from the release schedule and the clock, so a missed job cannot leave wrong state. | `01 §6` vs `PROJECT_ARCHITECTURE.md §4.2` | Store editorial status (`pending … approved, rejected, withdrawn, removed`) and derive scheduled/published/archived. The editor UI still *shows* all of them. Semantics unchanged; representation differs. | CP16 |
| Q2 | "Before 03:17 UTC, the window should feel **dormant or subtly expectant**" (`02 §4`) conflicts with "the current moment remains available until the next opening" (`01 §3`): there is *always* an open current window. The UX state "Building / Before opening" (`03 §2`) has the same tension. | `02 §4`, `03 §2`, `01 §3` | The **current** window stays open and lit all cycle. The **next** window's slot becomes subtly *expectant* in the last ~15 minutes before 03:17, and the countdown is always visible. A truly dormant building exists only before the very first release (launch day). | CP08 / CP19 |
| Q3 | Missed or withdrawn release: the PDF allows "a pre-approved fallback moment **or** an explicit holding state". It is not specified which takes priority, or what the holding state shows. | `PDF §3`, `05 §3` | Priority: scheduled → reserve auto-fill (guard job) → holding state. In the holding state, yesterday's moment moves to the archive as normal, and the hero window stays dark with "The window stays closed tonight. It will open again at 03:17 UTC." Alternative: keep yesterday's moment current. **Owner choice.** | CP17 |
| Q4 | **Archive capacity.** The archive "is represented visually by the building's windows", but a building has finite windows (~140 visible), and days are unbounded. | `README §Non-negotiable`, `01 §5.4` | MVP: one building, slots assigned at scheduling time and never reused (deterministic scatter, stored in `releases.window_slot`). Before slots run out (~4–5 months), add a "years/seasons" mechanism (other facades, courtyard building, or time-of-year visits). Decide by launch + 3 months. Also decide **assignment order**: scattered (recommended, so the building looks inhabited) vs chronological by floor. | CP02 (slot count), CP28 (order) |
| Q5 | Can visitors respond to **archived** moments? Not specified. | `01 §5.2`, `03 §8` | Responses can be *submitted* only during the moment's own cycle (it keeps the shared-day ritual and bounds moderation load). Approved responses remain *visible* on archived moments. | CP24 |
| Q6 | Responses: "pre-moderated **or** rapidly reviewed under a clearly defined policy". | `04 §4` | **Pre-moderation** for the MVP (nothing appears unreviewed). Revisit if volume makes it impossible. | CP24 |
| Q7 | No length limits are defined for moments, titles, responses or report notes. | `01 §5`, `03 §9` | Moment body 200–2,000 characters; optional title ≤ 80; response ≤ 500; report note ≤ 500. Tunable constants in `shared/schemas`. | CP22 |
| Q8 | "**Request edit**" (`04 §4`) and "substantive rewriting requires contributor permission" need a channel to an anonymous contributor, and "withdraw before publication" (`03 §9`) needs a way to identify them. No email or account is allowed as a requirement. | `04 §4`, `03 §9`, `01 §5.3` | **Receipt code** shown once at submission: check status, read an edit request, resubmit, or withdraw. An optional email for notification could be offered later. It is not in the MVP because it adds personal data. | CP23 |
| Q9 | **Language.** The audience is global with "no assumption of language", but no localization or multilingual submission policy is specified. | `01 §2` | MVP UI in English. Submissions are accepted in English only at launch (moderators must be able to review), stated in the guidelines. Add languages once moderation capacity exists. **Owner choice**; it affects the reach promise. | CP23 / CP34 |
| Q10 | `06` refers to `checkpoint.md` (lowercase, location unspecified). This phase's instructions ask for `docs/CHECKPOINT.md`. | `06 §7` | Use `docs/CHECKPOINT.md` as the single progress log. | — |

## B. Decisions the owner needs to make

| # | Question | Proposed default | Blocks |
|---|---|---|---|
| Q11 | Analytics provider | Vercel Web Analytics (cookieless). Plausible if EU hosting of analytics matters. | CP33 |
| Q12 | **Who does the Blender work?** Blender is **not installed** on this machine. Claude can write and run bpy scripts headless, but cannot judge the visual result like a 3D artist can. | Install Blender (current LTS). Claude scripts the kit, bakes and exports; the owner reviews renders at every scene checkpoint. Optionally commission a 3D artist for the hero room and look-dev polish, against `BUILDING_SPEC.md`. | CP03 |
| Q13 | Typefaces (display + body; possibly a serif for story text) | Shortlist in D17; decide visually in CP13/CP15. | CP13 |
| Q14 | Architectural style and setting of the building | Late-modernist concrete-and-brick residential block, globally ambiguous city (guide §2). | CP02 | **Approved 2026-12-23** (as proposed).
| Q15 | Test devices for performance targets | Owner's phone + one mid-range Android (for example a 3–4-year-old Samsung A-series) + a MacBook/Windows laptop with integrated GPU. | CP10 |
| Q16 | Operator sign-in method; number of operators | Magic link via a transactional email provider, *or* GitHub OAuth if every operator has GitHub (simpler, no email provider). 1–3 operators. | CP26 |
| Q17 | Where alerts go (release failure, empty schedule, report spikes) | Email to operators + an optional webhook (Slack/Discord/Telegram). | CP29 |
| Q18 | Legal: jurisdiction of the operator (Nepal-based?), privacy law exposure (GDPR for EU visitors), **minimum age** for submitting, retention periods, takedown contact. Policy texts need qualified review. | Minimum age 16 for submissions; hashes retained 30 days; rejected submissions deleted after 90 days; withdrawn ones deleted immediately. | CP34 |
| Q19 | Hosting plan, budget, region, domain | Vercel (Hobby during development, Pro at launch if needed), Neon in a single region close to the operators or to the largest expected audience, R2 for assets. Domain TBD. | CP35 |
| Q20 | Launch content: is there an "opening collection" (editorial or fiction, labeled)? Who writes it? How large is the reserve queue at launch? | Label clearly (`04 §9`). At least 14 approved moments scheduled or in reserve before launch. | CP36 |
| Q21 | Should the share preview (OG image) include the moment's title or opening line? | Title only (or "A window opened on 14 January 2027" if there is no title). Never body text, in case of a later takedown. | CP21 |

## C. Technical risks

| # | Risk | Likelihood / impact | Mitigation |
|---|---|---|---|
| R1 | **The building does not reach the "feels like a place" bar.** It looks toy-like, CG-sterile or too dark. Scripted modeling without an artist's eye is the weakest link. | Medium / **High** | Prototype first with gate G1; reference-driven spec; baked lighting; interior mapping; hallway tests; budget for an artist if G1 fails. |
| R2 | **Mobile performance.** Lightmaps, interior mapping and post on mid-range phones. | Medium / High | Low tier with no post, merged low GLB, DPR cap, KTX2; runtime step-down; poster fallback; measure on real devices in CP10, not emulators. |
| R3 | **Caching serves a stale moment after 03:17** (CDN, Next data cache, `stale-while-revalidate`). | Medium / **High** | TTL clamped to the boundary; no SWR past the boundary; explicit `Cache-Control` on release endpoints; e2e header tests; staging dry run across a real boundary (CP35). |
| R4 | **Future content leaks before release** (API, page data, prefetch, OG image, sitemap). | Low / **High** | All public queries filter `release_at <= now()` at the service level; unknown and future dates return identical 404s; DTO allow-list; contract tests; no client-side preloading of tomorrow's content. |
| R5 | **Thundering herd at 03:17**: many clients refetch at once. | Low–Medium / Medium | 0–20 s jitter; a cheap, CDN-cacheable endpoint; DB index on `release_at`; the response is tiny. |
| R6 | **Empty schedule** (no approved moment for a cycle) because the operators are human. | Medium / Medium | Reserve queue; guard job alerts 7 days ahead and auto-fills 6 h ahead; explicit holding state as the last resort. |
| R7 | **Spam and abuse** of anonymous forms. | High / Medium | Turnstile + honeypot + rate limits + pre-moderation; nothing shows unreviewed; report queue. |
| R8 | **Moderation load** exceeds operator capacity. | Medium / Medium | Pre-moderation queues with clear states; response submission limited to the current cycle (Q5); per-hash limits; dashboard counts; later optional AI triage *assist* (never auto-publish). |
| R9 | **Harmful content published** despite review (privacy leak, defamation). | Low / High | Emergency takedown with atomic replacement (CP28); audit trail; runbook; OG images without body text. |
| R10 | **Next.js App Router caching or R3F compatibility churn** across versions. | Medium / Medium | Pin versions at CP01; check the compatibility matrix; explicit dynamic/caching settings; avoid experimental flags. |
| R11 | **Asset size growth** (lightmaps and textures creep). | Medium / Medium | Budgets in guide §6; size report in the optimize script; flag a checkpoint when a budget is exceeded by more than 10%. |
| R12 | **WebGL context loss / iOS Safari memory limits.** | Medium / Medium | KTX2 (lower VRAM); low-tier texture sizes; context-loss handler → poster; Sentry events. |
| R13 | **Accessibility of a 3D-first UI.** | Medium / High | DOM twins for every interactive window; canvas `aria-hidden`; simple mode; early axe and VoiceOver passes (CP15, CP20, CP31). |
| R14 | **Privacy expectations**: visitors may assume "anonymous" means untraceable. | Medium / Medium | Plain-language notice (`04 §3`); IP hashes only, with short retention; privacy policy reviewed (Q18). |
| R15 | **Local Node 26 vs hosting runtime** mismatch. | Medium / Low | Pin the hosting-supported LTS in `.nvmrc`/`engines` at CP01; use the same version in CI. |
| R16 | **Asset and font licensing.** | Low / Medium | CC0/OFL sources only; `LICENSES.md` files in `art/`; no recognizable copyrighted audio (`02 §9`). |

## Status updates

- 2026-12-23 (CP02): Q14 and Q12 were drafted with their defaults in `docs/art/BUILDING_SPEC.md`, pending owner confirmation. Blender and Git LFS are still not installed. Q4 is refined: 128 story-eligible slots, so a capacity decision is due before about cycle 100 (spec §5.2), and a default-view vs archive-view state proposal is in spec §5.4.

## D. Assumptions made in this plan (explicit)

1. There is no existing code, infrastructure, accounts or brand assets. Everything starts fresh (confirmed: the repo contains only `docs/`).
2. The 1–3 operators are trusted staff; no public contributor accounts.
3. Contributions are text-only in the MVP (no images or audio from visitors).
4. "Exactly 03:17 UTC" means the server begins serving the new moment at 03:17:00 UTC. Connected clients transition within about 30 s (jitter + network), and new visitors see it immediately.
5. English UI at launch (Q9).
6. The owner can provide a domain and accounts for hosting, DB, storage and Turnstile when we reach CP35. Until then, everything runs locally and in preview.
7. No payment features are planned or assumed (`05 §6`).

## Open items from the 3D track (2026-12-24)

- **R-3D-1. Wet-street reflections of the lit windows (high tier, spec §6/§9).** Not done in CP07: drei's `MeshReflectorMaterial` needs scene lights to show its reflection, and our scene is lightmap-only. A custom planar reflection that writes into emissive, at about 256–512 px and blurred, is the likely route. Its frame-time cost must stay inside the high-tier budget. Revisit after CP10 measures real devices.

### Q-CP20. Pointer input to the 3D building on the real site
The content layer covers the full-viewport stage, so the canvas never receives clicks. Today the DOM links ("Open the window", the archive list) are the only way in. Clicking windows in 3D needs the content layer to pass pointer events through, except on its interactive children. Proposed: `.content { pointer-events: none }`, with `pointer-events: auto` on the chrome, `main` text blocks and dialogs, verified per page. Owner/G1 input: is clicking windows in 3D wanted for the MVP, or are the DOM links enough?


## Immersive exploration (07, 2026-12-24)

- **R-X1 Scope.** Eight spaces plus a complete building is the largest art workload in the project, and mostly Blender scripting. *Mitigation:* a shared room kit (walls, windows, furniture modules, lighting presets); each checkpoint ships 1–2 spaces; the owner reviews after CP39 to fix the quality bar early.
- **R-X2 Performance.** Interiors plus the exterior on mobile. *Mitigation:* one room in memory; exterior paused inside; tiered room variants; budgets enforced by e2e draw-call and payload checks.
- **R-X3 Orbit usability.** Users lose the building or clip into it. *Mitigation:* tested clamps, reset, a damped feel; hallway test with 2+ people at CP38.
- **R-X4 Clue chain difficulty.** Too obscure means nobody finds 307; too easy means no mystery. *Mitigation:* 2 independent paths to each clue; a playtest at CP44; tune `hint` levels without code changes.
- **R-X5 Accessibility parity.** A spatial puzzle must remain completable by keyboard and without WebGL. *Mitigation:* DOM twins are the source of every interaction; e2e completes the chain in simple view.
- **R-X6 Fiction vs. real moments.** Visitors confusing room stories with real submissions. *Mitigation:* the "Fiction" label on every content panel, a different typographic treatment, and About-page copy.
- **R-X7 Uncompressed scene files.** The high exterior is 4.5 MB on the wire with gzip but 5.7 MB raw, over the 5 MB budget (CP48). *Mitigation:* the host must compress `model/gltf-binary` (gzip or brotli); check it in CP35 with `npm run art:payload` against the real host.
- **Q-X1** (owner, later): final names, texts and dates of the fiction (drafts come in CP40–CP44).
- **Q-X2** (owner): audio sources (CC0 libraries such as freesound CC0, or licensed).
- **Q-CP20** resolved by 07: in explore mode the stage takes pointer input; DOM layers float as contextual controls.
