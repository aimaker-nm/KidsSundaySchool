import { describe, it, expect, beforeAll } from "vitest";
import {
  get, put, post, del, registerChurch, createClass, createStudent, createTeacher, assignStudent, login, mockBrevo,
  type ChurchFixture,
} from "./helpers";

/**
 * Two churches, A and B, each with an admin, one class, one student in that class and one
 * teacher linked to that class. Every admin route in src/routes/admin.ts must scope by the
 * churchId carried in the JWT, so A's admin can neither read nor modify anything of B's.
 */
type Tenant = ChurchFixture & { classId: string; studentId: string; teacherId: string; teacherEmail: string };

async function tenant(label: string): Promise<Tenant> {
  const church = await registerChurch(label);
  const classId = await createClass(church.token, "5-9", `${label} class`);
  const student = await createStudent(church.token, "5-9", `${label} kid`);
  await assignStudent(church.token, student.id, classId);
  const teacher = await createTeacher(church.token, "5-9", classId);
  return { ...church, classId, studentId: student.id, teacherId: teacher.id, teacherEmail: teacher.email };
}

let A: Tenant;
let B: Tenant;

beforeAll(async () => {
  mockBrevo();
  A = await tenant("Alpha");
  B = await tenant("Beta");
});

describe("admin routes are church-scoped", () => {
  it("GET /admin/classes/:id/students refuses another church's class", async () => {
    expect((await get(`/admin/classes/${B.classId}/students`, { token: A.token })).status).toBe(404);
    const own = await get(`/admin/classes/${A.classId}/students`, { token: A.token });
    expect(own.status).toBe(200);
    expect(own.json.map((s: any) => s.id)).toEqual([A.studentId]);
  });

  it("GET /admin/classes/:id/attendance/:weekId refuses another church's class", async () => {
    expect((await get(`/admin/classes/${B.classId}/attendance/1`, { token: A.token })).status).toBe(404);
    expect((await get(`/admin/classes/${A.classId}/attendance/1`, { token: A.token })).status).toBe(200);
  });

  it("POST /admin/classes/:id/attendance cannot mark attendance in another church's class", async () => {
    const r = await post(`/admin/classes/${B.classId}/attendance`, { weekId: 1, presentIds: [B.studentId] }, { token: A.token });
    expect(r.status).toBe(404);
    expect((await get(`/admin/classes/${B.classId}/attendance/1`, { token: B.token })).json).toEqual([]);

    // Own class, but a foreign student id is silently ignored.
    const mixed = await post(`/admin/classes/${A.classId}/attendance`, { weekId: 1, presentIds: [A.studentId, B.studentId] }, { token: A.token });
    expect(mixed.status).toBe(200);
    expect((await get(`/admin/classes/${A.classId}/attendance/1`, { token: A.token })).json).toEqual([A.studentId]);
    expect((await get(`/admin/classes/${B.classId}/attendance/1`, { token: B.token })).json).toEqual([]);
  });

  it("PUT /admin/teachers/:id/class refuses foreign teachers and foreign classes", async () => {
    // B's teacher into A's class
    expect((await put(`/admin/teachers/${B.teacherId}/class`, { classId: A.classId }, { token: A.token })).status).toBe(404);
    // A's teacher into B's class
    expect((await put(`/admin/teachers/${A.teacherId}/class`, { classId: B.classId }, { token: A.token })).status).toBe(404);
    // B's teacher unlinked by A
    expect((await put(`/admin/teachers/${B.teacherId}/class`, { classId: null }, { token: A.token })).status).toBe(404);

    const bTeachers = await get("/admin/teachers", { token: B.token });
    expect(bTeachers.json.find((t: any) => t.id === B.teacherId).class_id).toBe(B.classId);
  });

  it("PUT /admin/students/:id/class refuses foreign students and foreign classes", async () => {
    expect((await put(`/admin/students/${B.studentId}/class`, { classId: A.classId }, { token: A.token })).status).toBe(404);
    expect((await put(`/admin/students/${A.studentId}/class`, { classId: B.classId }, { token: A.token })).status).toBe(404);
    expect((await put(`/admin/students/${B.studentId}/class`, { classId: null }, { token: A.token })).status).toBe(404);

    const bStudents = await get("/admin/students", { token: B.token });
    expect(bStudents.json.find((s: any) => s.id === B.studentId).class_id).toBe(B.classId);
    const aStudents = await get("/admin/students", { token: A.token });
    expect(aStudents.json.find((s: any) => s.id === A.studentId).class_id).toBe(A.classId);
  });

  it("DELETE /admin/classes/:id refuses another church's class and leaves it intact", async () => {
    expect((await del(`/admin/classes/${B.classId}`, { token: A.token })).status).toBe(404);
    const bClasses = await get("/admin/classes", { token: B.token });
    expect(bClasses.json.map((c: any) => c.id)).toEqual([B.classId]);
    expect(bClasses.json[0].teacher_id).toBe(B.teacherId);
    expect(bClasses.json[0].student_count).toBe(1);
  });

  it("DELETE /admin/students/:id and /admin/teachers/:id are 404 no-ops across churches", async () => {
    expect((await del(`/admin/students/${B.studentId}`, { token: A.token })).status).toBe(404);
    expect((await del(`/admin/teachers/${B.teacherId}`, { token: A.token })).status).toBe(404);
    expect((await get("/admin/students", { token: B.token })).json.map((s: any) => s.id)).toEqual([B.studentId]);
    expect((await get("/admin/teachers", { token: B.token })).json.map((t: any) => t.id)).toEqual([B.teacherId]);
  });

  it("PUT /admin/teachers/:id/password refuses another church's teacher", async () => {
    const r = await put(`/admin/teachers/${B.teacherId}/password`, { password: "hijacked-pass" }, { token: A.token });
    expect(r.status).toBe(404);
    expect((await login(B.teacherEmail)).status).toBe(200);
    expect((await login(B.teacherEmail, "hijacked-pass")).status).toBe(401);
  });

  it("list endpoints only return the caller's church", async () => {
    expect((await get("/admin/classes", { token: A.token })).json.map((c: any) => c.id)).toEqual([A.classId]);
    expect((await get("/admin/students", { token: A.token })).json.map((s: any) => s.id)).toEqual([A.studentId]);
    expect((await get("/admin/teachers", { token: A.token })).json.map((t: any) => t.id)).toEqual([A.teacherId]);
    expect((await get("/admin/church", { token: A.token })).json.id).toBe(A.churchId);
  });

  it("teachers (non-admin) get 403 on /admin/*", async () => {
    const t = await login(A.teacherEmail);
    expect(t.status).toBe(200);
    const r = await get("/admin/classes", { token: t.json.token });
    expect(r.status).toBe(403);
    expect(r.json.error).toBe("Admin access required");
  });
});

