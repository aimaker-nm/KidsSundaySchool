import { Hono } from "hono";
import { AppEnv } from "../index";
import { authMiddleware } from "../middleware/auth";
import {
  getStudentsByTeacher, markComplete, getLatestWeek, getWeek, getTeacherById, updateTeacherPassword,
  getAllWeeks, getAttendanceByClassAndWeek, markAttendance, unmarkAttendance, getClassById,
  getCompletionsByClass, getCompletionsByClassAndWeek,
} from "@kss/db";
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

/* Roster for this teacher's class. Each student carries `completed_weeks: number[]`
   (ids of the weeks marked complete) so the UI can show completion state across sessions. */
teacherRoutes.get("/students", async (c) => {
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  const result = await getStudentsByTeacher(c.env.DB, c.get("teacherId")) as any;
  const students: any[] = result.results ?? [];
  const byStudent = new Map<string, number[]>();
  if (teacher?.class_id && students.length > 0) {
    const comps = await getCompletionsByClass(c.env.DB, teacher.class_id);
    for (const row of comps.results ?? []) {
      const list = byStudent.get(row.student_id) ?? [];
      list.push(Number(row.week_id));
      byStudent.set(row.student_id, list);
    }
  }
  // Whitelisted fields only: no parent contact details, magic tokens or internal ids.
  return c.json(students.map((s) => ({
    id: s.id, name: s.name, age_group: s.age_group, class_id: s.class_id,
    completed_weeks: byStudent.get(s.id) ?? [],
  })));
});

/* Students in this teacher's class who have completed the given week → { studentIds } */
teacherRoutes.get("/completions/:weekId", async (c) => {
  const weekId = Number(c.req.param("weekId"));
  if (!Number.isInteger(weekId)) return c.json({ error: "Invalid weekId" }, 400);
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  if (!teacher?.class_id) return c.json({ studentIds: [] });
  const res = await getCompletionsByClassAndWeek(c.env.DB, teacher.class_id, weekId);
  return c.json({ studentIds: (res.results ?? []).map((r) => r.student_id) });
});

/* Mark a student's lesson complete. Honours body.weekId; falls back to the latest week when absent. */
teacherRoutes.post("/students/:studentId/complete", async (c) => {
  const { studentId } = c.req.param();
  const teacher = await getTeacherById(c.env.DB, c.get("teacherId")) as any;
  if (!teacher?.class_id) return c.json({ error: "No class assigned" }, 400);

  let body: { weekId?: unknown } = {};
  try { body = await c.req.json(); } catch { /* no / invalid body → fall back to latest week */ }

  let weekId: number;
  if (body.weekId !== undefined && body.weekId !== null) {
    const requested = typeof body.weekId === "string" ? Number(body.weekId) : body.weekId;
    if (typeof requested !== "number" || !Number.isInteger(requested) || requested <= 0) {
      return c.json({ error: "weekId must be a positive integer" }, 400);
    }
    if (!(await getWeek(c.env.DB, requested))) return c.json({ error: "Week not found" }, 404);
    weekId = requested;
  } else {
    const week = await getLatestWeek(c.env.DB) as any;
    if (!week) return c.json({ error: "No weeks found" }, 404);
    weekId = Number(week.id);
  }

  const ok = await markComplete(c.env.DB, studentId, weekId, teacher.class_id);
  if (!ok) return c.json({ error: "Student not found in your class" }, 404);
  return c.json({ success: true, weekId });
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
