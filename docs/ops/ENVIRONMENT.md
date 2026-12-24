# Environment and deployment configuration (draft)

Status: **draft, written before hosting is chosen** (Q19). The variables and their checks are real (`src/shared/env.ts`, `src/server/env.ts`, `.env.example`); the hosting steps assume the proposed stack (Vercel, Neon Postgres, Cloudflare R2 for assets) and are confirmed in CP35.

## Variables

Every variable is validated at startup; a production server with a missing secret fails fast instead of half-working (D22).

| Variable | Where | Production | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | build | required | Canonical origin for metadata, canonical URLs and share links. |
| `NEXT_PUBLIC_ASSET_BASE_URL` | build | required | The asset CDN origin, no trailing slash. Prototype: `/assets`. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | build | required | Bot check on submissions. Unset only outside production. |
| `DATABASE_URL` | runtime | required | Postgres connection string (pooled). |
| `ABUSE_HASH_SECRET` | runtime | required | HMAC secret (≥ 32 chars) for requester IP hashes. `openssl rand -base64 48`. |
| `TURNSTILE_SECRET_KEY` | runtime | required | Turnstile secret. |
| `BETTER_AUTH_SECRET` | runtime | required | Operator sessions (≥ 32 chars). |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | runtime | Q16 | Operator sign-in through GitHub, if chosen. Both or neither. |
| `CRON_SECRET` | runtime | required | Bearer secret for `/api/cron/release-guard` (≥ 16 chars). |
| `ALERT_WEBHOOK_URL` | runtime | optional | Slack- or Discord-compatible webhook for operator alerts (Q17). |
| `ENABLE_LAB` | build | **never** | Test builds only: it turns on `/lab`. |

Operators are an allow-list in the database, not a variable: `npm run operator:add -- someone@example.com`.

Not yet: Sentry (CP33, needs a DSN) and the analytics provider (Q11; events are wired and dropped until a transport is installed with `setAnalyticsTransport`).

## Environments

| | Local | Preview | Production |
|---|---|---|---|
| Database | Docker Postgres (`npm run db:up`) or any local Postgres | a Neon branch per preview | the Neon main branch |
| Assets | `public/assets` | the CDN, or `/assets` | the CDN origin |
| Cron | manual `curl` | off | on (`vercel.json`: hourly, 02:30, 03:20 UTC) |
| Turnstile | off | test keys | real keys |

## Hosting requirements found during development

- **Compress the scene files on the wire** (R-X7, CP48): serve `model/gltf-binary` with gzip or brotli. Without it the high-tier exterior is 5.7 MB, over its 5 MB budget. Check on the real host with `npm run art:payload` (pointed at the host).
- **Long cache for hashed assets:** every file under the asset base has a content hash in its name (`assets.manifest.json`), so it can be cached as `immutable` for a year. The manifest itself ships in the app bundle.
- **No stale-while-revalidate past 03:17 UTC** on `/api/release/current` and the current pages: the routes set their own `s-maxage`, clamped to the next release. A CDN rule must not override it.
- **Cron:** the guard runs hourly plus 02:30 and 03:20 UTC. Hourly cron needs a plan that allows it, or an external scheduler that sends the bearer secret (Q19).
- **Database clock:** the release is derived from the database's `now()`. Use a managed Postgres with a synced clock; never set the release time from an app server.

## Deploying (proposed, to be confirmed in CP35)

1. Create the database, run `npm run db:migrate` against it, then add the operators.
2. Upload `public/assets/**` to the asset bucket (hashed names; `immutable` caching), then set `NEXT_PUBLIC_ASSET_BASE_URL`.
3. Set every required variable for production (and the preview equivalents).
4. Deploy, then check `/api/health` (200 and `{"ok":true}`) and run the guard once by hand (see `RELEASE_RUNBOOK.md`).
5. Set up an external uptime check on `/api/health` around 03:17 UTC (CP33).
