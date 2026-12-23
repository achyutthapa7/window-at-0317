# The Window at 03:17

> One building. One window. One moment. Every day.

An immersive 3D building at night. Once per UTC day, at **03:17 UTC**, one window opens and reveals a single curated, anonymous human moment, the same for everyone in the world.

**Status:** foundation only (checkpoint CP01). There is no 3D scene, data or release logic yet. See [`docs/CHECKPOINT.md`](docs/CHECKPOINT.md).

## Requirements

- Node.js ≥ 24 (`.nvmrc`: 24; Node 26 also works), npm
- Network access on the first build (`next/font` downloads the typefaces once, then self-hosts them)
- Later checkpoints: Docker (local Postgres, CP16) and Blender (3D assets, CP03)

## Setup

```bash
npm install
cp .env.example .env.local      # optional: every variable has a safe default
npx playwright install chromium webkit   # once, for end-to-end tests
npm run dev                      # http://localhost:3000
```

## Scripts

| Script                            | What it does                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`                     | Development server                                                            |
| `npm run build` / `npm start`     | Production build / serve it                                                   |
| `npm run lint`                    | ESLint (Next core-web-vitals + TypeScript rules, Prettier-compatible)         |
| `npm run typecheck`               | Generates Next route types, then `tsc --noEmit` (strict)                      |
| `npm run format` / `format:check` | Prettier write / check                                                        |
| `npm test`                        | Vitest unit and component tests                                               |
| `npm run test:e2e`                | Playwright against a production build (desktop, Android and iPhone viewports) |
| `npm run check`                   | lint + typecheck + format check + unit tests                                  |

## Environment

Documented in [`.env.example`](.env.example) and validated at startup in `src/shared/env.ts`. Never commit `.env*` files other than `.env.example`.

## Project layout (current)

```
src/
  app/                 routes only (thin)
    layout.tsx         <html>, fonts, metadata, global styles
    (experience)/      everything "in front of the building"
      layout.tsx       stage layer (future poster + persistent canvas) + content layer
      page.tsx         building / home
    not-found.tsx, error.tsx
  shared/              pure, isomorphic modules (env, site copy)
  ui/                  design system: tokens.css, fonts.ts, primitives
tests/e2e/             Playwright specs
docs/                  product specification + architecture, plan, checkpoint log
```

The full target structure and boundaries are in [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md).

## Documentation

- Product specification (source of truth): `docs/README_CLAUDE.md`, `docs/01_…` to `docs/06_…`
- Engineering: `docs/PROJECT_ARCHITECTURE.md`, `docs/TECHNICAL_DECISIONS.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DESIGN_IMPLEMENTATION_GUIDE.md`, `docs/RISKS_AND_OPEN_QUESTIONS.md`
- Progress: `docs/CHECKPOINT.md`
- Working rules for AI-assisted development: `CLAUDE.md`
