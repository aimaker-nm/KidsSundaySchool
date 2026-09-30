import { describe, it, expect, beforeAll } from "vitest";
import { call, get, post, registerChurch, createClass, createStudent, createTeacher, assignStudent, login, mockBrevo } from "./helpers";

let teacherToken: string;
let studentId: string;
let outsiderId: string;

beforeAll(async () => {
  mockBrevo();
  const church = await registerChurch("Roster");
  const classId = await createClass(church.token, "5-9", "Sparrows");
  const otherClass = await createClass(church.token, "10-12", "Eagles");
  const s = await createStudent(church.token, "5-9", "Ruth");
  await assignStudent(church.token, s.id, classId);
  studentId = s.id;
  const o = await createStudent(church.token, "10-12", "Sam");
  await assignStudent(church.token, o.id, otherClass);
  outsiderId = o.id;
  const t = await createTeacher(church.token, "5-9", classId);
  teacherToken = (await login(t.email)).json.token;
});

describe("POST /teacher/students/:id/complete", () => {
  it("honours body.weekId", async () => {
    const r = await post(`/teacher/students/${studentId}/complete`, { weekId: 2 }, { token: teacherToken });
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ success: true, weekId: 2 });

    expect((await get("/teacher/completions/2", { token: teacherToken })).json).toEqual({ studentIds: [studentId] });
    expect((await get("/teacher/completions/1", { token: teacherToken })).json).toEqual({ studentIds: [] });
    expect((await get("/teacher/completions/3", { token: teacherToken })).json).toEqual({ studentIds: [] });

    const roster = await get("/teacher/students", { token: teacherToken });
    expect(roster.json.map((s: any) => [s.id, s.completed_weeks])).toEqual([[studentId, [2]]]);
  });

  it("accepts weekId as a numeric string and is idempotent", async () => {
    expect((await post(`/teacher/students/${studentId}/complete`, { weekId: "1" }, { token: teacherToken })).json.weekId).toBe(1);
    expect((await post(`/teacher/students/${studentId}/complete`, { weekId: 1 }, { token: teacherToken })).status).toBe(200);
    expect((await get("/teacher/completions/1", { token: teacherToken })).json).toEqual({ studentIds: [studentId] });
  });

  it("falls back to the latest week when no weekId is sent", async () => {
    const noBody = await call("POST", `/teacher/students/${studentId}/complete`, { token: teacherToken });
    expect(noBody.status).toBe(200);
    expect(noBody.json.weekId).toBe(3);
    const emptyBody = await post(`/teacher/students/${studentId}/complete`, {}, { token: teacherToken });
    expect(emptyBody.json.weekId).toBe(3);
  });

  it("rejects an invalid or unknown weekId", async () => {
    expect((await post(`/teacher/students/${studentId}/complete`, { weekId: 0 }, { token: teacherToken })).status).toBe(400);
    expect((await post(`/teacher/students/${studentId}/complete`, { weekId: "abc" }, { token: teacherToken })).status).toBe(400);
    expect((await post(`/teacher/students/${studentId}/complete`, { weekId: 1.5 }, { token: teacherToken })).status).toBe(400);
    const missing = await post(`/teacher/students/${studentId}/complete`, { weekId: 99 }, { token: teacherToken });
    expect(missing.status).toBe(404);
    expect(missing.json.error).toBe("Week not found");
    expect((await get("/teacher/completions/99", { token: teacherToken })).json).toEqual({ studentIds: [] });
  });

  it("refuses students outside the teacher's class", async () => {
    const r = await post(`/teacher/students/${outsiderId}/complete`, { weekId: 1 }, { token: teacherToken });
    expect(r.status).toBe(404);
    expect(r.json.error).toBe("Student not found in your class");
  });
});

describe("teacher attendance", () => {
  it("marks and unmarks attendance for the teacher's own class only", async () => {
    const mark = await post("/teacher/attendance", { weekId: 1, presentIds: [studentId, outsiderId] }, { token: teacherToken });
    expect(mark.status).toBe(200);
    expect((await get("/teacher/attendance/1", { token: teacherToken })).json).toEqual([studentId]);
    await post("/teacher/attendance", { weekId: 1, absentIds: [studentId] }, { token: teacherToken });
    expect((await get("/teacher/attendance/1", { token: teacherToken })).json).toEqual([]);
  });
});
