import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { reportReason, reportStatus, reportTargetType } from "./enums";

export const reports = pgTable(
  "reports",
  {
    id: uuid().primaryKey().defaultRandom(),
    targetType: reportTargetType().notNull(),
    /** Polymorphic (moment or response); validated in the service layer. */
    targetId: uuid().notNull(),
    reason: reportReason().notNull(),
    note: text(),
    status: reportStatus().notNull().default("open"),
    reporterHash: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reports_queue_idx").on(t.status, t.createdAt),
    index("reports_target_idx").on(t.targetType, t.targetId),
    check("reports_note_length", sql`${t.note} is null or char_length(${t.note}) <= 1000`),
  ],
);
