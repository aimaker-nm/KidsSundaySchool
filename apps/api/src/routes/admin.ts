import { Hono } from "hono";
import { AppEnv } from "../index";
import { authMiddleware, adminMiddleware } from "../middleware/auth";
import {
  getClassesByChurch, getClassCountByChurch, createClassWithTeacher, deleteClass, getClassById,
  getTeacherByEmail,
  getStudentsByChurch, getStudentsByClass, createStudent, assignStudentToClass,
  autoAssignStudentsByAge, deleteStudent, updateStudent,
  createTeacher, deleteTeacher, getTeachersByChurch, linkTeacherToClass,
  updateTeacherPassword,
  getAllWeeks, getAttendanceByClassAndWeek, markAttendance, unmarkAttendance,
  getChurchById, getChurchByName, updateChurch,
  getWeeksInRange, getAttendanceSummaryByChurch, getCompletionSummaryByChurch,
  getStudentReportByChurch, getCompletionsByChurch,
} from "@kss/db";
import { hashPassword, passwordError } from "../lib/password";
import { sendEmail, magicLinkEmail } from "../lib/email";
import { appUrl } from "../lib/url";
import { isEmail, isAgeGroup, filled } from "../lib/validate";

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use("*", authMiddleware);
adminRoutes.use("*", adminMiddleware);

const MAX_CLASSES = 4;

/* ══════════ CHURCH PROFILE ══════════ */

adminRoutes.get("/church", async (c) => {
  const church = await getChurchById(c.env.DB, c.get("churchId"));
  return c.json(church ?? {});
});

adminRoutes.put("/church", async (c) => {
  const churchId = c.get("churchId");
  const { name } = await c.req.json<{ name: string }>();
  if (!name || !name.trim()) return c.json({ error: "Church name is required" }, 400);

  // Check name not taken by another church
  const existing = await getChurchByName(c.env.DB, name.trim()) as any;
  if (existing && existing.id !== churchId) {
    return c.json({ error: `A church named "${name.trim()}" is already registered.` }, 409);
  }

  // The slug (subdomain) is kept on rename: changing it would break the church's sign-in URL,
  // every parent magic link already sent, and the slug inside current sessions.
  const currentChurch = await getChurchById(c.env.DB, churchId) as any;
  if (!currentChurch) return c.json({ error: "Church not found" }, 404);
  await updateChurch(c.env.DB, churchId, name.trim(), currentChurch.slug);
  return c.json({ success: true, name: name.trim(), slug: currentChurch.slug });
});

/* ══════════ STUDENTS ══════════ */

adminRoutes.get("/students", async (c) => {
  const res = await getStudentsByChurch(c.env.DB, c.get("churchId")) as any;
  return c.json(res.results ?? []);
});

adminRoutes.post("/students", async (c) => {
  const { name, parentName, parentEmail, ageGroup } = await c.req.json<{
    name: string; parentName: string; parentEmail: string; ageGroup: string;
  }>();
  if (!filled(name) || !filled(parentName) || !filled(parentEmail) || !ageGroup) {
    return c.json({ error: "All fields required" }, 400);
  }
  if (!isEmail(parentEmail)) return c.json({ error: "Enter a valid parent email" }, 400);
  if (!isAgeGroup(ageGroup)) return c.json({ error: "Invalid age group" }, 400);
  const church = await getChurchById(c.env.DB, c.get("churchId")) as any;
  const { id, magicToken } = await createStudent(c.env.DB, {
    churchId: c.get("churchId"),
    name: name.trim(), parentName: parentName.trim(),
    parentEmail: parentEmail.toLowerCase().trim(), ageGroup,
  });
  const magicLink = `${appUrl(c.env, church?.slug ?? c.get("slug"))}/child?token=${encodeURIComponent(magicToken)}`;
  const emailSent = await sendEmail(
    c.env.BREVO_API_KEY,
    { email: parentEmail.toLowerCase().trim(), name: parentName.trim() },
    `${name.trim()}'s lesson access link`,
    magicLinkEmail(name.trim(), parentName.trim(), magicLink),
  );
  if (!emailSent) console.error("magic-link email failed for student", id);
  // Student is created either way; the UI should surface emailSent=false so the admin can share the link manually.
  return c.json({
    id, magicLink, emailSent,
    ...(emailSent ? {} : { warning: "Student created, but the email to the parent could not be sent. Share the link manually." }),
  }, 201);
});

