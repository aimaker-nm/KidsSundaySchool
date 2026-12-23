import { describe, it, expect, beforeAll } from "vitest";
import { env } from "cloudflare:test";
import app from "../src/index";
import {
  get, post, put, registerChurch, createClass, createStudent, createTeacher, assignStudent, login,
  mockBrevo, PASSWORD,
} from "./helpers";

/* Regressions for the bugs found by the site audit (local walk-through of every role). */

beforeAll(() => mockBrevo());

const classCount = async (churchId: string) =>
  (await env.DB.prepare("SELECT COUNT(*) AS c FROM classes WHERE church_id = ?").bind(churchId).first<{ c: number }>())!.c;

describe("POST /admin/classes with a teacher", () => {
  it("creates nothing when the teacher email is already taken", async () => {
    const church = await registerChurch("DupTeacher");
    const existing = await createTeacher(church.token, "5-9");
    const before = await classCount(church.churchId);
    const r = await post("/admin/classes", {
      className: "Orphan Test", ageGroup: "0-4",
      teacherName: "Dup", teacherEmail: existing.email, teacherPassword: PASSWORD,
    }, { token: church.token });
    expect(r.status).toBe(409);
    expect(await classCount(church.churchId)).toBe(before);
  });

  it("creates nothing when the teacher password is too short", async () => {
    const church = await registerChurch("ShortPw");
    const r = await post("/admin/classes", {
      className: "Orphan Test", ageGroup: "0-4",
      teacherName: "T", teacherEmail: "short-pw@example.test", teacherPassword: "123",
    }, { token: church.token });
    expect(r.status).toBe(400);
    expect(await classCount(church.churchId)).toBe(0);
  });

  it("rejects partial teacher fields instead of silently skipping the teacher", async () => {
    const church = await registerChurch("Partial");
    const r = await post("/admin/classes", {
      className: "Half", ageGroup: "0-4", teacherName: "T", teacherEmail: "half@example.test",
    }, { token: church.token });
    expect(r.status).toBe(400);
    expect(await classCount(church.churchId)).toBe(0);
  });

  it("creates the class and a linked teacher who can sign in and see the class's students", async () => {
    const church = await registerChurch("WithTeacher");
    const r = await post("/admin/classes", {
      className: "Explorers", ageGroup: "5-9",
      teacherName: "Tess", teacherEmail: "tess@example.test", teacherPassword: PASSWORD,
    }, { token: church.token });
    expect(r.status).toBe(201);
    expect(r.json.teacherId).toBeTruthy();
    const classes = await get("/admin/classes", { token: church.token });
    expect(classes.json.find((c: any) => c.id === r.json.classId)?.teacher_email).toBe("tess@example.test");

    const student = await createStudent(church.token, "5-9");
    expect((await assignStudent(church.token, student.id, r.json.classId)).status).toBe(200);
    const tl = await login("tess@example.test");
    const list = await get("/teacher/students", { token: tl.json.token });
    expect(list.json.map((s: any) => s.id)).toEqual([student.id]);
  });
});

describe("PUT /admin/church (rename)", () => {
  it("keeps the slug, so the sign-in URL and magic links keep working", async () => {
    const church = await registerChurch("Probe");
    const r = await put("/admin/church", { name: "Probe Church Renamed" }, { token: church.token });
    expect(r.status).toBe(200);
    expect(r.json.slug).toBe(church.slug);
    expect((await get(`/auth/church/${church.slug}`)).json.name).toBe("Probe Church Renamed");
    const s = await createStudent(church.token, "5-9");
    expect(new URL(s.magicLink).hostname.startsWith(`${church.slug}.`)).toBe(true);
  });

  it("returns the admin's name with the church profile", async () => {
    const church = await registerChurch("AdminName");
    const r = await get("/admin/church", { token: church.token });
    expect(r.json.admin_name).toMatch(/^Admin \d+$/);
  });
});

