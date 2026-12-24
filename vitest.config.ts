import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@content": fileURLToPath(new URL("./content", import.meta.url)),
      // `server-only` throws outside a React Server environment; it is a no-op in tests.
      "server-only": fileURLToPath(new URL("./tests/fixtures/empty.ts", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "content/**/*.test.ts", "tests/unit/**/*.test.{ts,tsx}"],
    environment: "node",
    // Component tests opt into the DOM per file with `// @vitest-environment jsdom`.
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
