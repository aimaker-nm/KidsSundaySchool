import { describe, it, expect, beforeAll } from "vitest";
import { get, registerChurch, createClass, createStudent, assignStudent, mockBrevo, type StudentFixture } from "./helpers";

let church: Awaited<ReturnType<typeof registerChurch>>;
let student: StudentFixture;
let unassigned: StudentFixture;

beforeAll(async () => {
  mockBrevo();
  church = await registerChurch("Magic");
  const classId = await createClass(church.token, "5-9", "Sunbeams");
  student = await createStudent(church.token, "5-9", "Micah");
  await assignStudent(church.token, student.id, classId);
  unassigned = await createStudent(church.token, "10-12", "Zoe");
});

describe("GET /child?token=", () => {
  it("returns only the whitelisted fields for the student", async () => {
    const r = await get(`/child?token=${encodeURIComponent(student.magicToken)}`);
    expect(r.status).toBe(200);
    expect(Object.keys(r.json).sort()).toEqual(["completions", "currentLesson", "currentWeek", "student"]);
    expect(r.json.student).toEqual({ name: "Micah", ageGroup: "5-9", className: "Sunbeams" });
    expect(r.json.completions).toEqual([]);
    expect(r.json.currentWeek).toMatchObject({ id: 3 }); // latest seeded week
    expect(r.json.currentLesson).toMatchObject({ weekId: 3, ageGroup: "5-9" });

    // Nothing sensitive leaks anywhere in the payload.
    const raw = JSON.stringify(r.json);
    expect(raw).not.toContain(student.id);
    expect(raw).not.toContain(student.magicToken);
    expect(raw).not.toContain(church.churchId);
    expect(raw).not.toMatch(/parent/i);
    expect(raw).not.toMatch(/magic_token|church_id|class_id|teacher_id/);
  });

  it("works with a null className for an unassigned student", async () => {
    const r = await get(`/child?token=${encodeURIComponent(unassigned.magicToken)}`);
    expect(r.status).toBe(200);
    expect(r.json.student).toEqual({ name: "Zoe", ageGroup: "10-12", className: null });
  });

  it("accepts the token as a Bearer header and via the legacy /child/:token path", async () => {
    const bearer = await get("/child", { token: student.magicToken });
    expect(bearer.status).toBe(200);
    expect(bearer.json.student.name).toBe("Micah");
    const legacy = await get(`/child/${encodeURIComponent(student.magicToken)}`);
    expect(legacy.status).toBe(200);
    expect(legacy.json.student.name).toBe("Micah");
  });

  it("returns 404 for a missing or unknown token", async () => {
    expect((await get("/child")).status).toBe(404);
    expect((await get("/child?token=not-a-real-token")).status).toBe(404);
  });
});

describe("GET /child/lesson/:weekId/:ageGroup", () => {
  it("returns the lesson for the student's own age group", async () => {
    const r = await get(`/child/lesson/1/5-9?token=${encodeURIComponent(student.magicToken)}`);
    expect(r.status).toBe(200);
    expect(Object.keys(r.json).sort()).toEqual(["lesson", "student", "week"]);
    expect(r.json.week).toMatchObject({ id: 1, title: "Blessed to Be a Blessing" });
    expect(r.json.lesson).toMatchObject({ weekId: 1, ageGroup: "5-9" });
    expect(Array.isArray(r.json.lesson.bibleTeaching)).toBe(true);
    expect(Array.isArray(r.json.lesson.workbook.sections)).toBe(true);
  });

  it("returns 403 with the student's real age group when another age group is requested", async () => {
    for (const other of ["0-4", "10-12", "13-19"]) {
      const r = await get(`/child/lesson/1/${other}?token=${encodeURIComponent(student.magicToken)}`);
      expect(r.status).toBe(403);
      expect(r.json).toEqual({ error: "Forbidden", ageGroup: "5-9" });
    }
  });

  it("returns 401 without a token and 404 for an unknown week", async () => {
    expect((await get("/child/lesson/1/5-9")).status).toBe(401);
    expect((await get(`/child/lesson/999/5-9?token=${encodeURIComponent(student.magicToken)}`)).status).toBe(404);
    expect((await get(`/child/lesson/abc/5-9?token=${encodeURIComponent(student.magicToken)}`)).status).toBe(404);
  });
});
