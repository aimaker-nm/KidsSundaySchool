import { Hono } from "hono";
import { Env } from "../index";
import { authMiddleware } from "../middleware/auth";
import { getStudentsByTeacher, createStudent, markComplete, getLatestWeek, getTeacherById, updateTeacherPassword, getAllWeeks, getAttendanceByClassAndWeek, markAttendance, unmarkAttendance, getClassById } from "@kss/db";

export const teacherRoutes = new Hono<{ Bindings: Env; Variables: { teacherId: string; churchId: string; role: string } }>();

teacherRoutes.use("*", authMiddleware);

teacherRoutes.get("/me", async (c) => {
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  if (!teacher) return c.json({ error: "Not found" }, 404);
  const cls = teacher.class_id ? await getClassById(c.env.DB, teacher.class_id) : null;
  return c.json({
    id: teacher.id, name: teacher.name, email: teacher.email,
    ageGroup: teacher.age_group, classId: teacher.class_id,
    class: cls,
  });
});

teacherRoutes.get("/weeks", async (c) => {
  const res = await getAllWeeks(c.env.DB) as any;
  return c.json(res.results ?? []);
});

teacherRoutes.get("/attendance/:weekId", async (c) => {
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  if (!teacher?.class_id) return c.json([]);
  const res = await getAttendanceByClassAndWeek(c.env.DB, teacher.class_id, Number(c.req.param("weekId"))) as any;
  return c.json((res.results ?? []).map((r: any) => r.student_id));
});

teacherRoutes.post("/attendance", async (c) => {
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  if (!teacher?.class_id) return c.json({ error: "No class assigned" }, 400);
  const { weekId, presentIds, absentIds } = await c.req.json<{
    weekId: number; presentIds: string[]; absentIds: string[];
  }>();
  await Promise.all([
    ...presentIds.map((sid) => markAttendance(c.env.DB, sid, teacher.class_id, weekId)),
    ...absentIds.map((sid) => unmarkAttendance(c.env.DB, sid, teacher.class_id, weekId)),
  ]);
  return c.json({ success: true });
});

teacherRoutes.get("/students", async (c) => {
  const result = await getStudentsByTeacher(c.env.DB, c.get("teacherId")) as any;
  return c.json(result.results ?? []);
});

teacherRoutes.post("/students", async (c) => {
  const teacherId = c.get("teacherId");
  const churchId  = c.get("churchId");
  const { name, ageGroup } = await c.req.json<{ name: string; ageGroup: string }>();
  if (!name || !ageGroup) return c.json({ error: "Name and age group required" }, 400);

  const { id, magicToken } = await createStudent(c.env.DB, {
    churchId, name, parentName: "", parentEmail: "", ageGroup,
  });
  const magicLink = `${c.req.header("Origin") ?? "https://kids-sunday-school.pages.dev"}/child?token=${magicToken}`;
  return c.json({ id, magicLink }, 201);
});

teacherRoutes.post("/students/:studentId/complete", async (c) => {
  const { studentId } = c.req.param();
  const week = await getLatestWeek(c.env.DB) as any;
  if (!week) return c.json({ error: "No weeks found" }, 404);
  await markComplete(c.env.DB, studentId, week.id);
  return c.json({ success: true, weekId: week.id });
});

/* Self-service password change (requires current password) */
teacherRoutes.put("/password", async (c) => {
  const teacherId = c.get("teacherId");
  const { currentPassword, newPassword } = await c.req.json<{ currentPassword: string; newPassword: string }>();
  if (!currentPassword || !newPassword) return c.json({ error: "Both current and new password required" }, 400);
  if (newPassword.length < 6) return c.json({ error: "New password must be at least 6 characters" }, 400);

  const teacher = await getTeacherById(c.env.DB, teacherId) as any;
  if (!teacher) return c.json({ error: "Not found" }, 404);

  const valid = await verifyPassword(currentPassword, teacher.password_hash);
  if (!valid) return c.json({ error: "Current password is incorrect" }, 401);

  const hash = await hashPassword(newPassword);
  await updateTeacherPassword(c.env.DB, teacherId, hash);
  return c.json({ success: true });
});

/* ── Password helpers ── */
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" }, key, 256);
  const hex = (b: Uint8Array) => Array.from(b).map(x => x.toString(16).padStart(2,"0")).join("");
  return `pbkdf2:${hex(salt)}:${hex(new Uint8Array(hash))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored.startsWith("pbkdf2:")) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,"0")).join("") === stored;
  }
  const [, saltHex, hashHex] = stored.split(":");
  const salt = new Uint8Array((saltHex.match(/.{2}/g) ?? []).map(h => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" }, key, 256);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,"0")).join("") === hashHex;
}
