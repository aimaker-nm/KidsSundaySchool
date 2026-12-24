export type D1Database = import("@cloudflare/workers-types").D1Database;

/* ─── SUPER ADMINS ─── */

export async function getSuperAdminByEmail(db: D1Database, email: string) {
  return db.prepare("SELECT * FROM super_admins WHERE email = ?").bind(email).first();
}

export async function countSuperAdmins(db: D1Database): Promise<number> {
  const r = await db.prepare("SELECT COUNT(*) as c FROM super_admins").first<{ c: number }>();
  return r?.c ?? 0;
}

export async function createSuperAdmin(
  db: D1Database,
  { name, email, passwordHash }: { name: string; email: string; passwordHash: string }
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO super_admins (id, name, email, password_hash) VALUES (?, ?, ?, ?)")
    .bind(id, name, email, passwordHash)
    .run();
  return id;
}

export async function getAllChurchesWithStats(db: D1Database) {
  return db.prepare(`
    SELECT
      ch.id, ch.name, ch.slug, ch.created_at,
      (SELECT email FROM teachers WHERE church_id = ch.id AND role = 'admin' LIMIT 1) as admin_email,
      (SELECT name  FROM teachers WHERE church_id = ch.id AND role = 'admin' LIMIT 1) as admin_name,
      (SELECT COUNT(*) FROM teachers WHERE church_id = ch.id AND role = 'teacher') as teacher_count,
      (SELECT COUNT(*) FROM students  WHERE church_id = ch.id) as student_count,
      (SELECT COUNT(*) FROM classes   WHERE church_id = ch.id) as class_count
    FROM churches ch
    ORDER BY ch.created_at DESC
  `).all();
}

export async function getAllLessons(db: D1Database) {
  return db.prepare("SELECT id, week_id, age_group, memory_verse_ref, youtube_url FROM lessons ORDER BY week_id, age_group").all();
}

export async function updateLesson(
  db: D1Database,
  weekId: number,
  ageGroup: string,
  fields: {
    memory_verse?: string;
    memory_verse_ref?: string;
    bible_teaching?: string;
    key_points?: string;
    life_application?: string;
    /** A YouTube link, "upload:<R2 key>", or null for no video. */
    youtube_url?: string | null;
    workbook?: string;
    teaching_extra?: string;
  }
) {
  const sets: string[] = [];
  const vals: any[] = [];
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) { sets.push(`${k} = ?`); vals.push(v); }
  }
  if (sets.length === 0) return;
  vals.push(weekId, ageGroup);
  return db.prepare(`UPDATE lessons SET ${sets.join(", ")} WHERE week_id = ? AND age_group = ?`).bind(...vals).run();
}

/* ─── WEEKS & LESSONS ─── */

export async function getWeek(db: D1Database, weekId: number) {
  return db.prepare("SELECT * FROM weeks WHERE id = ?").bind(weekId).first();
}

export async function getAllWeeks(db: D1Database) {
  return db.prepare("SELECT * FROM weeks ORDER BY id").all();
}

export async function getLatestWeek(db: D1Database) {
  return db.prepare("SELECT * FROM weeks ORDER BY id DESC LIMIT 1").first();
}

export async function getLessonByWeekAndAgeGroup(db: D1Database, weekId: number, ageGroup: string) {
  return db.prepare("SELECT * FROM lessons WHERE week_id = ? AND age_group = ?").bind(weekId, ageGroup).first();
}

/* ─── TEACHERS ─── */

export async function getTeacherByEmail(db: D1Database, email: string) {
  return db.prepare("SELECT * FROM teachers WHERE email = ?").bind(email).first();
}

export async function getTeacherById(db: D1Database, id: string) {
  return db.prepare("SELECT * FROM teachers WHERE id = ?").bind(id).first();
}

export async function getTeachersByChurch(db: D1Database, churchId: string) {
  return db
    .prepare("SELECT id, name, email, role, age_group, class_id FROM teachers WHERE church_id = ? ORDER BY created_at")
    .bind(churchId)
    .all();
}

