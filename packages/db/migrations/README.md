# D1 migrations for `kss-db`

Ordered, reproducible schema for the KidsSundaySchool Cloudflare D1 (SQLite)
database. Applied in order to an **empty** database they produce exactly the
schema and seed data that `packages/db/src/index.ts` and
`apps/api/src/routes/*` expect.

| File | Contents |
| --- | --- |
| `0001_init.sql` | All tables and indexes: `churches` (incl. `slug`), `super_admins`, `classes`, `teachers`, `students`, `weeks`, `lessons` (incl. `teaching_extra`), `completions`, `attendance`, `password_reset_tokens`. |
| `0002_seed_weeks_and_lessons.sql` | Weeks 1-3 and the 12 lessons (3 weeks x 4 age groups), `teaching_extra` included. Uses `INSERT OR IGNORE`, so it is safe on a DB that already has them. |

The six ad-hoc files that used to live in `packages/db/src/` (`schema.sql`,
`lessons-seed.sql`, `schema-update.sql`, `schema-roles.sql`,
`schema-classes.sql`, `schema-v3.sql`) are **superseded** by these migrations
and kept only for reference in `packages/db/legacy/`. Do not run them.

## 1. Point wrangler at this directory

`wrangler d1 migrations` looks for a `migrations/` folder next to the config
file by default. The API's config is `apps/api/wrangler.toml`, so add
`migrations_dir` to the D1 binding there (path is relative to the toml file):

```toml
[[d1_databases]]
binding = "DB"
database_name = "kss-db"
database_id = "b95345e1-64cf-48fc-b821-f09676951b0a"
migrations_dir = "../../packages/db/migrations"
```

All commands below are run from `apps/api/` and assume that line is present.
(Until it is, add `--config <toml>` pointing at a copy of `wrangler.toml` that
has it, or the CLI will report `No migrations present`.)

## 2. Fresh database (local dev, a new environment, a rebuilt DB)

```sh
cd apps/api
npx wrangler d1 migrations list  kss-db --local     # see what is pending
npx wrangler d1 migrations apply kss-db --local     # apply 0001, 0002, ...
```

For a brand-new remote database (one that has **never** had the legacy files
run against it) the same command with `--remote` is all that is needed:

```sh
npx wrangler d1 migrations apply kss-db --remote
```

Re-running `apply` is a no-op ("No migrations to apply!"): wrangler records
each applied file in the `d1_migrations` table.

## 3. One-time baseline of the EXISTING production database

The live `kss-db` was built by hand from the legacy files plus some ad-hoc
`ALTER`/`CREATE` commands, so it already has (most of) the schema but no
`d1_migrations` table. Running `migrations apply --remote` as-is would try to
run `0001_init.sql` against it. `0001` is written with `IF NOT EXISTS` and
would not destroy anything, but the existing tables would keep their legacy
shape and the run would be misleading. The safe path is to **reconcile, then
mark 0001/0002 as applied**, so that only future migrations (`0003_...`) ever
run against production.

Nothing in this procedure drops or rewrites data. `baseline/prod_reconcile.sql`
contains only `CREATE ... IF NOT EXISTS` / `INSERT OR IGNORE` statements and is
safe to run repeatedly. It lives outside `migrations/` on purpose so wrangler
never treats it as a migration.

### Step 0. Back up

```sh
cd apps/api
npx wrangler d1 export kss-db --remote --output ../../kss-db-backup-$(date +%Y%m%d).sql
```

### Step 1. Check the two things the reconcile script cannot add idempotently

SQLite has no `ADD COLUMN IF NOT EXISTS`, so confirm these exist before
continuing (all three numbers should be as shown):

```sh
npx wrangler d1 execute kss-db --remote --command "
SELECT 'churches.slug' AS col, COUNT(*) AS present FROM pragma_table_info('churches') WHERE name='slug'
UNION ALL SELECT 'lessons.teaching_extra', COUNT(*) FROM pragma_table_info('lessons') WHERE name='teaching_extra'
UNION ALL SELECT 'dup lessons (must be 0)', COUNT(*) FROM (SELECT week_id, age_group FROM lessons GROUP BY 1,2 HAVING COUNT(*)>1)"
```

