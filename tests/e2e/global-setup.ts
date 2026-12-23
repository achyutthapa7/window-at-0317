import { execFileSync } from "node:child_process";
import pg from "pg";

export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgres://w0317:w0317@localhost:54317/w0317_e2e";

export const E2E_OPERATOR_EMAIL = "operator@example.test";

/** Fresh, migrated, seeded e2e database before every run (local Docker only). */
export default async function globalSetup() {
  const url = new URL(E2E_DATABASE_URL);
  if (!url.pathname.endsWith("_e2e")) throw new Error("E2E database name must end with _e2e");
  const admin = new pg.Client({
    connectionString: E2E_DATABASE_URL.replace(/\/[^/]+$/, "/postgres"),
  });
  await admin.connect();
  const exists = await admin.query("select 1 from pg_database where datname = $1", [
    url.pathname.slice(1),
  ]);
  if (exists.rowCount === 0) await admin.query(`create database ${url.pathname.slice(1)}`);
  await admin.end();
  execFileSync("npx", ["tsx", "--conditions=react-server", "scripts/db.ts", "reset"], {
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    stdio: "inherit",
  });
  execFileSync(
    "npx",
    ["tsx", "--conditions=react-server", "scripts/db.ts", "operator-add", E2E_OPERATOR_EMAIL],
    { env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL }, stdio: "inherit" },
  );
  // Pre-create the operator's user row: parallel first sign-ins would otherwise race
  // to insert it (unique email) and one of them would fail.
  const client = new pg.Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  await client.query(
    `insert into "user" (id, name, email, email_verified) values ('e2e-operator', 'E2E operator', $1, true)
     on conflict (email) do nothing`,
    [E2E_OPERATOR_EMAIL],
  );
  await client.end();
}
