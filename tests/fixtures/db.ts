import { createDatabase, type Database } from "@/server/db/client";
import { runMigrations } from "@/server/db/migrate";

const DEFAULT_TEST_URL = "postgres://w0317:w0317@localhost:54317/w0317_test";

/**
 * Fresh, migrated test database. Refuses anything whose name does not end in
 * `_test`, so a misconfigured env can never wipe a real database (06 §5).
 */
export async function freshTestDatabase(): Promise<Database> {
  const url = process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_URL;
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith("_test")) throw new Error(`Refusing to use non-test database "${name}".`);

  const database = createDatabase(url);
  await database.pool.query(
    "drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;",
  );
  await runMigrations(database);
  return database;
}

/** Postgres error code of a rejected promise (e.g. 23505 unique, 23514 check). */
export async function pgErrorCode(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
    return undefined;
  } catch (error) {
    const cause = (error as { cause?: { code?: string }; code?: string }).cause ?? error;
    return (cause as { code?: string }).code;
  }
}
