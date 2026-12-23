import "server-only";
import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { db } from "@/server/db/client";
import * as schema from "@/server/db/schema";
import { isProductionDeploy, serverEnv } from "@/server/env";
import { publicEnv } from "@/shared/env";
import { isOperatorEmail, normalizeEmail } from "./operators";
import { deliverToOutbox } from "./outbox";

/**
 * Operator-only authentication (D9, D47). The allow-list is enforced three times:
 * no magic link is sent to a non-operator, no user is created for one, and no
 * session is created for one. `requireOperator()` re-checks on every request.
 */
function createAuth() {
  const env = serverEnv();
  const database = db();
  const github =
    env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET }
      : undefined;
  // Production email delivery waits on Q16; until then magic links exist only
  // outside production deployments (local dev and the e2e build).
  const magicLinkEnabled = !isProductionDeploy();

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: publicEnv.NEXT_PUBLIC_SITE_URL,
    basePath: "/api/auth",
    database: drizzleAdapter(database, { provider: "pg", schema }),
    telemetry: { enabled: false },
    session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 60 },
    socialProviders: github ? { github } : {},
    databaseHooks: {
      user: {
        create: {
          before: async (user) =>
            (await isOperatorEmail(database, user.email)) ? undefined : false,
        },
      },
      session: {
        create: {
          before: async (session) => {
            const [row] = await database
              .select({ email: schema.user.email })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId))
              .limit(1);
            const email = row?.email;
            return email && (await isOperatorEmail(database, email)) ? undefined : false;
          },
        },
      },
    },
    plugins: [
      ...(magicLinkEnabled
        ? [
            magicLink({
              expiresIn: 60 * 10,
              sendMagicLink: async ({ email, url }) => {
                // Silently drop non-operators: the response never reveals who is one.
                if (await isOperatorEmail(database, email))
                  deliverToOutbox(normalizeEmail(email), url);
              },
            }),
          ]
        : []),
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
const holder = globalThis as unknown as { __w0317Auth?: Auth };

/** Lazily created so builds that never touch auth need no database. */
export function auth(): Auth {
  holder.__w0317Auth ??= createAuth();
  return holder.__w0317Auth;
}

export const signInMethods = () => ({
  magicLink: !isProductionDeploy(),
  github: Boolean(serverEnv().GITHUB_CLIENT_ID),
});
