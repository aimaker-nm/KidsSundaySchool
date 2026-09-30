import { Hono } from "hono";
import { AppEnv } from "../index";
import { authMiddleware, adminMiddleware } from "../middleware/auth";
import {
  getClassesByChurch, getClassCountByChurch, createClass, deleteClass, getClassById,
  getStudentsByChurch, getStudentsByClass, createStudent, assignStudentToClass,
  autoAssignStudentsByAge, deleteStudent, updateStudent, unassignStudentsFromClass,
  createTeacher, deleteTeacher, getTeachersByChurch, linkTeacherToClass,
  updateTeacherPassword,
  getAllWeeks, getAttendanceByClassAndWeek, markAttendance, unmarkAttendance,
  getChurchById, getChurchByName, updateChurch, slugify,
} from "@kss/db";
import { hashPassword, passwordError } from "../lib/password";
import { sendEmail, magicLinkEmail } from "../lib/email";
import { appUrl } from "../lib/url";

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

  const baseSlug = slugify(name.trim()) || "church";
  const currentChurch = await getChurchById(c.env.DB, churchId) as any;
  let newSlug = baseSlug;
  if (currentChurch?.slug !== baseSlug) {
    // Check if new slug is taken
    const slugTaken = await c.env.DB.prepare("SELECT id FROM churches WHERE slug = ? AND id != ?").bind(baseSlug, churchId).first();
    if (slugTaken) newSlug = `${baseSlug}-${churchId.slice(0, 6)}`;
  }

  await updateChurch(c.env.DB, churchId, name.trim(), newSlug);
  return c.json({ success: true, name: name.trim(), slug: newSlug });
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
  if (!name || !parentName || !parentEmail || !ageGroup) {
    return c.json({ error: "All fields required" }, 400);
  }
  if (!["0-4", "5-9", "10-12", "13-19"].includes(ageGroup)) {
    return c.json({ error: "Invalid age group" }, 400);
  }
  const { id, magicToken } = await createStudent(c.env.DB, {
    churchId: c.get("churchId"),
    name: name.trim(), parentName: parentName.trim(),
    parentEmail: parentEmail.toLowerCase().trim(), ageGroup,
  });
  const magicLink = `${appUrl(c.env, c.get("slug"))}/child?token=${encodeURIComponent(magicToken)}`;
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
  await updateStudent(c.env.DB, c.req.param("id"), c.get("churchId"), { name, parentName, parentEmail, ageGroup });
  return c.json({ success: true });
});

adminRoutes.delete("/students/:id", async (c) => {
  await deleteStudent(c.env.DB, c.req.param("id"), c.get("churchId"));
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
  if (!name?.trim() || !email?.trim() || !password) return c.json({ error: "Name, email and password required" }, 400);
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
  await deleteTeacher(c.env.DB, c.req.param("id"), c.get("churchId"));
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

adminRoutes.post("/students/auto-assign", async (c) => {
  await autoAssignStudentsByAge(c.env.DB, c.get("churchId"));
  return c.json({ success: true });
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
    return c.json({ error: "Maximum of 3 classes allowed" }, 400);
  }

  const { className, ageGroup, teacherName, teacherEmail, teacherPassword } = await c.req.json<{
    className: string; ageGroup: string;
    teacherName?: string; teacherEmail?: string; teacherPassword?: string;
  }>();

  if (!className || !ageGroup) return c.json({ error: "Class name and age group required" }, 400);
  if (!["0-4", "5-9", "10-12", "13-19"].includes(ageGroup)) return c.json({ error: "Invalid age group" }, 400);

  const classId = await createClass(c.env.DB, { churchId, name: className.trim(), ageGroup });

  let teacherId: string | null = null;
  if (teacherName && teacherEmail && teacherPassword) {
    const pwErr = passwordError(teacherPassword, "Teacher password");
    if (pwErr) return c.json({ error: pwErr }, 400);
    try {
      const ph = await hashPassword(teacherPassword);
      teacherId = await createTeacher(c.env.DB, {
        churchId, name: teacherName.trim(),
        email: teacherEmail.toLowerCase().trim(), passwordHash: ph, ageGroup,
      });
      await linkTeacherToClass(c.env.DB, teacherId, classId, churchId);
    } catch (err: any) {
      if (err?.message?.includes("UNIQUE")) {
        return c.json({ error: "Teacher email already exists" }, 409);
      }
      throw err;
    }
  }

  return c.json({ classId, teacherId, className: className.trim(), ageGroup }, 201);
});

adminRoutes.delete("/classes/:id", async (c) => {
  const churchId = c.get("churchId");
  const classId = c.req.param("id");

  if (!(await getClassById(c.env.DB, classId, churchId))) return c.json({ error: "Class not found" }, 404);

  // Unassign all students from this class (scoped to this church)
  await unassignStudentsFromClass(c.env.DB, classId, churchId);

  // Delete assigned teacher
  const teachers = await getTeachersByChurch(c.env.DB, churchId) as any;
  const ct = teachers.results?.find((t: any) => t.class_id === classId && t.role === "teacher");
  if (ct) await deleteTeacher(c.env.DB, ct.id, churchId);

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