export async function createAdminTeacher(
  db: D1Database,
  { churchId, name, email, passwordHash }: { churchId: string; name: string; email: string; passwordHash: string }
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO teachers (id, church_id, name, email, password_hash, role, age_group) VALUES (?, ?, ?, ?, ?, 'admin', '0-4')")
    .bind(id, churchId, name, email, passwordHash)
    .run();
  return id;
}

export async function createTeacher(
  db: D1Database,
  { churchId, name, email, passwordHash, ageGroup }: {
    churchId: string; name: string; email: string; passwordHash: string; ageGroup: string;
  }
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO teachers (id, church_id, name, email, password_hash, role, age_group) VALUES (?, ?, ?, ?, ?, 'teacher', ?)")
    .bind(id, churchId, name, email, passwordHash, ageGroup)
    .run();
  return id;
}

/**
 * Delete a teacher of `churchId` together with the rows that reference it. Returns true when a
 * teacher was deleted, false when no such teacher exists in this church (nothing is changed).
 *
 * Dependents handled, in one atomic batch:
 *  - password_reset_tokens.teacher_id (FK → teachers, no cascade) are deleted.
 *  - students.teacher_id (legacy link, FK → teachers). On a fresh DB it is nullable with
 *    ON DELETE SET NULL, but on production it is still NOT NULL with no ON DELETE action, so the
 *    students are re-pointed to another teacher of the same church (the admin first). If there is
 *    no other teacher the value is left as is (fresh DB: SET NULL takes over).
 *  - teachers.class_id / classes.teacher_id have no FK and need nothing.
 */
export async function deleteTeacher(db: D1Database, teacherId: string, churchId: string): Promise<boolean> {
  const exists = await db
    .prepare("SELECT 1 FROM teachers WHERE id = ? AND church_id = ? AND role <> 'admin'")
    .bind(teacherId, churchId)
    .first();
  if (!exists) return false;
  const res = await db.batch([
    db.prepare("DELETE FROM password_reset_tokens WHERE teacher_id = ?").bind(teacherId),
    db.prepare(`
      UPDATE students
      SET teacher_id = COALESCE(
        (SELECT id FROM teachers
          WHERE church_id = ? AND id <> ?
          ORDER BY (role = 'admin') DESC, created_at
          LIMIT 1),
        teacher_id)
      WHERE teacher_id = ?
    `).bind(churchId, teacherId, teacherId),
    db.prepare("DELETE FROM teachers WHERE id = ? AND church_id = ?").bind(teacherId, churchId),
  ]);
  return (res[2].meta?.changes ?? 0) > 0;
}

/**
 * Link (or unlink with null) a teacher to a class. Both the teacher and the class must belong to
 * `churchId`; returns false (and changes nothing) otherwise.
 */
