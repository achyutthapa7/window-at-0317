import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { serverEnv } from "@/server/env";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDatabase>;

export function createDatabase(connectionString: string) {
  const pool = new Pool({ connectionString, max: 5 });
  return Object.assign(drizzle(pool, { schema, casing: "snake_case" }), { pool });
}

// One pool per server process; survive dev hot reloads.
const globalForDb = globalThis as unknown as { __w0317Db?: Database };

export function db(): Database {
  globalForDb.__w0317Db ??= createDatabase(serverEnv().DATABASE_URL);
  return globalForDb.__w0317Db;
}
