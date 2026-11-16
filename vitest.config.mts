import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Next.js provides this guard at build time; tests only need it to import.
      "server-only": path("./tests/helpers/empty.ts"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    // The first test in a file starts an in-memory Postgres.
    hookTimeout: 60_000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/app/api/webhook/route.ts",
        "src/modules/*/server/*.ts",
        "src/trpc/init.ts",
      ],
    },
  },
});
