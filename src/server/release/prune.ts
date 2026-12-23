import "server-only";
import { sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";

/**
 * Retention (Q18 defaults, privacy draft): requester hashes 30 days, rate-limit rows
 * 2 days, rejected submissions 90 days after the decision, withdrawn submissions at
 * the next run. Moments that ever opened a window are never deleted here.
 * Idempotent: a second run deletes nothing new.
 */
export async function prune(database: Database, at?: Date) {
  const now = at ? sql`${at.toISOString()}::timestamptz` : sql`now()`;
  return database.transaction(async (tx) => {
    const rate = await tx.execute(
      sql`delete from rate_limits where window_start < ${now} - interval '2 days'`,
    );
    const hashes = await tx.execute(sql`
      with m as (update moments set submitter_hash = null where submitter_hash is not null and submitted_at < ${now} - interval '30 days' returning 1),
           r as (update responses set submitter_hash = null where submitter_hash is not null and submitted_at < ${now} - interval '30 days' returning 1),
           p as (update reports set reporter_hash = null where reporter_hash is not null and created_at < ${now} - interval '30 days' returning 1)
      select (select count(*) from m) + (select count(*) from r) + (select count(*) from p) as n`);
    const doomed = sql`
      select id from moments
      where source = 'submission'
        and ((status = 'withdrawn') or (status = 'rejected' and updated_at < ${now} - interval '90 days'))
        and not exists (select 1 from releases r where r.moment_id = moments.id and r.release_at <= coalesce(r.withdrawn_at, ${now}))`;
    // Releases that never opened (withdrawn before their time) go with their moment.
    await tx.execute(sql`delete from releases where moment_id in (${doomed})`);
    const deleted = await tx.execute(sql`delete from moments where id in (${doomed})`);
    return {
      rateLimitRows: rate.rowCount ?? 0,
      hashesCleared: Number((hashes.rows[0] as { n: string | number } | undefined)?.n ?? 0),
      momentsDeleted: deleted.rowCount ?? 0,
    };
  });
}
