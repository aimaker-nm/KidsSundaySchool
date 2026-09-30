ALTER TABLE students ADD COLUMN parent_name TEXT NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN parent_email TEXT NOT NULL DEFAULT '';
ALTER TABLE students ADD COLUMN church_id TEXT;
ALTER TABLE students ADD COLUMN class_id TEXT;

ALTER TABLE classes ADD COLUMN teacher_id TEXT;

CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  week_id INTEGER NOT NULL,
  marked_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(student_id, class_id, week_id)
);
