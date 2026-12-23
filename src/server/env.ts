import "server-only";
import { z } from "zod";

/**
 * Server-only environment. Never import from client code; the `server-only`
 * import makes that a build error. Public variables live in `src/shared/env.ts`.
 */

/** A real deployment (not local dev, not the ENABLE_LAB e2e build). */
export const isProductionDeploy = () =>
  process.env.NODE_ENV === "production" && process.env.ENABLE_LAB !== "1";

const DEV_ABUSE_SECRET = "dev-only-abuse-hash-secret-not-for-production";
const DEV_AUTH_SECRET = "dev-only-better-auth-secret-not-for-production";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a postgres:// connection string"),
  /** HMAC secret for hashing requester IPs (rate limits, abuse correlation). */
  ABUSE_HASH_SECRET: z.string().min(32, "must be at least 32 characters"),
  /**
   * Cloudflare Turnstile secret. Optional outside production deployments: when it
   * is unset there, bot verification is skipped (local dev and e2e builds).
   */
  TURNSTILE_SECRET_KEY: z.string().min(1).optional(),
  /** Better Auth signing secret (operator sessions). Required in production. */
  BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
  /** Optional GitHub OAuth app for operator sign-in (Q16). Both or neither. */
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
  /** Bearer secret for the cron route (release guard). Required in production. */
  CRON_SECRET: z.string().min(16, "must be at least 16 characters").optional(),
  /** Optional operator alert webhook (Slack/Discord-compatible), Q17. */
  ALERT_WEBHOOK_URL: z.url().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
  raw: Record<string, string | undefined>,
  { production = false }: { production?: boolean } = {},
): ServerEnv {
  const input = {
    ...raw,
    ABUSE_HASH_SECRET: raw.ABUSE_HASH_SECRET || (production ? undefined : DEV_ABUSE_SECRET),
    TURNSTILE_SECRET_KEY: raw.TURNSTILE_SECRET_KEY || undefined,
    BETTER_AUTH_SECRET: raw.BETTER_AUTH_SECRET || (production ? undefined : DEV_AUTH_SECRET),
    GITHUB_CLIENT_ID: raw.GITHUB_CLIENT_ID || undefined,
    GITHUB_CLIENT_SECRET: raw.GITHUB_CLIENT_SECRET || undefined,
    CRON_SECRET: raw.CRON_SECRET || undefined,
    ALERT_WEBHOOK_URL: raw.ALERT_WEBHOOK_URL || undefined,
  };
  const result = serverEnvSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`Invalid server environment configuration:\n${z.prettifyError(result.error)}`);
  }
  if (production && !result.data.TURNSTILE_SECRET_KEY) {
    throw new Error("Invalid server environment configuration: TURNSTILE_SECRET_KEY is required.");
  }
  if (production && !result.data.CRON_SECRET) {
    throw new Error("Invalid server environment configuration: CRON_SECRET is required.");
  }
  if (Boolean(result.data.GITHUB_CLIENT_ID) !== Boolean(result.data.GITHUB_CLIENT_SECRET)) {
    throw new Error(
      "Invalid server environment configuration: set both GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or neither.",
    );
  }
  return result.data;
}

let cached: ServerEnv | undefined;

/** Lazily validated, so builds that never touch the DB do not need DATABASE_URL. */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(
    {
      DATABASE_URL: process.env.DATABASE_URL,
      ABUSE_HASH_SECRET: process.env.ABUSE_HASH_SECRET,
      TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
      BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
      GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
      GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
      CRON_SECRET: process.env.CRON_SECRET,
      ALERT_WEBHOOK_URL: process.env.ALERT_WEBHOOK_URL,
    },
    { production: isProductionDeploy() },
  );
  return cached;
}
