import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineWorkersConfig, readD1Migrations } from "@cloudflare/vitest-pool-workers/config";

/**
 * Tests run inside workerd (Miniflare) with a real D1 database. The migrations in
 * packages/db/migrations are read here and applied by test/setup.ts, so every test file
 * starts from the exact schema + seed data production has. Bindings below stand in for the
 * `wrangler secret`s; APP_BASE_URL comes from wrangler.toml [vars].
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsPath = path.resolve(here, "../../packages/db/migrations");

export default defineWorkersConfig(async () => {
  const migrations = await readD1Migrations(migrationsPath);
  return {
    test: {
      include: ["test/**/*.test.ts"],
      setupFiles: ["./test/setup.ts"],
      poolOptions: {
        workers: {
          wrangler: { configPath: "./wrangler.toml" },
          miniflare: {
            bindings: {
              JWT_SECRET: "test-jwt-secret",
              BREVO_API_KEY: "test-brevo-key",
              SETUP_SECRET: "test-setup-secret",
              TEST_MIGRATIONS: migrations,
            },
          },
        },
      },
    },
  };
});
