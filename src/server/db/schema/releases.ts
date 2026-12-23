import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { moments } from "./moments";

/**
 * One row per scheduled cycle. The current moment is DERIVED at read time:
 * the non-withdrawn release with the greatest release_at <= now() (architecture §4).
 *
 * release_at is computed by Postgres from cycle_date; this generated column is the
 * only place outside src/shared/time/cycle.ts that knows the 03:17 UTC rule, and the
 * two are cross-checked by an integration test (CP17).
 */
export const releases = pgTable(
  "releases",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** UTC calendar date of the cycle, e.g. 2027-01-15. */
    cycleDate: date({ mode: "string" }).notNull(),
    releaseAt: timestamp({ withTimezone: true })
      .notNull()
      .generatedAlwaysAs(sql`(cycle_date + time '03:17') at time zone 'UTC'`),
    momentId: uuid()
      .notNull()
      .references(() => moments.id, { onDelete: "restrict" }),
    /** Window slot id from docs/art/BUILDING_SPEC.md §5.1, e.g. WIN_F07_B03_A. */
    windowSlot: text().notNull(),
    withdrawnAt: timestamp({ withTimezone: true }),
    /** True when this release replaced a withdrawn one for the same cycle. */
    isReplacement: boolean().notNull().default(false),
    /** Operator id (FK to auth tables added in CP26). */
    createdBy: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // One active release per cycle; a withdrawn one may be replaced.
    uniqueIndex("releases_active_cycle_uq")
      .on(t.cycleDate)
      .where(sql`${t.withdrawnAt} is null`),
    // A moment is released at most once while active.
    uniqueIndex("releases_active_moment_uq")
      .on(t.momentId)
      .where(sql`${t.withdrawnAt} is null`),
    // A slot holds one active moment.
    uniqueIndex("releases_active_slot_uq")
      .on(t.windowSlot)
      .where(sql`${t.withdrawnAt} is null`),
    index("releases_release_at_idx").on(t.releaseAt),
    check("releases_window_slot_format", sql`${t.windowSlot} ~ '^WIN_F[0-9]{2}_B[0-9]{2}_[A-D]$'`),
  ],
);
