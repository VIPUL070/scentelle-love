import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": fromRoot("./src"),
      // `server-only` throws when imported outside a React Server Component; tests run in plain Node.
      "server-only": fromRoot("./tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Fast, isolated unit tests live in tests/unit. tests/integration needs a real Postgres
    // (TEST_DATABASE_URL) and skips itself when that is not set.
    testTimeout: 15_000,
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts", "src/hooks/use-cart.ts"],
      exclude: ["src/lib/db.ts", "src/lib/auth.ts", "src/lib/uploadthing.ts", "src/lib/payments/*-client.ts", "src/lib/queries/**"],
      reporter: ["text", "html"],
    },
  },
});
