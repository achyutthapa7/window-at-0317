import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { moderationTargetType } from "./enums";

/**
 * Append-only audit trail. UPDATE and DELETE are blocked by a trigger
 * (migration 0001_audit_append_only.sql).
 */
export const moderationEvents = pgTable(
  "moderation_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    actorId: text().notNull(),
    targetType: moderationTargetType().notNull(),
    targetId: uuid().notNull(),
    action: text().notNull(),
    fromStatus: text(),
    toStatus: text(),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("moderation_events_target_idx").on(t.targetType, t.targetId, t.createdAt),
    index("moderation_events_created_idx").on(t.createdAt),
  ],
);
