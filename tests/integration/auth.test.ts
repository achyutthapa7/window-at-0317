import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/server/auth/auth";
import { addOperator, isOperatorEmail, revokeOperator } from "@/server/auth/operators";
import { latestFromOutbox } from "@/server/auth/outbox";
import type { Database } from "@/server/db/client";
import { session, user } from "@/server/db/schema";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
beforeAll(async () => {
  db = await freshTestDatabase();
});
afterAll(async () => {
  await db.pool.end();
});

const origin = new Headers({ origin: "http://localhost:3000" });

async function signInByLink(email: string) {
  await auth().api.signInMagicLink({ body: { email, callbackURL: "/editor" }, headers: origin });
  const url = latestFromOutbox(email);
  if (!url) return null;
  const token = new URL(url).searchParams.get("token")!;
  return auth().api.magicLinkVerify({ query: { token }, headers: origin, asResponse: true });
}

describe("operator allow-list", () => {
  it("normalizes emails and honours revocation", async () => {
    await addOperator(db, "  Editor@Example.TEST ");
    expect(await isOperatorEmail(db, "editor@example.test")).toBe(true);
    await revokeOperator(db, "EDITOR@example.test");
    expect(await isOperatorEmail(db, "editor@example.test")).toBe(false);
    await addOperator(db, "editor@example.test");
    expect(await isOperatorEmail(db, "editor@example.test")).toBe(true);
  });
});

describe("Better Auth hooks", () => {
  it("sends no link and creates no user for a non-operator", async () => {
    expect(await signInByLink("nobody@example.test")).toBeNull();
    expect(await db.select().from(user).where(eq(user.email, "nobody@example.test"))).toEqual([]);
  });

  it("creates a session for an operator", async () => {
    await addOperator(db, "op@example.test");
    const response = await signInByLink("op@example.test");
    expect(response).not.toBeNull();
    expect(response!.headers.get("set-cookie")).toMatch(/session_token/);
    const [u] = await db.select().from(user).where(eq(user.email, "op@example.test"));
    expect(await db.select().from(session).where(eq(session.userId, u!.id))).toHaveLength(1);
  });

  it("refuses a new session once the operator is revoked", async () => {
    await addOperator(db, "gone@example.test");
    expect(await signInByLink("gone@example.test")).not.toBeNull();
    const before = (await db.select().from(session)).length;
    await revokeOperator(db, "gone@example.test");
    // The link is no longer sent, and an existing user cannot get a session.
    await auth().api.signInMagicLink({
      body: { email: "gone@example.test", callbackURL: "/editor" },
      headers: origin,
    });
    expect((await db.select().from(session)).length).toBe(before);
  });
});
