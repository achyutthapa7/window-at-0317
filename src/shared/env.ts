import { z } from "zod";

/**
 * Public (browser-exposed) environment configuration.
 *
 * Only `NEXT_PUBLIC_*` variables belong here. Next.js inlines them at build time,
 * and only when each one is referenced literally (`process.env.NEXT_PUBLIC_X`), so
 * the raw object below must list every variable by name.
 *
 * Server-only secrets go in `src/server/env.ts`, created when the first secret
 * appears (CP16, database).
 */
const publicEnvSchema = z.object({
  /** Canonical origin, used for metadata, canonical URLs and share links. */
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /**
   * Base URL for runtime 3D models, textures, posters and audio. It is `/assets`
   * (served from `public/assets`) during the prototype and a CDN origin before
   * launch. It has no trailing slash.
   */
  NEXT_PUBLIC_ASSET_BASE_URL: z
    .string()
    .min(1)
    .default("/assets")
    .refine((value) => !value.endsWith("/"), "must not end with a slash"),
  /** Cloudflare Turnstile site key. Unset → no widget (local dev and e2e only). */
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function parsePublicEnv(raw: Record<string, string | undefined>): PublicEnv {
  // Treat empty strings as unset, so an `.env` line like `KEY=` falls back to the default.
  const cleaned = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, value === "" ? undefined : value]),
  );
  const result = publicEnvSchema.safeParse(cleaned);
  if (!result.success) {
    throw new Error(`Invalid public environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_ASSET_BASE_URL: process.env.NEXT_PUBLIC_ASSET_BASE_URL,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
});
