-- 0004_cleanup_orphans.sql
-- One-off data cleanup (DML only, idempotent: re-running deletes nothing new).
--
-- Before the delete fixes in packages/db/src/index.ts, deleting a class left its attendance
-- rows behind, and deleteChurchCascade only removed attendance whose class still existed.
-- attendance has no foreign keys, so those rows were never blocked. completions.student_id does
-- have an FK, but rows can still be orphaned on databases where foreign keys were not enforced
-- at the time of the delete. Works on both the fresh schema and the legacy production shape
-- (only attendance/completions/students/classes ids are referenced).

DELETE FROM attendance
WHERE class_id   NOT IN (SELECT id FROM classes)
   OR student_id NOT IN (SELECT id FROM students);

DELETE FROM completions
WHERE student_id NOT IN (SELECT id FROM students);
