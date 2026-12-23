import "server-only";
import { sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";

/**
 * Fixed-window counter in Postgres (D13). Atomically increments and returns whether
 * the request is allowed. Windows align to the epoch, so all servers agree.
 */
export async function consumeRateLimit(
  database: Database,
  key: string,
  { limit, windowSeconds }: { limit: number; windowSeconds: number },
  at: Date = new Date(),
): Promise<{ allowed: boolean; count: number }> {
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(at.getTime() / windowMs) * windowMs);
  const result = await database.execute<{ count: number }>(sql`
    insert into rate_limits (key, window_start, count)
    values (${key}, ${windowStart.toISOString()}::timestamptz, 1)
    on conflict (key, window_start) do update set count = rate_limits.count + 1
    returning count`);
  const count = Number(result.rows[0]!.count);
  return { allowed: count <= limit, count };
}
