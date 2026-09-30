-- 0001_init.sql
-- Full schema for the KidsSundaySchool D1 (SQLite) database, as required by
-- packages/db/src/index.ts and apps/api/src/routes/*.
--
-- Consolidates the legacy ad-hoc files (see packages/db/legacy/):
--   schema.sql -> schema-update.sql -> schema-roles.sql -> schema-classes.sql -> schema-v3.sql
-- plus the objects that were only ever created by hand on the live database:
--   churches.slug, super_admins, password_reset_tokens.
--
-- Deliberate differences from the legacy files:
--   * students.teacher_id is nullable (legacy: NOT NULL). The code still writes
--     it in createStudent, but class_id is the real link. ON DELETE SET NULL so
--     deleteTeacher() cannot be blocked by the FK.
--   * classes.teacher_id is dropped (never read; teachers.class_id is the link).
--   * lessons.teaching_extra is part of the CREATE TABLE.
--   * Indexes added for the lookups the API actually performs.
--
-- Age groups are the four fixed buckets used across the app.

CREATE TABLE IF NOT EXISTS churches (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  slug       TEXT,                        -- subdomain / login-page slug (createChurch always sets it); UNIQUE via idx_churches_slug
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS super_admins (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS classes (
  id         TEXT PRIMARY KEY,
  church_id  TEXT NOT NULL REFERENCES churches(id),
  name       TEXT NOT NULL,
  age_group  TEXT NOT NULL CHECK (age_group IN ('0-4', '5-9', '10-12', '13-19')),
  class_code TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS teachers (
  id            TEXT PRIMARY KEY,
  church_id     TEXT NOT NULL REFERENCES churches(id),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'teacher',   -- 'admin' | 'teacher'
  age_group     TEXT NOT NULL CHECK (age_group IN ('0-4', '5-9', '10-12', '13-19')),
  class_id      TEXT,                              -- -> classes.id (no FK: deleteClass clears links afterwards)
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id           TEXT PRIMARY KEY,
  church_id    TEXT REFERENCES churches(id),
  class_id     TEXT,                               -- -> classes.id (no FK: deleteClass sets NULL afterwards)
  teacher_id   TEXT REFERENCES teachers(id) ON DELETE SET NULL,  -- legacy link, still written by createStudent
  name         TEXT NOT NULL,
  parent_name  TEXT NOT NULL DEFAULT '',
  parent_email TEXT NOT NULL DEFAULT '',
  age_group    TEXT NOT NULL CHECK (age_group IN ('0-4', '5-9', '10-12', '13-19')),
  magic_token  TEXT NOT NULL UNIQUE,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS weeks (
  id        INTEGER PRIMARY KEY,
  title     TEXT NOT NULL,
  theme     TEXT NOT NULL,
  big_truth TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lessons (
  id               TEXT PRIMARY KEY,
  week_id          INTEGER NOT NULL REFERENCES weeks(id),
  age_group        TEXT NOT NULL CHECK (age_group IN ('0-4', '5-9', '10-12', '13-19')),
  memory_verse     TEXT NOT NULL,
  memory_verse_ref TEXT NOT NULL,
  bible_teaching   TEXT NOT NULL,                  -- JSON array
  key_points       TEXT NOT NULL,                  -- JSON array
  life_application TEXT NOT NULL,
  youtube_url      TEXT,
  workbook         TEXT NOT NULL,                  -- JSON object
  teaching_extra   TEXT NOT NULL DEFAULT '{}'      -- JSON object (introduction, song, think_about_it, ...)
);

CREATE TABLE IF NOT EXISTS completions (
  id           TEXT PRIMARY KEY,
  student_id   TEXT NOT NULL REFERENCES students(id),
  week_id      INTEGER NOT NULL REFERENCES weeks(id),
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (student_id, week_id)
);

CREATE TABLE IF NOT EXISTS attendance (
  id         TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  class_id   TEXT NOT NULL,
  week_id    INTEGER NOT NULL,
  marked_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (student_id, class_id, week_id)
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES teachers(id),
  token      TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,                     -- unix seconds (compared against Date.now()/1000)
  used       INTEGER NOT NULL DEFAULT 0,           -- 0 | 1
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for the lookups performed by the API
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
-- password_reset_tokens.token is covered by its UNIQUE constraint.
