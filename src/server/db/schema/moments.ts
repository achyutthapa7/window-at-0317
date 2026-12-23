import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { momentSource, momentStatus } from "./enums";

export const moments = pgTable(
  "moments",
  {
    id: uuid().primaryKey().defaultRandom(),
    title: text(),
    /** Published text (may carry light editorial corrections). */
    body: text().notNull(),
    /** Exactly as submitted; never shown publicly. */
    originalBody: text().notNull(),
    source: momentSource().notNull(),
    status: momentStatus().notNull().default("pending"),
    /** Pre-approved fallback for an empty or withdrawn cycle (04 §5). */
    isReserve: boolean().notNull().default(false),
    /** Reserve queue order, lowest first; set by editors (CP28). Null = end of queue. */
    reservePosition: integer(),
    /** Note shown to the contributor via their receipt code (changes requested). */
    contributorNote: text(),
    /** Internal editorial tag; never public. */
    internalMood: text(),
    consentVersion: text(),
    consentAt: timestamp({ withTimezone: true }),
    /** SHA-256 of the receipt code shown once to the contributor. */
    receiptHash: text().unique(),
    /** Rotating-salt HMAC of the submitter IP; nulled after 30 days. */
    submitterHash: text(),
    submittedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("moments_status_idx").on(t.status, t.submittedAt),
    index("moments_reserve_idx")
      .on(t.isReserve)
      .where(sql`${t.isReserve} and ${t.status} = 'approved'`),
    check("moments_body_length", sql`char_length(${t.body}) between 1 and 5000`),
    check(
      "moments_title_length",
      sql`${t.title} is null or char_length(${t.title}) between 1 and 120`,
    ),
    check(
      "moments_submission_consent",
      sql`${t.source} <> 'submission' or (${t.consentVersion} is not null and ${t.consentAt} is not null)`,
    ),
    check("moments_reserve_needs_approval", sql`not ${t.isReserve} or ${t.status} = 'approved'`),
  ],
);
