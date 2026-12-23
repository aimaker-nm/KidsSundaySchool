import { describe, it, expect, beforeAll } from "vitest";
import { env } from "cloudflare:test";
import {
  get, post, del, registerChurch, createClass, createStudent, createTeacher, assignStudent, login,
  mockBrevo, PASSWORD,
} from "./helpers";

/* Regressions for the bugs found by the live production test. */

beforeAll(() => mockBrevo());

const count = async (sql: string, ...binds: unknown[]) =>
  (await env.DB.prepare(`SELECT COUNT(*) AS c FROM (${sql})`).bind(...binds).first<{ c: number }>())!.c;

/** A church with one class, a teacher in it and a student in it who has attendance + a completion. */
async function churchWithActivity(label: string) {
  const church = await registerChurch(label);
  const classId = await createClass(church.token, "5-9", `${label} Class`);
  const student = await createStudent(church.token, "5-9");
  expect((await assignStudent(church.token, student.id, classId)).status).toBe(200);
  const teacher = await createTeacher(church.token, "5-9", classId);
  const teacherToken = (await login(teacher.email)).json.token as string;
  expect((await post(`/teacher/students/${student.id}/complete`, { weekId: 1 }, { token: teacherToken })).status).toBe(200);
  expect((await post("/teacher/attendance", { weekId: 1, presentIds: [student.id] }, { token: teacherToken })).status).toBe(200);
  expect(await count("SELECT 1 FROM completions WHERE student_id = ?", student.id)).toBe(1);
  expect(await count("SELECT 1 FROM attendance WHERE student_id = ?", student.id)).toBe(1);
  return { church, classId, student, teacher, teacherToken };
}

describe("DELETE /admin/students/:id", () => {
  it("deletes a student who has a completion and attendance (was a 500 FK failure)", async () => {
    const { church, student } = await churchWithActivity("DelStudent");
    const r = await del(`/admin/students/${student.id}`, { token: church.token });
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ success: true });
    expect(await count("SELECT 1 FROM students WHERE id = ?", student.id)).toBe(0);
    expect(await count("SELECT 1 FROM completions WHERE student_id = ?", student.id)).toBe(0);
    expect(await count("SELECT 1 FROM attendance WHERE student_id = ?", student.id)).toBe(0);
  });

  it("returns 404 for a nonexistent id and for another church's student (which is left intact)", async () => {
    const { student } = await churchWithActivity("Victim");
    const other = await registerChurch("Attacker");
    const missing = await del("/admin/students/does-not-exist", { token: other.token });
    expect(missing.status).toBe(404);
    expect(missing.json).toEqual({ error: "Student not found" });
    const foreign = await del(`/admin/students/${student.id}`, { token: other.token });
    expect(foreign.status).toBe(404);
    expect(await count("SELECT 1 FROM students WHERE id = ?", student.id)).toBe(1);
    expect(await count("SELECT 1 FROM completions WHERE student_id = ?", student.id)).toBe(1);
    expect(await count("SELECT 1 FROM attendance WHERE student_id = ?", student.id)).toBe(1);
  });
});

