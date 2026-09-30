CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL REFERENCES churches(id),
  name TEXT NOT NULL,
  age_group TEXT NOT NULL CHECK (age_group IN ('0-4','5-9','10-12','13-19')),
  class_code TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

ALTER TABLE teachers ADD COLUMN class_id TEXT;
