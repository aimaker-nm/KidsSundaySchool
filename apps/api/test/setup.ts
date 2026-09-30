import { applyD1Migrations, env } from "cloudflare:test";

// Runs once per test file (before its tests) against that file's isolated D1 storage.
// With isolatedStorage (the default) each test's own writes are rolled back afterwards, so
// every test sees a freshly migrated database: schema from 0001, weeks 1-3 + 12 lessons from 0002/0003.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