Expected: `churches.slug = 1`, `lessons.teaching_extra = 1`, `dup lessons = 0`.

Only if a column is reported as `0`, add it (each is a one-off):

```sh
# only if churches.slug = 0
npx wrangler d1 execute kss-db --remote --command "ALTER TABLE churches ADD COLUMN slug TEXT"
# only if lessons.teaching_extra = 0
npx wrangler d1 execute kss-db --remote --command "ALTER TABLE lessons ADD COLUMN teaching_extra TEXT NOT NULL DEFAULT '{}'"
```

If `dup lessons` is not `0`, delete the duplicate `lessons` rows first;
otherwise the unique index `idx_lessons_week_age` in the reconcile script will
fail (and the whole script is skipped).

Also confirm the legacy `role`, `class_id`, `parent_*`, `church_id` columns
are present (they will be if `schema-roles/classes/v3.sql` were run):

```sh
npx wrangler d1 execute kss-db --remote --command "PRAGMA table_info('teachers')"
npx wrangler d1 execute kss-db --remote --command "PRAGMA table_info('students')"
```

### Step 2. Reconcile and mark 0001/0002 as applied

```sh
npx wrangler d1 execute kss-db --remote --file ../../packages/db/baseline/prod_reconcile.sql
```

This creates any missing tables (`super_admins`, `password_reset_tokens`,
`attendance`), all the indexes from `0001`, the `d1_migrations` bookkeeping
table, and inserts the rows `0001_init.sql` and `0002_seed_weeks_and_lessons.sql`
into it.

### Step 3. Verify

```sh
npx wrangler d1 migrations list kss-db --remote
# expected: "No migrations to apply!"

npx wrangler d1 execute kss-db --remote --command "SELECT * FROM d1_migrations"
# expected: 0001_init.sql and 0002_seed_weeks_and_lessons.sql
```

From now on, every new file `NNNN_*.sql` added here is applied with
`npx wrangler d1 migrations apply kss-db --remote`.

### Known, harmless differences between production and a fresh DB

These cannot be changed on production without rebuilding tables and do not
affect the application code:

* `students.teacher_id` is `NOT NULL` on production; nullable (with
  `ON DELETE SET NULL`) on fresh databases.
* `classes.teacher_id` still exists on production (never read by the code);
  absent on fresh databases.
* On production `churches.slug` uniqueness comes from `idx_churches_slug`
  created by the reconcile script; on fresh databases the same index is created
  by `0001`. Rows created before the slug existed may have `slug = NULL`;
  SQLite allows multiple NULLs in a unique index.

## 4. Adding a migration

1. Create `NNNN_short_description.sql` with the next zero-padded number
   (`npx wrangler d1 migrations create kss-db short_description` does this for
   you when `migrations_dir` is configured).
2. Plain SQLite DDL/DML only. No `BEGIN`/`COMMIT` (wrangler/D1 handle
   batching). `ALTER TABLE ... ADD COLUMN` is fine; column drops/type changes
   need the SQLite "create new table, copy, drop, rename" dance.
3. Test locally: `npx wrangler d1 migrations apply kss-db --local`.
4. Never edit `0001`/`0002` (or any already-applied file) once it has been
   applied to production; add a new file instead.

## 5. Local rehearsal of the baseline (no remote access needed)

To dry-run the whole Section 3 procedure against a throwaway local DB that
mimics production, replace `--remote` with
`--local --persist-to /some/scratch/dir` in every command, first loading the
legacy files in order with
`npx wrangler d1 execute kss-db --local --persist-to <dir> --file ../../packages/db/legacy/<file>`
(`schema.sql`, `lessons-seed.sql`, `schema-update.sql`, `schema-roles.sql`,
`schema-classes.sql`, `schema-v3.sql`). This was done when these migrations
were written; after `prod_reconcile.sql`, `migrations list` reported
"No migrations to apply!" and all 12 lessons were intact.
