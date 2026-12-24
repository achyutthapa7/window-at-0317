# Emergency takedown (draft)

Status: **draft** (CP35 confirms it on the real host). The code exists and is tested (`src/server/release/schedule.ts` `takedown`; integration tests; the e2e takedown spec).

## When

A published moment must come down now: it breaks the guidelines (`04 §2`), identifies someone, or its author asks for it after publication (the receipt page lets an author withdraw only before publication). Reports from visitors arrive in `/editor/reports`.

## How (one editor, about a minute)

1. Open the moment in `/editor/submissions/<id>`.
2. In **Emergency takedown**, choose the replacement:
   - **the top of the reserve** (for today's window: a reserve moment opens in a new window slot at once);
   - **a chosen approved moment**;
   - **no replacement** (today's window shows the holding state).
   An archived moment has no replacement: its page simply goes away.
3. Type the confirmation and submit.

In one database transaction the moment is marked removed, its release is withdrawn, the replacement (if any) is released for the same cycle, and every step is written to the audit trail (`/editor/audit`).

## What visitors see

- The moment disappears from the archive and the API on the next request, and its page answers as a page that does not exist (404). A reader already open keeps what it loaded until it is reloaded. The author's receipt page says "This moment is no longer available."
- The building shows the replacement's window, or the holding state.
- Pages are read from the database on every request, so there is nothing to purge. Only the API's short CDN cache can lag: at most 60 s (`s-maxage`, clamped to the next release).

## Afterwards

- Check `/api/release/current` and the moment's old URL (404).
- Check the audit entry.
- If the author asked for the takedown, their receipt page now shows it as no longer available. There is no other way to reach them: submissions are anonymous.
- Restock the reserve if a reserve moment was used.