adminRoutes.put("/students/:id", async (c) => {
  const { name, parentName, parentEmail, ageGroup } = await c.req.json<{
    name?: string; parentName?: string; parentEmail?: string; ageGroup?: string;
  }>();
  for (const [label, v] of [["Name", name], ["Parent name", parentName], ["Parent email", parentEmail]] as const) {
    if (v !== undefined && !filled(v)) return c.json({ error: `${label} can't be empty` }, 400);
  }
  if (parentEmail !== undefined && !isEmail(parentEmail)) return c.json({ error: "Enter a valid parent email" }, 400);
  if (ageGroup !== undefined && !isAgeGroup(ageGroup)) return c.json({ error: "Invalid age group" }, 400);
  const ok = await updateStudent(c.env.DB, c.req.param("id"), c.get("churchId"), {
    name: name?.trim(), parentName: parentName?.trim(), parentEmail: parentEmail?.toLowerCase().trim(), ageGroup,
  });
  if (!ok) return c.json({ error: "Student not found" }, 404);
  return c.json({ success: true });
});

adminRoutes.delete("/students/:id", async (c) => {
  const ok = await deleteStudent(c.env.DB, c.req.param("id"), c.get("churchId"));
  if (!ok) return c.json({ error: "Student not found" }, 404);
  return c.json({ success: true });
});

/* ══════════ TEACHERS ══════════ */

adminRoutes.get("/teachers", async (c) => {
  const res = await getTeachersByChurch(c.env.DB, c.get("churchId")) as any;
  return c.json((res.results ?? []).filter((t: any) => t.role !== "admin"));
});

adminRoutes.post("/teachers", async (c) => {
  const churchId = c.get("churchId");
  const { name, email, password, ageGroup, classId } = await c.req.json<{
    name: string; email: string; password: string; ageGroup: string; classId?: string;
  }>();
  if (!filled(name) || !filled(email) || !password) return c.json({ error: "Name, email and password required" }, 400);
  if (!isEmail(email)) return c.json({ error: "Enter a valid email" }, 400);
  const pwErr = passwordError(password);
  if (pwErr) return c.json({ error: pwErr }, 400);
  if (!["0-4", "5-9", "10-12", "13-19"].includes(ageGroup)) return c.json({ error: "Invalid age group" }, 400);
  // Verify the target class belongs to this church before creating anything
  if (classId && !(await getClassById(c.env.DB, classId, churchId))) return c.json({ error: "Class not found" }, 404);
  try {
    const ph = await hashPassword(password);
    const teacherId = await createTeacher(c.env.DB, {
      churchId, name: name.trim(), email: email.toLowerCase().trim(), passwordHash: ph, ageGroup,
    });
    if (classId) await linkTeacherToClass(c.env.DB, teacherId, classId, churchId);
    return c.json({ id: teacherId, name: name.trim(), email: email.toLowerCase().trim(), ageGroup }, 201);
  } catch (err: any) {
    if (err?.message?.includes("UNIQUE")) return c.json({ error: "Teacher email already exists" }, 409);
    throw err;
  }
});

adminRoutes.delete("/teachers/:id", async (c) => {
  const ok = await deleteTeacher(c.env.DB, c.req.param("id"), c.get("churchId"));
  if (!ok) return c.json({ error: "Teacher not found" }, 404);
  return c.json({ success: true });
});

adminRoutes.put("/teachers/:id/class", async (c) => {
  const { classId } = await c.req.json<{ classId: string | null }>();
  // linkTeacherToClass verifies both the teacher and the class belong to this church
  const ok = await linkTeacherToClass(c.env.DB, c.req.param("id"), classId ?? null, c.get("churchId"));
  if (!ok) return c.json({ error: "Teacher or class not found" }, 404);
  return c.json({ success: true });
});

