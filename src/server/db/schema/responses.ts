import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { responseStatus } from "./enums";
import { moments } from "./moments";

export const responses = pgTable(
  "responses",
  {
    id: uuid().primaryKey().defaultRandom(),
    momentId: uuid()
      .notNull()
      .references(() => moments.id, { onDelete: "restrict" }),
    body: text().notNull(),
    status: responseStatus().notNull().default("pending"),
    submitterHash: text(),
    submittedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    approvedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index("responses_public_idx").on(t.momentId, t.status, t.approvedAt),
    index("responses_queue_idx").on(t.status, t.submittedAt),
    check("responses_body_length", sql`char_length(${t.body}) between 1 and 2000`),
    check(
      "responses_approved_at",
      sql`(${t.status} = 'approved') = (${t.approvedAt} is not null) or ${t.status} = 'removed'`,
    ),
  ],
);
