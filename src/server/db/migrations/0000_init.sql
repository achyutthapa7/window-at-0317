CREATE TYPE "public"."moderation_target_type" AS ENUM('moment', 'response', 'report', 'release');--> statement-breakpoint
CREATE TYPE "public"."moment_source" AS ENUM('submission', 'editorial', 'fiction');--> statement-breakpoint
CREATE TYPE "public"."moment_status" AS ENUM('pending', 'in_review', 'changes_requested', 'held', 'approved', 'rejected', 'withdrawn', 'removed');--> statement-breakpoint
CREATE TYPE "public"."report_reason" AS ENUM('privacy', 'harmful', 'illegal', 'other');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('open', 'actioned', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."report_target_type" AS ENUM('moment', 'response');--> statement-breakpoint
CREATE TYPE "public"."response_status" AS ENUM('pending', 'approved', 'rejected', 'removed');--> statement-breakpoint
CREATE TABLE "moments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text,
	"body" text NOT NULL,
	"original_body" text NOT NULL,
	"source" "moment_source" NOT NULL,
	"status" "moment_status" DEFAULT 'pending' NOT NULL,
	"is_reserve" boolean DEFAULT false NOT NULL,
	"contributor_note" text,
	"internal_mood" text,
	"consent_version" text,
	"consent_at" timestamp with time zone,
	"receipt_hash" text,
	"submitter_hash" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moments_receiptHash_unique" UNIQUE("receipt_hash"),
	CONSTRAINT "moments_body_length" CHECK (char_length("moments"."body") between 1 and 5000),
	CONSTRAINT "moments_title_length" CHECK ("moments"."title" is null or char_length("moments"."title") between 1 and 120),
	CONSTRAINT "moments_submission_consent" CHECK ("moments"."source" <> 'submission' or ("moments"."consent_version" is not null and "moments"."consent_at" is not null)),
	CONSTRAINT "moments_reserve_needs_approval" CHECK (not "moments"."is_reserve" or "moments"."status" = 'approved')
);
--> statement-breakpoint
CREATE TABLE "releases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cycle_date" date NOT NULL,
	"release_at" timestamp with time zone GENERATED ALWAYS AS ((cycle_date + time '03:17') at time zone 'UTC') STORED NOT NULL,
	"moment_id" uuid NOT NULL,
	"window_slot" text NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"is_replacement" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "releases_window_slot_format" CHECK ("releases"."window_slot" ~ '^WIN_F[0-9]{2}_B[0-9]{2}_[A-D]$')
);
--> statement-breakpoint
CREATE TABLE "responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"moment_id" uuid NOT NULL,
	"body" text NOT NULL,
	"status" "response_status" DEFAULT 'pending' NOT NULL,
	"submitter_hash" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"approved_at" timestamp with time zone,
	CONSTRAINT "responses_body_length" CHECK (char_length("responses"."body") between 1 and 2000),
	CONSTRAINT "responses_approved_at" CHECK (("responses"."status" = 'approved') = ("responses"."approved_at" is not null) or "responses"."status" = 'removed')
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"target_type" "report_target_type" NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" "report_reason" NOT NULL,
	"note" text,
	"status" "report_status" DEFAULT 'open' NOT NULL,
	"reporter_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_note_length" CHECK ("reports"."note" is null or char_length("reports"."note") <= 1000)
);
--> statement-breakpoint
CREATE TABLE "moderation_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text NOT NULL,
	"target_type" "moderation_target_type" NOT NULL,
	"target_id" uuid NOT NULL,
	"action" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limits_key_window_start_pk" PRIMARY KEY("key","window_start"),
	CONSTRAINT "rate_limits_count_nonnegative" CHECK ("rate_limits"."count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "releases" ADD CONSTRAINT "releases_moment_id_moments_id_fk" FOREIGN KEY ("moment_id") REFERENCES "public"."moments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "responses" ADD CONSTRAINT "responses_moment_id_moments_id_fk" FOREIGN KEY ("moment_id") REFERENCES "public"."moments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "moments_status_idx" ON "moments" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE INDEX "moments_reserve_idx" ON "moments" USING btree ("is_reserve") WHERE "moments"."is_reserve" and "moments"."status" = 'approved';--> statement-breakpoint
CREATE UNIQUE INDEX "releases_active_cycle_uq" ON "releases" USING btree ("cycle_date") WHERE "releases"."withdrawn_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "releases_active_moment_uq" ON "releases" USING btree ("moment_id") WHERE "releases"."withdrawn_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "releases_active_slot_uq" ON "releases" USING btree ("window_slot") WHERE "releases"."withdrawn_at" is null;--> statement-breakpoint
CREATE INDEX "releases_release_at_idx" ON "releases" USING btree ("release_at");--> statement-breakpoint
CREATE INDEX "responses_public_idx" ON "responses" USING btree ("moment_id","status","approved_at");--> statement-breakpoint
CREATE INDEX "responses_queue_idx" ON "responses" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE INDEX "reports_queue_idx" ON "reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "reports_target_idx" ON "reports" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "moderation_events_target_idx" ON "moderation_events" USING btree ("target_type","target_id","created_at");--> statement-breakpoint
CREATE INDEX "moderation_events_created_idx" ON "moderation_events" USING btree ("created_at");