/* Reset a teacher's password (admin sets new temp password) */
adminRoutes.put("/teachers/:id/password", async (c) => {
  const churchId  = c.get("churchId");
  const { id }    = c.req.param();
  const { password } = await c.req.json<{ password: string }>();
  const pwErr = passwordError(password);
  if (pwErr) return c.json({ error: pwErr }, 400);
  const teachers = await getTeachersByChurch(c.env.DB, churchId) as any;
  if (!teachers.results?.find((t: any) => t.id === id)) return c.json({ error: "Teacher not found" }, 404);
  const hash = await hashPassword(password);
  await updateTeacherPassword(c.env.DB, id, hash);
  return c.json({ success: true });
});

adminRoutes.put("/students/:id/class", async (c) => {
  const { classId } = await c.req.json<{ classId: string | null }>();
  // assignStudentToClass verifies both the student and the class belong to this church
  const ok = await assignStudentToClass(c.env.DB, c.req.param("id"), classId ?? null, c.get("churchId"));
  if (!ok) return c.json({ error: "Student or class not found" }, 404);
  return c.json({ success: true });
});

/* → { success, assigned: students placed by this call, unassigned: students still without a class } */
adminRoutes.post("/students/auto-assign", async (c) => {
  const { assigned, unassigned } = await autoAssignStudentsByAge(c.env.DB, c.get("churchId"));
  return c.json({ success: true, assigned, unassigned });
});

/* ══════════ CLASSES ══════════ */

adminRoutes.get("/classes", async (c) => {
  const res = await getClassesByChurch(c.env.DB, c.get("churchId")) as any;
  return c.json(res.results ?? []);
});

adminRoutes.post("/classes", async (c) => {
  const churchId = c.get("churchId");
  const count = await getClassCountByChurch(c.env.DB, churchId);
  if (count >= MAX_CLASSES) {
    return c.json({ error: `Maximum of ${MAX_CLASSES} classes allowed` }, 400);
  }

  const { className, ageGroup, teacherName, teacherEmail, teacherPassword } = await c.req.json<{
    className: string; ageGroup: string;
    teacherName?: string; teacherEmail?: string; teacherPassword?: string;
  }>();

  if (!filled(className) || !ageGroup) return c.json({ error: "Class name and age group required" }, 400);
  if (!isAgeGroup(ageGroup)) return c.json({ error: "Invalid age group" }, 400);

  // Validate the optional teacher completely before writing anything, then insert class and
  // teacher in one batch so a failure never leaves a teacherless duplicate class behind.
  const teacherFields = [teacherName, teacherEmail, teacherPassword];
  const wantsTeacher = teacherFields.some((v) => v !== undefined && v !== "");
  let teacher: { name: string; email: string; passwordHash: string } | undefined;
  if (wantsTeacher) {
    if (!filled(teacherName) || !filled(teacherEmail) || !teacherPassword) {
      return c.json({ error: "Teacher name, email and password are all required" }, 400);
    }
    if (!isEmail(teacherEmail)) return c.json({ error: "Enter a valid teacher email" }, 400);
    const pwErr = passwordError(teacherPassword, "Teacher password");
    if (pwErr) return c.json({ error: pwErr }, 400);
    const email = teacherEmail.toLowerCase().trim();
    if (await getTeacherByEmail(c.env.DB, email)) return c.json({ error: "Teacher email already exists" }, 409);
    teacher = { name: teacherName.trim(), email, passwordHash: await hashPassword(teacherPassword) };
  }

  try {
    const { classId, teacherId } = await createClassWithTeacher(c.env.DB, {
      churchId, name: className.trim(), ageGroup, teacher,
    });
    return c.json({ classId, teacherId, className: className.trim(), ageGroup }, 201);
  } catch (err: any) {
    if (err?.message?.includes("UNIQUE")) return c.json({ error: "Teacher email already exists" }, 409);
    throw err;
  }
});

adminRoutes.delete("/classes/:id", async (c) => {
  const churchId = c.get("churchId");
  const classId = c.req.param("id");

  if (!(await getClassById(c.env.DB, classId, churchId))) return c.json({ error: "Class not found" }, 404);

  // Delete assigned teacher
  const teachers = await getTeachersByChurch(c.env.DB, churchId) as any;
  const ct = teachers.results?.find((t: any) => t.class_id === classId && t.role === "teacher");
  if (ct) await deleteTeacher(c.env.DB, ct.id, churchId);

  // Deletes the class's attendance and clears students/teachers class links in the same batch
  await deleteClass(c.env.DB, classId, churchId);
  return c.json({ success: true });
});

