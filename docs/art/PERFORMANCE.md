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
