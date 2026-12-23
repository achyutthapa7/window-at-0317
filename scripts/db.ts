/**
 * Database CLI: `npm run db:migrate` / `npm run db:seed` / `npm run db:reset`,
 * and `npm run operator:add -- <email>` / `npm run operator:revoke -- <email>` (allow-list).
 * Run with `--conditions=react-server` so `server-only` modules load outside Next.
 */
import { existsSync } from "node:fs";

if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");

const { createDatabase } = await import("@/server/db/client");
const { runMigrations } = await import("@/server/db/migrate");
const { seed } = await import("@/server/db/seed");
const { serverEnv } = await import("@/server/env");
const { addOperator, revokeOperator } = await import("@/server/auth/operators");

const command = process.argv[2];
const url = serverEnv().DATABASE_URL;
const host = new URL(url).hostname;
if ((command === "reset" || command === "seed") && !["localhost", "127.0.0.1"].includes(host)) {
  throw new Error(`Refusing to ${command} a non-local database (${host}).`);
}

const database = createDatabase(url);
try {
  if (command === "reset") {
    await database.pool.query(
      "drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;",
    );
  }
  if (command === "migrate" || command === "reset") await runMigrations(database);
  if (command === "seed" || command === "reset") console.log(await seed(database));
  if (command === "operator-add" || command === "operator-revoke") {
    const email = process.argv[3];
    if (!email || !email.includes("@")) throw new Error(`Usage: db ${command} <email>`);
    await (command === "operator-add" ? addOperator : revokeOperator)(database, email);
  }
  if (!["migrate", "seed", "reset", "operator-add", "operator-revoke"].includes(command ?? "")) {
    throw new Error("Usage: db <migrate|seed|reset|operator-add|operator-revoke>");
  }
  console.log(`db ${command}: done`);
} finally {
  await database.pool.end();
}
