# Performance measurements

Recorded per CP32. **DOM-only so far:** the 3D scene does not exist yet (blocked on BUILDING_SPEC approval and Blender), so scene budgets, FPS by tier, draw calls and texture memory (guide §6) are measured after G1.

## 2026-12-23 — production build, local machine (Apple Silicon), Lighthouse 13.9.1 (mobile preset, simulated throttling)

Server: `next start` against the local e2e database, with production-like env (all secrets set).

| Route | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` | 100 | 100 | 96 | 100 | 0.9 s | 0.9 s | 70 ms | 0 |
| `/m/2026-12-02` | 100 | 100 | 96 | 90 | 0.9 s | 0.9 s | 50 ms | 0 |

- Best practices 96 on both pages: a console 404 for `/favicon.ico`. **Fixed** after the run (`src/app/icon.svg`); not re-measured.
- SEO 90 on the moment page: Lighthouse reports no meta description. The description **is** sent (`curl` shows it), but it streams with the metadata after the static shell, and Lighthouse doesn't credit streamed metadata. Search bots receive blocking metadata from Next (`htmlLimitedBots`). Revisit with the hard-404 question (D38).
- An earlier run against a server **missing** production secrets scored LCP 3.4 s with a 503. That was misconfiguration, which fails fast by design (D22); it is not counted.

## First-load transfer per route (fresh browser context, mobile-chromium, Playwright CDP)

| Route | JS (compressed) | CSS | Total transfer | FCP (local, unthrottled) |
|---|---|---|---|---|
| `/` | 185.7 KB | 8.3 KB | 338.7 KB | 116 ms |
| `/m/2026-12-02` | 185.7 KB | 8.3 KB | 341.4 KB | 60 ms |
| `/archive` | 185.7 KB | 8.3 KB | 340.3 KB | 60 ms |
| `/leave` | 181.8 KB | 8.3 KB | 329.9 KB | 48 ms |
| `/about` | 181.8 KB | 8.3 KB | 329.0 KB | 40 ms |

- The JS is almost entirely the React 19 + Next.js runtime shared by every route. Feature code adds about 4 KB.
- Fonts make up most of the remaining transfer.
- **Proposed target** (CP32 asks for one): first-load JS **excluding the scene chunk** ≤ 200 KB compressed. The scene chunk must be loaded separately (dynamic import) and is measured after G1.

## Exploration budgets (CP48, 2026-12-24)

Measured against 07 §10 on the lab server (gzip) with Playwright on SwiftShader; the tables are in `docs/art/G1B_REVIEW.md`. Re-run with `npm run art:payload` (bytes on the wire per tier) and `npm run art:texmem` (texture memory from the files). All budgets hold; the high exterior needs HTTP compression on the host to stay under 5 MB (R-X7).

## Lighthouse 13.9.1 on the exploration build (2026-12-24, Linux cloud machine, mobile preset)

Production build (`next start`), headless Chromium. Two passes, because this machine has no GPU:

**Without WebGL** (`--disable-webgl`, so the static poster path; simulated throttling):

| Route | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` | 99 | 100 | 100 | 100 | 0.9 s | 0.9 s | 70 ms | 0.061 |
| `/room/602` | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 80 ms | 0 |
| `/archive` | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 70 ms | 0 |
| `/m/2026-12-02` | 90 | 100 | 100 | 90 | 0.9 s | 3.6 s | 60 ms | 0 |

- **The moment page's LCP** is the story's first paragraph, which streams in after the database read. Lighthouse's simulation puts it at 3.6 s; the observed load was 0.44 s, and with real (DevTools) throttling on the same profile it is **2.3 s** (FCP 1.9 s, TBT 260 ms), under the 2.5 s "good" line. Not changed.
- **CLS 0.061 on `/`** (under the 0.1 "good" line): the intro section moves once under throttling. A Playwright run of the same page without throttling records no layout shift, so it is most likely the web fonts swapping in late. Not changed; worth a look when the fonts are next touched.
- SEO 90 on the moment page: the streamed meta description (unchanged since CP32, D38).

**With WebGL on SwiftShader** (software rendering): accessibility, best practices and SEO stay at 100, but TBT is 19–23 s and performance 66–70. That is the CPU drawing the 3D scene under Lighthouse's 4× slowdown, not something a phone's GPU does; it says nothing about real devices (Q15). A real-device Lighthouse run is part of the owner's device check.
