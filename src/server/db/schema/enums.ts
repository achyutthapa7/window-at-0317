import { pgEnum } from "drizzle-orm/pg-core";

/**
 * Editorial status only. "scheduled", "published" and "archived" are DERIVED from
 * the releases table and the database clock (PROJECT_ARCHITECTURE §4.2, Q1).
 */
export const momentStatus = pgEnum("moment_status", [
  "pending",
  "in_review",
  "changes_requested",
  "held",
  "approved",
  "rejected",
  "withdrawn",
  "removed",
]);

/** Where a moment came from. Non-submissions are always labeled publicly (04 §9). */
export const momentSource = pgEnum("moment_source", ["submission", "editorial", "fiction"]);

export const responseStatus = pgEnum("response_status", [
  "pending",
  "approved",
  "rejected",
  "removed",
]);

export const reportTargetType = pgEnum("report_target_type", ["moment", "response"]);
export const reportReason = pgEnum("report_reason", ["privacy", "harmful", "illegal", "other"]);
export const reportStatus = pgEnum("report_status", ["open", "actioned", "dismissed"]);

export const moderationTargetType = pgEnum("moderation_target_type", [
  "moment",
  "response",
  "report",
  "release",
]);
