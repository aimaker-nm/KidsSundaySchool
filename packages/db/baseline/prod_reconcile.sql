-- prod_reconcile.sql  (ONE-TIME, for the EXISTING production database only)
--
-- Brings a database that was built from the legacy ad-hoc files
-- (packages/db/legacy/*.sql, plus whatever was added by hand) up to the
-- objects that migrations/0001_init.sql would have created, WITHOUT touching
-- existing data. Every statement here is idempotent (IF NOT EXISTS), so it is
-- safe to run more than once.
--
-- It deliberately lives outside migrations/ so `wrangler d1 migrations apply`
-- never picks it up. See migrations/README.md for the full baseline procedure,
-- including the two non-idempotent ALTERs that must be checked first.
--
-- NOT handled here (cannot be done without rebuilding tables; both are harmless):
--   * students.teacher_id stays NOT NULL on production (nullable on fresh DBs).
--   * classes.teacher_id (unused) stays on production (absent on fresh DBs).

CREATE TABLE IF NOT EXISTS super_admins (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES teachers(id),
  token      TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  used       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attendance (
  id         TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  class_id   TEXT NOT NULL,
  week_id    INTEGER NOT NULL,
  marked_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (student_id, class_id, week_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_churches_slug          ON churches (slug);
CREATE INDEX IF NOT EXISTS idx_teachers_church_id            ON teachers (church_id);
CREATE INDEX IF NOT EXISTS idx_teachers_class_id             ON teachers (class_id);
CREATE INDEX IF NOT EXISTS idx_classes_church_id             ON classes (church_id);
CREATE INDEX IF NOT EXISTS idx_students_church_id            ON students (church_id);
CREATE INDEX IF NOT EXISTS idx_students_class_id             ON students (class_id);
CREATE INDEX IF NOT EXISTS idx_students_teacher_id           ON students (teacher_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lessons_week_age       ON lessons (week_id, age_group);
CREATE INDEX IF NOT EXISTS idx_attendance_class_week         ON attendance (class_id, week_id);
CREATE INDEX IF NOT EXISTS idx_completions_student_id        ON completions (student_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_teacher ON password_reset_tokens (teacher_id);

-- Record the consolidated migrations as already applied so that
-- `wrangler d1 migrations apply kss-db --remote` starts from 0003 onwards.
CREATE TABLE IF NOT EXISTS d1_migrations (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT UNIQUE,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);
INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0001_init.sql');
INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0002_seed_weeks_and_lessons.sql');
