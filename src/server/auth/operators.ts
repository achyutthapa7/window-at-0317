import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { operators } from "@/server/db/schema";

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** True only for an allow-listed, non-revoked operator email. */
export async function isOperatorEmail(database: Database, email: string): Promise<boolean> {
  const [row] = await database
    .select({ email: operators.email })
    .from(operators)
    .where(and(eq(operators.email, normalizeEmail(email)), isNull(operators.revokedAt)))
    .limit(1);
  return Boolean(row);
}

export async function addOperator(database: Database, email: string): Promise<void> {
  await database
    .insert(operators)
    .values({ email: normalizeEmail(email) })
    .onConflictDoUpdate({ target: operators.email, set: { revokedAt: null } });
}

export async function revokeOperator(database: Database, email: string): Promise<void> {
  await database
    .update(operators)
    .set({ revokedAt: new Date() })
    .where(eq(operators.email, normalizeEmail(email)));
}