describe("DELETE /admin/teachers/:id", () => {
  it("deletes a teacher who has a password reset token", async () => {
    const church = await registerChurch("DelTeacher");
    const teacher = await createTeacher(church.token, "5-9");
    expect((await post("/auth/forgot-password", { email: teacher.email })).status).toBe(200);
    expect(await count("SELECT 1 FROM password_reset_tokens WHERE teacher_id = ?", teacher.id)).toBe(1);
    const r = await del(`/admin/teachers/${teacher.id}`, { token: church.token });
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ success: true });
    expect(await count("SELECT 1 FROM teachers WHERE id = ?", teacher.id)).toBe(0);
    expect(await count("SELECT 1 FROM password_reset_tokens WHERE teacher_id = ?", teacher.id)).toBe(0);
  });

  it("re-points students' legacy teacher_id to the church admin instead of relying on ON DELETE SET NULL", async () => {
    const { church, student, teacher } = await churchWithActivity("Repoint");
    await env.DB.prepare("UPDATE students SET teacher_id = ? WHERE id = ?").bind(teacher.id, student.id).run();
    expect((await del(`/admin/teachers/${teacher.id}`, { token: church.token })).status).toBe(200);
    const row = await env.DB.prepare("SELECT teacher_id FROM students WHERE id = ?").bind(student.id).first<{ teacher_id: string }>();
    expect(row?.teacher_id).toBe(church.adminId);
  });

  it("returns 404 for a nonexistent id and for another church's teacher (which is left intact)", async () => {
    const victim = await registerChurch("TVictim");
    const teacher = await createTeacher(victim.token, "5-9");
    const other = await registerChurch("TAttacker");
    expect((await del("/admin/teachers/does-not-exist", { token: other.token })).status).toBe(404);
    const foreign = await del(`/admin/teachers/${teacher.id}`, { token: other.token });
    expect(foreign.status).toBe(404);
    expect(foreign.json).toEqual({ error: "Teacher not found" });
    expect(await count("SELECT 1 FROM teachers WHERE id = ?", teacher.id)).toBe(1);
  });

  it("refuses to delete the church's admin account, including the caller's own", async () => {
    const church = await registerChurch("SelfDelete");
    const res = await del(`/admin/teachers/${church.adminId}`, { token: church.token });
    expect(res.status).toBe(404);
    expect(await count("SELECT 1 FROM teachers WHERE id = ?", church.adminId)).toBe(1);
    expect((await get("/admin/classes", { token: church.token })).status).toBe(200);
  });
});

describe("DELETE /admin/classes/:id", () => {
  it("removes the class's attendance rows and unassigns its students", async () => {
    const { church, classId, student } = await churchWithActivity("DelClass");
    const r = await del(`/admin/classes/${classId}`, { token: church.token });
    expect(r.status).toBe(200);
    expect(await count("SELECT 1 FROM attendance WHERE class_id = ?", classId)).toBe(0);
    expect(await count("SELECT 1 FROM students WHERE id = ? AND class_id IS NULL", student.id)).toBe(1);
    expect(await count("SELECT 1 FROM teachers WHERE class_id = ?", classId)).toBe(0);
    // The student and their completion survive the class
    expect(await count("SELECT 1 FROM completions WHERE student_id = ?", student.id)).toBe(1);
  });
});

describe("DELETE /superadmin/data/churches/:id", () => {
  it("leaves no attendance, completions, students, classes, teachers or tokens behind", async () => {
    const { church, classId, student, teacher } = await churchWithActivity("Cascade");
    // Attendance whose class is already gone (the old cascade missed these) ...
    await env.DB.prepare("INSERT INTO attendance (id, student_id, class_id, week_id) VALUES (?, ?, ?, 2)")
      .bind(crypto.randomUUID(), student.id, "deleted-class").run();
    // ... and a reset token for the teacher.
    expect((await post("/auth/forgot-password", { email: teacher.email })).status).toBe(200);
    const survivor = await churchWithActivity("Bystander");

    const sa = await post("/superadmin/setup", { name: "Root", email: "root@example.test", password: PASSWORD },
      { headers: { "X-Setup-Secret": "test-setup-secret" } });
    expect(sa.status).toBe(201);
    const r = await del(`/superadmin/data/churches/${church.churchId}`, { token: sa.json.token });
    expect(r.status).toBe(200);

    expect(await count("SELECT 1 FROM attendance WHERE student_id = ? OR class_id = ?", student.id, classId)).toBe(0);
    expect(await count("SELECT 1 FROM completions WHERE student_id = ?", student.id)).toBe(0);
    expect(await count("SELECT 1 FROM students WHERE church_id = ?", church.churchId)).toBe(0);
    expect(await count("SELECT 1 FROM classes WHERE church_id = ?", church.churchId)).toBe(0);
    expect(await count("SELECT 1 FROM teachers WHERE church_id = ?", church.churchId)).toBe(0);
    expect(await count("SELECT 1 FROM password_reset_tokens WHERE teacher_id = ?", teacher.id)).toBe(0);
    expect(await count("SELECT 1 FROM churches WHERE id = ?", church.churchId)).toBe(0);
    // Other churches are untouched
    expect(await count("SELECT 1 FROM attendance WHERE student_id = ?", survivor.student.id)).toBe(1);
    expect(await count("SELECT 1 FROM completions WHERE student_id = ?", survivor.student.id)).toBe(1);
  });
});

