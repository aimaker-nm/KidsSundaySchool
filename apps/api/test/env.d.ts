import type { D1Migration } from "cloudflare:test";
import type { Env } from "../src/index";

declare module "cloudflare:test" {
  // `env` in tests carries the Worker's bindings (see vitest.config.mts) plus the migration list.
  interface ProvidedEnv extends Env {
    TEST_MIGRATIONS: D1Migration[];
  }
}
