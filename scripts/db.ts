/**
 * Database CLI: `npm run db:migrate` / `npm run db:seed` / `npm run db:reset`.
 * Run with `--conditions=react-server` so `server-only` modules load outside Next.
 */
import { existsSync } from "node:fs";

if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");

const { createDatabase } = await import("@/server/db/client");
const { runMigrations } = await import("@/server/db/migrate");
const { seed } = await import("@/server/db/seed");
const { serverEnv } = await import("@/server/env");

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
  if (!["migrate", "seed", "reset"].includes(command ?? "")) {
    throw new Error("Usage: db <migrate|seed|reset>");
  }
  console.log(`db ${command}: done`);
} finally {
  await database.pool.end();
}