describe("PUT /admin/students/:id validation", () => {
  it("rejects a bad age group, empty name and bad email; 404s an unknown id", async () => {
    const church = await registerChurch("StudentEdit");
    const s = await createStudent(church.token, "5-9");
    const path = `/admin/students/${s.id}`;
    expect((await put(path, { ageGroup: "banana" }, { token: church.token })).status).toBe(400);
    expect((await put(path, { name: "  " }, { token: church.token })).status).toBe(400);
    expect((await put(path, { parentEmail: "zzz" }, { token: church.token })).status).toBe(400);
    expect((await put("/admin/students/nope", { name: "X" }, { token: church.token })).status).toBe(404);
  });

  it("does not edit another church's student", async () => {
    const a = await registerChurch("EditA");
    const b = await registerChurch("EditB");
    const s = await createStudent(b.token, "5-9");
    expect((await put(`/admin/students/${s.id}`, { name: "Hijacked" }, { token: a.token })).status).toBe(404);
  });

  it("moves the student to the class for their new age group", async () => {
    const church = await registerChurch("AgeMove");
    const young = await createClass(church.token, "0-4");
    const older = await createClass(church.token, "5-9");
    const s = await createStudent(church.token, "0-4");
    expect((await assignStudent(church.token, s.id, young)).status).toBe(200);
    expect((await put(`/admin/students/${s.id}`, { ageGroup: "5-9" }, { token: church.token })).status).toBe(200);
    const row = await env.DB.prepare("SELECT class_id, age_group FROM students WHERE id = ?").bind(s.id).first<any>();
    expect(row).toEqual({ class_id: older, age_group: "5-9" });
  });

  it("keeps the class when the age group is unchanged", async () => {
    const church = await registerChurch("AgeSame");
    const cls = await createClass(church.token, "5-9");
    const s = await createStudent(church.token, "5-9");
    await assignStudent(church.token, s.id, cls);
    expect((await put(`/admin/students/${s.id}`, { ageGroup: "5-9", name: "Renamed" }, { token: church.token })).status).toBe(200);
    const row = await env.DB.prepare("SELECT class_id, name FROM students WHERE id = ?").bind(s.id).first<any>();
    expect(row).toEqual({ class_id: cls, name: "Renamed" });
  });
});

describe("email and name validation", () => {
  it("rejects invalid emails for students, teachers and registration", async () => {
    const church = await registerChurch("Emails");
    expect((await post("/admin/students", { name: "A", parentName: "P", parentEmail: "not-an-email", ageGroup: "5-9" }, { token: church.token })).status).toBe(400);
    expect((await post("/admin/teachers", { name: "T", email: "nope", password: PASSWORD, ageGroup: "5-9" }, { token: church.token })).status).toBe(400);
    expect((await post("/auth/register", { name: "N", church: "Bad Email Church", email: "bad", password: PASSWORD })).status).toBe(400);
  });

  it("rejects whitespace-only names at registration", async () => {
    expect((await post("/auth/register", { name: "   ", church: "Blank Admin Church", email: "blank1@example.test", password: PASSWORD })).status).toBe(400);
    expect((await post("/auth/register", { name: "N", church: "   ", email: "blank2@example.test", password: PASSWORD })).status).toBe(400);
  });
});

describe("misc", () => {
  it("returns 400 (not 500) for a malformed JSON body", async () => {
    const res = await app.request("/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json", "cf-connecting-ip": "10.250.0.1" }, body: "{",
    }, env);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid JSON body" });
  });

  it("keeps accented letters in slugs as their base letter", async () => {
    const r = await post("/auth/register", { name: "N", church: "Église Évangélique", email: "eglise@example.test", password: PASSWORD });
    expect(r.status).toBe(201);
    expect(r.json.slug).toBe("eglise-evangelique");
  });

  it("forgot-password gives the same answer for registered and unknown emails", async () => {
    const church = await registerChurch("Forgot");
    const known = await post("/auth/forgot-password", { email: church.email });
    const unknown = await post("/auth/forgot-password", { email: "nobody-here@example.test" });
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(known.json).toEqual(unknown.json);
  });
});