adminRoutes.get("/classes/:id/students", async (c) => {
  const churchId = c.get("churchId");
  const classId = c.req.param("id");
  if (!(await getClassById(c.env.DB, classId, churchId))) return c.json({ error: "Class not found" }, 404);
  const res = await getStudentsByClass(c.env.DB, classId, churchId) as any;
  return c.json(res.results ?? []);
});

/* ══════════ ATTENDANCE ══════════ */

adminRoutes.get("/classes/:id/attendance/:weekId", async (c) => {
  const { id, weekId } = c.req.param();
  if (!(await getClassById(c.env.DB, id, c.get("churchId")))) return c.json({ error: "Class not found" }, 404);
  const res = await getAttendanceByClassAndWeek(c.env.DB, id, Number(weekId)) as any;
  return c.json((res.results ?? []).map((r: any) => r.student_id));
});

adminRoutes.post("/classes/:id/attendance", async (c) => {
  const classId = c.req.param("id");
  if (!(await getClassById(c.env.DB, classId, c.get("churchId")))) return c.json({ error: "Class not found" }, 404);
  const { weekId, presentIds, absentIds } = await c.req.json<{
    weekId: number; presentIds?: string[]; absentIds?: string[];
  }>();
  if (!Number.isInteger(weekId)) return c.json({ error: "weekId required" }, 400);
  const present = Array.isArray(presentIds) ? presentIds.filter((s) => typeof s === "string") : [];
  const absent  = Array.isArray(absentIds)  ? absentIds.filter((s) => typeof s === "string")  : [];
  // markAttendance only inserts rows for students currently in this class; other ids are ignored.
  await Promise.all([
    ...present.map((sid) => markAttendance(c.env.DB, sid, classId, weekId)),
    ...absent.map((sid) => unmarkAttendance(c.env.DB, sid, classId, weekId)),
  ]);
  return c.json({ success: true });
});

/* ══════════ WEEKS (for lesson picker) ══════════ */

adminRoutes.get("/weeks", async (c) => {
  const res = await getAllWeeks(c.env.DB) as any;
  return c.json(res.results ?? []);
});

/* ══════════ REPORTS ══════════ */

/**
 * Parse ?from=&to= (week ids). Both default to the full week range. Returns a 400-able error
 * string or the resolved range plus the weeks inside it.
 */
async function resolveWeekRange(c: any): Promise<
  | { error: string }
  | { from: number; to: number; weeks: { id: number; title: string }[] }
> {
  const all = ((await getAllWeeks(c.env.DB) as any).results ?? []) as { id: number; title: string }[];
  if (all.length === 0) return { from: 0, to: 0, weeks: [] };
  const minId = Math.min(...all.map((w) => Number(w.id)));
  const maxId = Math.max(...all.map((w) => Number(w.id)));

  const parse = (raw: string | undefined, fallback: number): number | null => {
    if (raw === undefined || raw === "") return fallback;
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
  };
  const from = parse(c.req.query("from"), minId);
  const to   = parse(c.req.query("to"),   maxId);
  if (from === null || to === null) return { error: "from and to must be positive integer week ids" };
  if (from > to) return { error: "from must be <= to" };

  const weeks = ((await getWeeksInRange(c.env.DB, from, to)).results ?? []).map((w) => ({ id: Number(w.id), title: w.title }));
  return { from, to, weeks };
}

/**
 * GET /admin/reports/attendance?from=<weekId>&to=<weekId>
 * → { from, to, weeks: [{id,title}],
 *     classes:  [{ classId, className, ageGroup, studentCount, weeks: [{ weekId, present, total }] }],
 *     students: [{ studentId, name, ageGroup, classId, className, presentCount, totalWeeks, recordedWeeks, completedWeeks }] }
 * `total` per class/week is the class's current roster size; `totalWeeks` is the number of weeks in range.
 */