describe("JWTs of deleted accounts", () => {
  it("rejects a deleted teacher's token with 401 'Session expired'", async () => {
    const church = await registerChurch("GoneTeacher");
    const teacher = await createTeacher(church.token, "5-9");
    const token = (await login(teacher.email)).json.token as string;
    expect((await get("/teacher/me", { token })).status).toBe(200);
    expect((await del(`/admin/teachers/${teacher.id}`, { token: church.token })).status).toBe(200);
    const r = await get("/teacher/me", { token });
    expect(r.status).toBe(401);
    expect(r.json).toEqual({ error: "Session expired" });
  });

  it("rejects a deleted admin's token (church deleted) with 401 'Session expired'", async () => {
    const church = await registerChurch("GoneAdmin");
    expect((await get("/admin/students", { token: church.token })).status).toBe(200);
    const sa = await post("/superadmin/setup", { name: "Root", email: "root2@example.test", password: PASSWORD },
      { headers: { "X-Setup-Secret": "test-setup-secret" } });
    expect((await del(`/superadmin/data/churches/${church.churchId}`, { token: sa.json.token })).status).toBe(200);
    const r = await get("/admin/students", { token: church.token });
    expect(r.status).toBe(401);
    expect(r.json).toEqual({ error: "Session expired" });
  });

  it("rejects a deleted super admin's token with 401 'Session expired'", async () => {
    const sa = await post("/superadmin/setup", { name: "Root", email: "root3@example.test", password: PASSWORD },
      { headers: { "X-Setup-Secret": "test-setup-secret" } });
    expect((await get("/superadmin/data/churches", { token: sa.json.token })).status).toBe(200);
    await env.DB.prepare("DELETE FROM super_admins").run();
    const r = await get("/superadmin/data/churches", { token: sa.json.token });
    expect(r.status).toBe(401);
    expect(r.json).toEqual({ error: "Session expired" });
  });

  it("rejects a token whose role no longer matches the account (demoted admin)", async () => {
    const church = await registerChurch("Demoted");
    await env.DB.prepare("UPDATE teachers SET role = 'teacher' WHERE id = ?").bind(church.adminId).run();
    const r = await get("/admin/students", { token: church.token });
    expect(r.status).toBe(401);
    expect(r.json).toEqual({ error: "Session expired" });
  });
});

describe("GET /teacher/students", () => {
  it("returns only whitelisted student fields to teachers (no token, no parent contact)", async () => {
    const { teacherToken, student } = await churchWithActivity("NoToken");
    const r = await get("/teacher/students", { token: teacherToken });
    expect(r.status).toBe(200);
    expect(r.json).toHaveLength(1);
    expect(r.json[0].id).toBe(student.id);
    expect(r.json[0]).not.toHaveProperty("magic_token");
    expect(Object.keys(r.json[0]).sort()).toEqual(["age_group", "class_id", "completed_weeks", "id", "name"]);
    expect(JSON.stringify(r.json)).not.toContain(student.magicToken);
  });
});

describe("app.onError", () => {
  it("turns an unhandled error into a JSON 500", async () => {
    const brokenDb = { prepare() { throw new Error("D1_ERROR: boom"); } } as unknown as D1Database;
    const r = await get("/child?token=anything", { envOverride: { DB: brokenDb } });
    expect(r.status).toBe(500);
    expect(r.res.headers.get("content-type")).toMatch(/application\/json/);
    expect(r.json).toEqual({ error: "Something went wrong" });
  });
});
