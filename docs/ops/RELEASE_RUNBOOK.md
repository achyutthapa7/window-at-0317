# Release runbook (draft)

Status: **draft** (CP35 confirms it on the real host with a staging dry run across 03:17 UTC). Everything below describes code that exists and is tested; the hosting commands are placeholders until Q19 is decided.

## How a release works

- One global release a day at **03:17:00 UTC**. The current cycle at time `t` is the UTC date of `t − 3h17m`.
- Nothing is published by a job: the current moment is **derived** at read time from the database clock (the latest non-withdrawn release whose `release_at ≤ now()`). A missed job cannot leave stale state behind.
- Unreleased moments are never sent to a browser. A future date asked for by URL is a 404.
- Visitors already on the page ask the server again at 03:17 plus 0–20 s of jitter, and change only when the server reports the new cycle.

## Every day

- **Editors:** keep at least the next 7 cycles scheduled (`/editor/schedule`) and the reserve queue stocked (at least 7 approved moments, CP36).
- **The release guard** (`POST /api/cron/release-guard`, hourly plus 02:30 and 03:20 UTC):
  - fills an empty **next** cycle from the top of the reserve when it is due within 6 hours, and alerts;
  - alerts about any empty cycle in the next 7 days;
  - after 03:17, checks through the public read path that the new window is open, and alerts if it is in the holding state;
  - prunes old abuse hashes, rate rows and withdrawn or long-rejected submissions.
  It is idempotent: running it twice, or missing a run, cannot publish twice or early.

## Checks around 03:17 UTC

1. **02:30 UTC:** the guard's run should report no alerts. If it reports an empty next cycle and an empty reserve, schedule a moment now (editors) or accept the holding state.
2. **03:17–03:20 UTC:** `GET /api/release/current` returns the new `cycleDate` with `state: "open"`.
3. **03:20 UTC:** the guard's self-check runs; an alert here means the new window is in the holding state.
4. The uptime monitor on `/api/health` stays green.

## Running the guard by hand

```sh
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<site>/api/cron/release-guard
```

The answer is the guard's report (JSON): `serverNow`, `emptyCycles`, `filled`, `current` (`open` or `holding`), `alerts` and what was pruned. Without the secret the route answers 401.

## When something goes wrong

| Symptom | Likely cause | What to do |
|---|---|---|
| The holding state after 03:17 | no moment was scheduled and the reserve was empty | Schedule a moment for **the next** cycle. Today's cycle is not refilled after the fact, except by a takedown replacement. |
| `/api/release/current` answers 503 | the database is unreachable | Check `/api/health` and the database provider. The site shows its error state; nothing is guessed. |
| Visitors see yesterday's window after 03:17 | a cache serving past its `s-maxage` | Check the CDN rules (no stale-while-revalidate past the boundary), then purge. |
| The guard answers 500 | an error inside the guard | Read the server log (scrubbed JSON lines), fix, run it by hand. Missing one run is safe. |
| An alert says a cycle was filled from the reserve | the schedule had a gap | Nothing urgent: restock the reserve and fill the next gaps. |

## Staging dry run (CP35, Gate G3)

Schedule a fixture moment on staging for the next cycle, watch two real devices in different time zones across 03:17:00 UTC, and record in `CHECKPOINT.md` when each changed (expected within about 30 s). Then take down the fixture and check the replacement (see `TAKEDOWN.md`).