adminRoutes.get("/reports/attendance", async (c) => {
  const churchId = c.get("churchId");
  const range = await resolveWeekRange(c);
  if ("error" in range) return c.json({ error: range.error }, 400);
  const { from, to, weeks } = range;

  const [classesRes, summary, studentsRes] = await Promise.all([
    getClassesByChurch(c.env.DB, churchId) as any,
    getAttendanceSummaryByChurch(c.env.DB, churchId, from, to),
    getStudentReportByChurch(c.env.DB, churchId, from, to),
  ]);

  const present = new Map<string, number>();
  for (const r of summary.results ?? []) present.set(`${r.class_id}:${r.week_id}`, Number(r.present));

  const classes = (classesRes.results ?? []).map((cl: any) => ({
    classId: cl.id,
    className: cl.name,
    ageGroup: cl.age_group,
    studentCount: Number(cl.student_count ?? 0),
    weeks: weeks.map((w) => ({
      weekId: w.id,
      present: present.get(`${cl.id}:${w.id}`) ?? 0,
      total: Number(cl.student_count ?? 0),
      // Only "present" rows are stored, so a week with nobody marked present is reported as not
      // recorded (rather than 0%) and the web app leaves it out of averages.
      recorded: present.has(`${cl.id}:${w.id}`),
    })),
  }));

  // Weeks in range where the class took attendance; a student's attendance % uses this, not totalWeeks.
  const recordedByClass = new Map<string, number>();
  for (const key of present.keys()) {
    const classId = key.slice(0, key.lastIndexOf(":"));
    recordedByClass.set(classId, (recordedByClass.get(classId) ?? 0) + 1);
  }

  const students = (studentsRes.results ?? []).map((s) => ({
    studentId: s.id,
    name: s.name,
    ageGroup: s.age_group,
    classId: s.class_id,
    className: s.class_name,
    presentCount: Number(s.present_count ?? 0),
    totalWeeks: weeks.length,
    recordedWeeks: s.class_id ? recordedByClass.get(s.class_id) ?? 0 : 0,
    completedWeeks: Number(s.completed_count ?? 0),
  }));

  return c.json({ from, to, weeks, classes, students });
});

/**
 * GET /admin/reports/completions?from=<weekId>&to=<weekId>
 * → { from, to, weeks,
 *     classes:  [{ classId, className, ageGroup, studentCount, weeks: [{ weekId, completed, total }] }],
 *     students: [{ studentId, name, ageGroup, classId, className, completedWeeks, totalWeeks, completedWeekIds: number[] }] }
 */
adminRoutes.get("/reports/completions", async (c) => {
  const churchId = c.get("churchId");
  const range = await resolveWeekRange(c);
  if ("error" in range) return c.json({ error: range.error }, 400);
  const { from, to, weeks } = range;

  const [classesRes, summary, studentsRes, pairs] = await Promise.all([
    getClassesByChurch(c.env.DB, churchId) as any,
    getCompletionSummaryByChurch(c.env.DB, churchId, from, to),
    getStudentReportByChurch(c.env.DB, churchId, from, to),
    getCompletionsByChurch(c.env.DB, churchId, from, to),
  ]);

  const completed = new Map<string, number>();
  for (const r of summary.results ?? []) completed.set(`${r.class_id}:${r.week_id}`, Number(r.completed));

  const weekIdsByStudent = new Map<string, number[]>();
  for (const r of pairs.results ?? []) {
    const list = weekIdsByStudent.get(r.student_id) ?? [];
    list.push(Number(r.week_id));
    weekIdsByStudent.set(r.student_id, list);
  }

  const classes = (classesRes.results ?? []).map((cl: any) => ({
    classId: cl.id,
    className: cl.name,
    ageGroup: cl.age_group,
    studentCount: Number(cl.student_count ?? 0),
    weeks: weeks.map((w) => ({
      weekId: w.id,
      completed: completed.get(`${cl.id}:${w.id}`) ?? 0,
      total: Number(cl.student_count ?? 0),
    })),
  }));

  const students = (studentsRes.results ?? []).map((s) => ({
    studentId: s.id,
    name: s.name,
    ageGroup: s.age_group,
    classId: s.class_id,
    className: s.class_name,
    completedWeeks: Number(s.completed_count ?? 0),
    totalWeeks: weeks.length,
    completedWeekIds: weekIdsByStudent.get(s.id) ?? [],
  }));

  return c.json({ from, to, weeks, classes, students });
});