export async function linkTeacherToClass(
  db: D1Database,
  teacherId: string,
  classId: string | null,
  churchId: string
): Promise<boolean> {
  if (classId !== null) {
    const cls = await getClassById(db, classId, churchId);
    if (!cls) return false;
  }
  const res = await db
    .prepare("UPDATE teachers SET class_id = ? WHERE id = ? AND church_id = ?")
    .bind(classId, teacherId, churchId)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

/**
 * Session check for authMiddleware: does the account behind a JWT still exist with the same
 * church and role? One primary-key lookup.
 */
export async function accountExists(
  db: D1Database,
  { id, role, churchId }: { id: string; role: string; churchId: string }
): Promise<boolean> {
  const row = role === "superadmin"
    ? await db.prepare("SELECT 1 AS ok FROM super_admins WHERE id = ?").bind(id).first()
    : await db
        .prepare("SELECT 1 AS ok FROM teachers WHERE id = ? AND church_id = ? AND COALESCE(role, 'teacher') = ?")
        .bind(id, churchId, role)
        .first();
  return row !== null;
}

/* ─── CHURCHES ─── */

export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

export async function getChurchBySlug(db: D1Database, slug: string) {
  return db.prepare("SELECT * FROM churches WHERE slug = ?").bind(slug).first();
}

export async function getChurchByName(db: D1Database, name: string) {
  return db.prepare("SELECT * FROM churches WHERE LOWER(name) = LOWER(?)").bind(name.trim()).first();
}

export async function getChurchById(db: D1Database, id: string) {
  return db.prepare(`
    SELECT ch.*,
           (SELECT t.name FROM teachers t WHERE t.church_id = ch.id AND t.role = 'admin' ORDER BY t.created_at LIMIT 1) AS admin_name
    FROM churches ch WHERE ch.id = ?
  `).bind(id).first();
}

export async function updateChurch(
  db: D1Database,
  id: string,
  name: string,
  slug: string
) {
  return db.prepare("UPDATE churches SET name = ?, slug = ? WHERE id = ?").bind(name, slug, id).run();
}

/**
 * Delete a church and everything that belongs to it, children before parents, in one atomic batch.
 * "Its students" also covers legacy rows with church_id NULL whose teacher_id points at one of the
 * church's teachers (students.church_id was added later and is nullable); those would otherwise
 * block the teachers delete through the legacy students.teacher_id FK.
 */
export async function deleteChurchCascade(db: D1Database, churchId: string) {
  const churchStudents = `
    SELECT id FROM students
    WHERE church_id = ?
       OR (church_id IS NULL AND teacher_id IN (SELECT id FROM teachers WHERE church_id = ?))`;
  await db.batch([
    db.prepare(`
      DELETE FROM attendance
      WHERE class_id IN (SELECT id FROM classes WHERE church_id = ?)
         OR student_id IN (${churchStudents})
    `).bind(churchId, churchId, churchId),
    db.prepare(`DELETE FROM completions WHERE student_id IN (${churchStudents})`).bind(churchId, churchId),
    db.prepare(`DELETE FROM password_reset_tokens WHERE teacher_id IN (SELECT id FROM teachers WHERE church_id = ?)`).bind(churchId),
    db.prepare(`DELETE FROM students WHERE id IN (${churchStudents})`).bind(churchId, churchId),
    db.prepare("DELETE FROM classes  WHERE church_id = ?").bind(churchId),
    db.prepare("DELETE FROM teachers WHERE church_id = ?").bind(churchId),
    db.prepare("DELETE FROM churches WHERE id = ?").bind(churchId),
  ]);
}

export async function createChurch(db: D1Database, name: string): Promise<{ id: string; slug: string }> {
  const id = crypto.randomUUID();
  const baseSlug = slugify(name) || "church";
  // Make slug unique by appending short ID suffix if base slug is taken
  const existing = await db.prepare("SELECT id FROM churches WHERE slug = ?").bind(baseSlug).first();
  const slug = existing ? `${baseSlug}-${id.slice(0, 6)}` : baseSlug;
  await db.prepare("INSERT INTO churches (id, name, slug) VALUES (?, ?, ?)").bind(id, name, slug).run();
  return { id, slug };
}

/* ─── CLASSES ─── */

export async function getClassesByChurch(db: D1Database, churchId: string) {
  return db
    .prepare(`
      SELECT cl.*,
             t.id   as teacher_id,
             t.name as teacher_name,
             t.email as teacher_email,
             (SELECT COUNT(*) FROM students s WHERE s.class_id = cl.id) as student_count
      FROM classes cl
      LEFT JOIN teachers t ON t.class_id = cl.id AND t.role = 'teacher'
      WHERE cl.church_id = ?
      ORDER BY cl.created_at
    `)
    .bind(churchId)
    .all();
}

export async function getClassCountByChurch(db: D1Database, churchId: string): Promise<number> {
  const r = await db
    .prepare("SELECT COUNT(*) as count FROM classes WHERE church_id = ?")
    .bind(churchId)
    .first<{ count: number }>();
  return r?.count ?? 0;
}

export async function createClass(
  db: D1Database,
  { churchId, name, ageGroup }: { churchId: string; name: string; ageGroup: string }
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO classes (id, church_id, name, age_group, class_code) VALUES (?, ?, ?, ?, ?)")
    .bind(id, churchId, name, ageGroup, ageGroup.toUpperCase().replace("-", ""))
    .run();
  return id;
}

/**
 * Create a class and (optionally) its teacher in one atomic batch, so a failing teacher insert
 * (e.g. duplicate email) leaves no class behind. The teacher is linked via teachers.class_id.
 */
export async function createClassWithTeacher(
  db: D1Database,
  { churchId, name, ageGroup, teacher }: {
    churchId: string; name: string; ageGroup: string;
    teacher?: { name: string; email: string; passwordHash: string };
  }
): Promise<{ classId: string; teacherId: string | null }> {
  const classId = crypto.randomUUID();
  const teacherId = teacher ? crypto.randomUUID() : null;
  const stmts = [
    db.prepare("INSERT INTO classes (id, church_id, name, age_group, class_code) VALUES (?, ?, ?, ?, ?)")
      .bind(classId, churchId, name, ageGroup, ageGroup.toUpperCase().replace("-", "")),
  ];
  if (teacher && teacherId) {
    stmts.push(
      db.prepare("INSERT INTO teachers (id, church_id, name, email, password_hash, role, age_group, class_id) VALUES (?, ?, ?, ?, ?, 'teacher', ?, ?)")
        .bind(teacherId, churchId, teacher.name, teacher.email, teacher.passwordHash, ageGroup, classId),
    );
  }
  await db.batch(stmts);
  return { classId, teacherId };
}

/**
 * Delete a class of `churchId` and detach everything that points at it, in one atomic batch:
 * its attendance rows are deleted, students.class_id / teachers.class_id links are cleared
 * (none of these have an FK, so this only prevents orphans). Returns false when the class is
 * not in this church (nothing is changed).
 */
export async function deleteClass(db: D1Database, classId: string, churchId: string): Promise<boolean> {
  const inChurch = "IN (SELECT id FROM classes WHERE id = ? AND church_id = ?)";
  const res = await db.batch([
    db.prepare(`DELETE FROM attendance WHERE class_id ${inChurch}`).bind(classId, churchId),
    db.prepare(`UPDATE students SET class_id = NULL WHERE class_id ${inChurch}`).bind(classId, churchId),
    db.prepare(`UPDATE teachers SET class_id = NULL WHERE class_id ${inChurch}`).bind(classId, churchId),
    db.prepare("DELETE FROM classes WHERE id = ? AND church_id = ?").bind(classId, churchId),
  ]);
  return (res[3].meta?.changes ?? 0) > 0;
}

/** Fetch a class, scoped to its church. Returns null when the class is not in `churchId`. */
export async function getClassById(db: D1Database, classId: string, churchId: string) {
  return db.prepare("SELECT * FROM classes WHERE id = ? AND church_id = ?").bind(classId, churchId).first();
}

/* ─── STUDENTS ─── */

export async function getStudentsByChurch(db: D1Database, churchId: string) {
  return db
    .prepare(`
      SELECT s.*, cl.name as class_name, cl.age_group as class_age_group
      FROM students s
      LEFT JOIN classes cl ON cl.id = s.class_id
      WHERE s.church_id = ?
      ORDER BY s.name
    `)
    .bind(churchId)
    .all();
}

export async function getStudentsByClass(db: D1Database, classId: string, churchId: string) {
  return db
    .prepare("SELECT * FROM students WHERE class_id = ? AND church_id = ? ORDER BY name")
    .bind(classId, churchId)
    .all();
}

/** A single student, only if they are currently in `classId`. */
export async function getStudentInClass(db: D1Database, studentId: string, classId: string) {
  return db
    .prepare("SELECT * FROM students WHERE id = ? AND class_id = ?")
    .bind(studentId, classId)
    .first();
}

export async function unassignStudentsFromClass(db: D1Database, classId: string, churchId: string) {
  return db
    .prepare("UPDATE students SET class_id = NULL WHERE class_id = ? AND church_id = ?")
    .bind(classId, churchId)
    .run();
}

export async function getStudentsByTeacher(db: D1Database, teacherId: string) {
  return db
    .prepare(`
      SELECT s.id, s.name, s.age_group, s.class_id FROM students s
      JOIN teachers t ON t.class_id = s.class_id
      WHERE t.id = ?
      ORDER BY s.name
    `)
    .bind(teacherId)
    .all();
}

export async function createStudent(
  db: D1Database,
  { churchId, name, parentName, parentEmail, ageGroup }: {
    churchId: string; name: string; parentName: string; parentEmail: string; ageGroup: string;
  }
): Promise<{ id: string; magicToken: string }> {
  const id = crypto.randomUUID();
  const magicToken = crypto.randomUUID();
  const anyTeacher = await db
    .prepare("SELECT id FROM teachers WHERE church_id = ? ORDER BY (role = 'admin') DESC, created_at LIMIT 1")
    .bind(churchId)
    .first<{ id: string }>();
  if (!anyTeacher) throw new Error("Church has no teachers — cannot create student");
  await db
    .prepare(`INSERT INTO students (id, church_id, name, parent_name, parent_email, age_group, magic_token, teacher_id)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, churchId, name, parentName, parentEmail, ageGroup, magicToken, anyTeacher.id)
    .run();
  return { id, magicToken };
}

/**
 * Assign (or unassign with null) a student to a class. Both must belong to `churchId`;
 * returns false (and changes nothing) otherwise.
 */
export async function assignStudentToClass(
  db: D1Database,
  studentId: string,
  classId: string | null,
  churchId: string
): Promise<boolean> {
  if (classId !== null) {
    const cls = await getClassById(db, classId, churchId);
    if (!cls) return false;
  }
  const res = await db
    .prepare("UPDATE students SET class_id = ? WHERE id = ? AND church_id = ?")
    .bind(classId, studentId, churchId)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

/**
 * Assign each unclassed student to the class matching their age group (if one exists).
 * Returns how many students were assigned by this call and how many remain without a class.
 */
export async function autoAssignStudentsByAge(
  db: D1Database,
  churchId: string
): Promise<{ assigned: number; unassigned: number }> {
  const res = await db
    .prepare(`
      UPDATE students
      SET class_id = (
        SELECT id FROM classes
        WHERE church_id = students.church_id
          AND age_group = students.age_group
        LIMIT 1
      )
      WHERE church_id = ?
        AND class_id IS NULL
        AND EXISTS (
          SELECT 1 FROM classes WHERE church_id = ? AND age_group = students.age_group
        )
    `)
    .bind(churchId, churchId)
    .run();
  const left = await db
    .prepare("SELECT COUNT(*) as c FROM students WHERE church_id = ? AND class_id IS NULL")
    .bind(churchId)
    .first<{ c: number }>();
  return { assigned: res.meta?.changes ?? 0, unassigned: left?.c ?? 0 };
}

export async function updateStudent(
  db: D1Database,
  studentId: string,
  churchId: string,
  fields: { name?: string; parentName?: string; parentEmail?: string; ageGroup?: string }
) {
  const sets: string[] = [];
  const vals: any[] = [];
  if (fields.name        !== undefined) { sets.push("name = ?");         vals.push(fields.name); }
  if (fields.parentName  !== undefined) { sets.push("parent_name = ?");  vals.push(fields.parentName); }
  if (fields.parentEmail !== undefined) { sets.push("parent_email = ?"); vals.push(fields.parentEmail); }
  if (fields.ageGroup    !== undefined) {
    // A new age group moves the student to the church's class for that age (or none). SQLite
    // evaluates every SET expression against the old row, so the CASE sees the old age_group.
    sets.push(`class_id = CASE WHEN age_group = ? THEN class_id
      ELSE (SELECT id FROM classes WHERE church_id = ? AND age_group = ? ORDER BY created_at LIMIT 1) END`);
    vals.push(fields.ageGroup, churchId, fields.ageGroup);
    sets.push("age_group = ?");
    vals.push(fields.ageGroup);
  }
  const exists = await db.prepare("SELECT 1 FROM students WHERE id = ? AND church_id = ?").bind(studentId, churchId).first();
  if (!exists) return false;
  if (sets.length === 0) return true;
  vals.push(studentId, churchId);
  await db.prepare(`UPDATE students SET ${sets.join(", ")} WHERE id = ? AND church_id = ?`).bind(...vals).run();
  return true;
}

/**
 * Delete a student of `churchId` with their completions (FK → students, no cascade) and attendance
 * (no FK, would be orphaned), in one atomic batch. Every statement is scoped to the church, so an id
 * from another church changes nothing. Returns true when a student was deleted.
 */
export async function deleteStudent(db: D1Database, studentId: string, churchId: string): Promise<boolean> {
  const inChurch = "IN (SELECT id FROM students WHERE id = ? AND church_id = ?)";
  const res = await db.batch([
    db.prepare(`DELETE FROM completions WHERE student_id ${inChurch}`).bind(studentId, churchId),
    db.prepare(`DELETE FROM attendance  WHERE student_id ${inChurch}`).bind(studentId, churchId),
    db.prepare("DELETE FROM students WHERE id = ? AND church_id = ?").bind(studentId, churchId),
  ]);
  return (res[2].meta?.changes ?? 0) > 0;
}

export async function updateTeacherPassword(db: D1Database, teacherId: string, passwordHash: string) {
  return db.prepare("UPDATE teachers SET password_hash = ? WHERE id = ?").bind(passwordHash, teacherId).run();
}

export async function createResetToken(db: D1Database, teacherId: string): Promise<string> {
  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const expiresAt = Math.floor(Date.now() / 1000) + 3600; // 1 hour
  const id = crypto.randomUUID();
  // Invalidate any existing unused tokens for this teacher
  await db.prepare("UPDATE password_reset_tokens SET used = 1 WHERE teacher_id = ? AND used = 0")
    .bind(teacherId).run();
  await db.prepare("INSERT INTO password_reset_tokens (id, teacher_id, token, expires_at) VALUES (?, ?, ?, ?)")
    .bind(id, teacherId, token, expiresAt).run();
  return token;
}

export async function getResetToken(db: D1Database, token: string) {
  return db.prepare("SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0").bind(token).first();
}

export async function consumeResetToken(db: D1Database, token: string) {
  return db.prepare("UPDATE password_reset_tokens SET used = 1 WHERE token = ?").bind(token).run();
}

export async function createWeekWithLessons(
  db: D1Database,
  weekId: number,
  title: string,
  theme: string,
  bigTruth: string
) {
  await db.prepare("INSERT INTO weeks (id, title, theme, big_truth) VALUES (?, ?, ?, ?)")
    .bind(weekId, title, theme, bigTruth).run();

  const defaultLesson = (ag: string) => ({
    bible_teaching: JSON.stringify(["To be added"]),
    key_points:     JSON.stringify(["To be added"]),
    workbook:       JSON.stringify({ activity: "Activity", prompt: "Prompt", prayerGuide: "Prayer guide" }),
    teaching_extra: "{}",
  });

  for (const ag of ["0-4", "5-9", "10-12", "13-19"]) {
    const id = crypto.randomUUID();
    const dl = defaultLesson(ag);
    await db.prepare(`
      INSERT INTO lessons (id, week_id, age_group, memory_verse, memory_verse_ref, bible_teaching, key_points, life_application, workbook, teaching_extra)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(id, weekId, ag, "Verse to be added", "Reference", dl.bible_teaching, dl.key_points, "Life application to be added", dl.workbook, dl.teaching_extra).run();
  }
}

export async function getStudentByToken(db: D1Database, token: string) {
  return db.prepare("SELECT * FROM students WHERE magic_token = ?").bind(token).first();
}

/* ─── ATTENDANCE ─── */

export async function getAttendanceByClassAndWeek(db: D1Database, classId: string, weekId: number) {
  return db
    .prepare("SELECT student_id FROM attendance WHERE class_id = ? AND week_id = ?")
    .bind(classId, weekId)
    .all();
}

/**
 * Mark a student present. The row is only inserted when the student is currently in `classId`,
 * so callers cannot record attendance for students of another class/church.
 */
export async function markAttendance(db: D1Database, studentId: string, classId: string, weekId: number) {
  const id = crypto.randomUUID();
  return db
    .prepare(`
      INSERT OR IGNORE INTO attendance (id, student_id, class_id, week_id)
      SELECT ?, s.id, s.class_id, ?
      FROM students s
      WHERE s.id = ? AND s.class_id = ?
    `)
    .bind(id, weekId, studentId, classId)
    .run();
}

export async function unmarkAttendance(db: D1Database, studentId: string, classId: string, weekId: number) {
  return db
    .prepare("DELETE FROM attendance WHERE student_id = ? AND class_id = ? AND week_id = ?")
    .bind(studentId, classId, weekId)
    .run();
}

/* ─── COMPLETIONS (parent view) ─── */

export async function getCompletionsByStudent(db: D1Database, studentId: string) {
  return db
    .prepare(`
      SELECT c.*, w.title as week_title
      FROM completions c JOIN weeks w ON w.id = c.week_id
      WHERE c.student_id = ? ORDER BY c.week_id DESC
    `)
    .bind(studentId)
    .all();
}

/**
 * Mark a lesson week complete for a student. The student must currently be in `classId`;
 * returns false (and inserts nothing) otherwise.
 */
export async function markComplete(db: D1Database, studentId: string, weekId: number, classId: string): Promise<boolean> {
  const student = await getStudentInClass(db, studentId, classId);
  if (!student) return false;
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT OR IGNORE INTO completions (id, student_id, week_id) VALUES (?, ?, ?)")
    .bind(id, studentId, weekId)
    .run();
  return true;
}

/* ─── CHILD / MAGIC-LINK (parent view) ─── */

/** Minimal class lookup for the parent view: only the class name, no church-wide data. */
export async function getClassNameById(db: D1Database, classId: string) {
  return db
    .prepare("SELECT name FROM classes WHERE id = ?")
    .bind(classId)
    .first<{ name: string }>();
}

/* ─── COMPLETIONS (teacher roster) ─── */

/** All (student_id, week_id) completion pairs for students currently in `classId`. */
export async function getCompletionsByClass(db: D1Database, classId: string) {
  return db
    .prepare(`
      SELECT c.student_id, c.week_id
      FROM completions c JOIN students s ON s.id = c.student_id
      WHERE s.class_id = ?
      ORDER BY c.week_id
    `)
    .bind(classId)
    .all<{ student_id: string; week_id: number }>();
}

/** Ids of students currently in `classId` who have completed `weekId`. */
export async function getCompletionsByClassAndWeek(db: D1Database, classId: string, weekId: number) {
  return db
    .prepare(`
      SELECT c.student_id
      FROM completions c JOIN students s ON s.id = c.student_id
      WHERE s.class_id = ? AND c.week_id = ?
    `)
    .bind(classId, weekId)
    .all<{ student_id: string }>();
}

/* ─── REPORTS (admin, church-scoped) ─── */

export async function getWeeksInRange(db: D1Database, from: number, to: number) {
  return db
    .prepare("SELECT id, title FROM weeks WHERE id BETWEEN ? AND ? ORDER BY id")
    .bind(from, to)
    .all<{ id: number; title: string }>();
}

/** Present count per (class, week) for all classes of `churchId` within the week range. */
export async function getAttendanceSummaryByChurch(db: D1Database, churchId: string, from: number, to: number) {
  return db
    .prepare(`
      SELECT a.class_id, a.week_id, COUNT(*) as present
      FROM attendance a JOIN classes cl ON cl.id = a.class_id
      WHERE cl.church_id = ? AND a.week_id BETWEEN ? AND ?
      GROUP BY a.class_id, a.week_id
    `)
    .bind(churchId, from, to)
    .all<{ class_id: string; week_id: number; present: number }>();
}

/** Completed count per (class, week) for students currently in each class of `churchId`. */
export async function getCompletionSummaryByChurch(db: D1Database, churchId: string, from: number, to: number) {
  return db
    .prepare(`
      SELECT s.class_id, c.week_id, COUNT(*) as completed
      FROM completions c JOIN students s ON s.id = c.student_id
      WHERE s.church_id = ? AND s.class_id IS NOT NULL AND c.week_id BETWEEN ? AND ?
      GROUP BY s.class_id, c.week_id
    `)
    .bind(churchId, from, to)
    .all<{ class_id: string; week_id: number; completed: number }>();
}

/** Per-student attendance + completion totals for every student of `churchId` within the week range. */
export async function getStudentReportByChurch(db: D1Database, churchId: string, from: number, to: number) {
  return db
    .prepare(`
      SELECT s.id, s.name, s.age_group, s.class_id, cl.name as class_name,
        (SELECT COUNT(*) FROM attendance a  WHERE a.student_id = s.id AND a.week_id BETWEEN ? AND ?) as present_count,
        (SELECT COUNT(*) FROM completions c WHERE c.student_id = s.id AND c.week_id BETWEEN ? AND ?) as completed_count
      FROM students s LEFT JOIN classes cl ON cl.id = s.class_id
      WHERE s.church_id = ?
      ORDER BY cl.name, s.name
    `)
    .bind(from, to, from, to, churchId)
    .all<{
      id: string; name: string; age_group: string; class_id: string | null; class_name: string | null;
      present_count: number; completed_count: number;
    }>();
}

/** (student_id, week_id) completion pairs for every student of `churchId` within the week range. */
export async function getCompletionsByChurch(db: D1Database, churchId: string, from: number, to: number) {
  return db
    .prepare(`
      SELECT c.student_id, c.week_id
      FROM completions c JOIN students s ON s.id = c.student_id
      WHERE s.church_id = ? AND c.week_id BETWEEN ? AND ?
      ORDER BY c.student_id, c.week_id
    `)
    .bind(churchId, from, to)
    .all<{ student_id: string; week_id: number }>();
}

/* ─── Super admin management (all super admins have equal powers) ─── */

/** Every super admin, oldest first. Never selects password_hash. */
export async function listSuperAdmins(db: D1Database) {
  return db
    .prepare("SELECT id, name, email, created_at FROM super_admins ORDER BY created_at, email")
    .all<{ id: string; name: string; email: string; created_at: string }>();
}

/**
 * Delete a super admin, but only if at least one other would remain. The count guard is part of
 * the same statement, so two concurrent removals can never leave the table empty.
 * Returns "deleted", "last" (refused: it is the only one left) or "not_found".
 */
export async function deleteSuperAdmin(db: D1Database, id: string): Promise<"deleted" | "last" | "not_found"> {
  const res = await db
    .prepare("DELETE FROM super_admins WHERE id = ? AND (SELECT COUNT(*) FROM super_admins) > 1")
    .bind(id)
    .run();
  if ((res.meta?.changes ?? 0) > 0) return "deleted";
  const exists = await db.prepare("SELECT 1 AS ok FROM super_admins WHERE id = ?").bind(id).first();
  return exists ? "last" : "not_found";
}
