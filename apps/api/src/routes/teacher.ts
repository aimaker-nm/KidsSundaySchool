import { Hono } from "hono";
import { AppEnv } from "../index";
import { authMiddleware } from "../middleware/auth";
import { getStudentsByTeacher, markComplete, getLatestWeek, getTeacherById, updateTeacherPassword, getAllWeeks, getAttendanceByClassAndWeek, markAttendance, unmarkAttendance, getClassById } from "@kss/db";
import { hashPassword, verifyPassword, passwordError } from "../lib/password";

export const teacherRoutes = new Hono<AppEnv>();

teacherRoutes.use("*", authMiddleware);

teacherRoutes.get("/me", async (c) => {
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  if (!teacher) return c.json({ error: "Not found" }, 404);
  const cls = teacher.class_id ? await getClassById(c.env.DB, teacher.class_id, c.get("churchId")) : null;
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
    weekId: number; presentIds?: string[]; absentIds?: string[];
  }>();
  if (!Number.isInteger(weekId)) return c.json({ error: "weekId required" }, 400);
  const present = Array.isArray(presentIds) ? presentIds.filter((s) => typeof s === "string") : [];
  const absent  = Array.isArray(absentIds)  ? absentIds.filter((s) => typeof s === "string")  : [];
  // markAttendance only inserts rows for students currently in this teacher's class;
  // ids from other classes/churches are ignored.
  await Promise.all([
    ...present.map((sid) => markAttendance(c.env.DB, sid, teacher.class_id, weekId)),
    ...absent.map((sid) => unmarkAttendance(c.env.DB, sid, teacher.class_id, weekId)),
  ]);
  return c.json({ success: true });
});

teacherRoutes.get("/students", async (c) => {
  const result = await getStudentsByTeacher(c.env.DB, c.get("teacherId")) as any;
  return c.json(result.results ?? []);
});

teacherRoutes.post("/students/:studentId/complete", async (c) => {
  const { studentId } = c.req.param();
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  if (!teacher?.class_id) return c.json({ error: "No class assigned" }, 400);
  const week = await getLatestWeek(c.env.DB) as any;
  if (!week) return c.json({ error: "No weeks found" }, 404);
  const ok = await markComplete(c.env.DB, studentId, week.id, teacher.class_id);
  if (!ok) return c.json({ error: "Student not found in your class" }, 404);
  return c.json({ success: true, weekId: week.id });
});

/* Self-service password change (requires current password) */
teacherRoutes.put("/password", async (c) => {
  const teacherId = c.get("teacherId");
  const { currentPassword, newPassword } = await c.req.json<{ currentPassword: string; newPassword: string }>();
  if (!currentPassword || !newPassword) return c.json({ error: "Both current and new password required" }, 400);
  const pwErr = passwordError(newPassword, "New password");
  if (pwErr) return c.json({ error: pwErr }, 400);

  const teacher = await getTeacherById(c.env.DB, teacherId) as any;
  if (!teacher) return c.json({ error: "Not found" }, 404);

  const valid = await verifyPassword(currentPassword, teacher.password_hash);
  if (!valid) return c.json({ error: "Current password is incorrect" }, 401);

  const hash = await hashPassword(newPassword);
  await updateTeacherPassword(c.env.DB, teacherId, hash);
  return c.json({ success: true });
});
