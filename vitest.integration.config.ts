import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** DB-backed tests. Requires `npm run db:up`. Uses the disposable w0317_test database only. */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws outside a React Server environment; it is a no-op in tests.
      "server-only": fileURLToPath(new URL("./tests/fixtures/empty.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    environment: "node",
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? "postgres://w0317:w0317@localhost:54317/w0317_test",
    },
    fileParallelism: false,
    hookTimeout: 30_000,
  },
});