describe("reports are church-scoped", () => {
  it("attendance report only contains the caller's classes and students", async () => {
    // Mark everyone present in week 1 in both churches.
    expect((await post(`/admin/classes/${A.classId}/attendance`, { weekId: 1, presentIds: [A.studentId] }, { token: A.token })).status).toBe(200);
    expect((await post(`/admin/classes/${B.classId}/attendance`, { weekId: 1, presentIds: [B.studentId] }, { token: B.token })).status).toBe(200);
    expect((await post(`/admin/classes/${B.classId}/attendance`, { weekId: 2, presentIds: [B.studentId] }, { token: B.token })).status).toBe(200);

    const a = await get("/admin/reports/attendance", { token: A.token });
    expect(a.status).toBe(200);
    expect(a.json.weeks.map((w: any) => w.id)).toEqual([1, 2, 3]);
    expect(a.json.classes.map((c: any) => c.classId)).toEqual([A.classId]);
    expect(a.json.classes[0].weeks).toEqual([
      { weekId: 1, present: 1, total: 1, recorded: true },
      { weekId: 2, present: 0, total: 1, recorded: false },
      { weekId: 3, present: 0, total: 1, recorded: false },
    ]);
    expect(a.json.students).toEqual([
      expect.objectContaining({ studentId: A.studentId, classId: A.classId, presentCount: 1, totalWeeks: 3, recordedWeeks: 1 }),
    ]);

    const b = await get("/admin/reports/attendance?from=1&to=2", { token: B.token });
    expect(b.json.classes.map((c: any) => c.classId)).toEqual([B.classId]);
    expect(b.json.students).toEqual([expect.objectContaining({ studentId: B.studentId, presentCount: 2, totalWeeks: 2 })]);
  });

  it("completions report only contains the caller's classes and students", async () => {
    const tB = (await login(B.teacherEmail)).json.token;
    expect((await post(`/teacher/students/${B.studentId}/complete`, { weekId: 1 }, { token: tB })).status).toBe(200);
    expect((await post(`/teacher/students/${B.studentId}/complete`, { weekId: 3 }, { token: tB })).status).toBe(200);

    const a = await get("/admin/reports/completions", { token: A.token });
    expect(a.status).toBe(200);
    expect(a.json.classes.map((c: any) => c.classId)).toEqual([A.classId]);
    expect(a.json.classes[0].weeks.map((w: any) => w.completed)).toEqual([0, 0, 0]);
    expect(a.json.students).toEqual([expect.objectContaining({ studentId: A.studentId, completedWeeks: 0, completedWeekIds: [] })]);

    const b = await get("/admin/reports/completions", { token: B.token });
    expect(b.json.classes.map((c: any) => c.classId)).toEqual([B.classId]);
    expect(b.json.classes[0].weeks.map((w: any) => w.completed)).toEqual([1, 0, 1]);
    expect(b.json.students).toEqual([expect.objectContaining({ studentId: B.studentId, completedWeeks: 2, completedWeekIds: [1, 3] })]);
  });

  it("validates the week range", async () => {
    expect((await get("/admin/reports/attendance?from=3&to=1", { token: A.token })).status).toBe(400);
    expect((await get("/admin/reports/completions?from=abc", { token: A.token })).status).toBe(400);
  });
});
