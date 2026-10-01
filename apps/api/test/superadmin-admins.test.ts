import { describe, it, expect } from "vitest";
import { env } from "cloudflare:test";
import { deleteSuperAdmin } from "@kss/db";
import { get, post, del, registerChurch, createTeacher, login, PASSWORD } from "./helpers";

const SECRET = "test-setup-secret"; // matches vitest.config.mts

/** Creates the first super admin through /setup and returns its token + id. */
async function rootAdmin(): Promise<{ token: string; id: string }> {
  const r = await post("/superadmin/setup", { name: "Root", email: "root@example.test", password: PASSWORD }, { headers: { "X-Setup-Secret": SECRET } });
  if (r.status !== 201) throw new Error(`setup failed: ${r.status} ${JSON.stringify(r.json)}`);
  const row = await env.DB.prepare("SELECT id FROM super_admins WHERE email = ?").bind("root@example.test").first<{ id: string }>();
  return { token: r.json.token, id: row!.id };
}

/** Adds a super admin through the API and signs in as them. */
async function addAdmin(token: string, email: string, name = "Second"): Promise<{ id: string; token: string }> {
  const r = await post("/superadmin/data/admins", { name, email, password: PASSWORD }, { token });
  if (r.status !== 201) throw new Error(`add failed: ${r.status} ${JSON.stringify(r.json)}`);
  const l = await post("/superadmin/login", { email, password: PASSWORD });
  if (l.status !== 200) throw new Error(`login failed: ${l.status}`);
  return { id: r.json.id, token: l.json.token };
}

describe("GET /superadmin/data/admins", () => {
  it("lists super admins without password hashes and marks the caller", async () => {
    const root = await rootAdmin();
    const second = await addAdmin(root.token, "second@example.test");

    const r = await get("/superadmin/data/admins", { token: root.token });
    expect(r.status).toBe(200);
    expect(r.json).toHaveLength(2);
    for (const a of r.json) {
      expect(Object.keys(a).sort()).toEqual(["createdAt", "email", "id", "isYou", "name"]);
      expect(JSON.stringify(a)).not.toMatch(/password|pbkdf2/i);
    }
    const byId = Object.fromEntries(r.json.map((a: any) => [a.id, a]));
    expect(byId[root.id]).toMatchObject({ email: "root@example.test", name: "Root", isYou: true });
    expect(byId[second.id]).toMatchObject({ email: "second@example.test", isYou: false });
    expect(typeof byId[root.id].createdAt).toBe("string");

    // isYou follows whoever is asking.
    const asSecond = await get("/superadmin/data/admins", { token: second.token });
    const mine = asSecond.json.filter((a: any) => a.isYou).map((a: any) => a.id);
    expect(mine).toEqual([second.id]);
  });
});

describe("POST /superadmin/data/admins", () => {
  it("creates a super admin who can sign in and use the panel", async () => {
    const root = await rootAdmin();
    const church = await registerChurch("Visible");

    const r = await post("/superadmin/data/admins", { name: "  Grace  ", email: "  Grace@Example.TEST ", password: PASSWORD }, { token: root.token });
    expect(r.status).toBe(201);
    expect(r.json).toEqual({ id: expect.any(String), name: "Grace", email: "grace@example.test" });
    expect(JSON.stringify(r.json)).not.toMatch(/password/i);

    const l = await post("/superadmin/login", { email: "grace@example.test", password: PASSWORD });
    expect(l.status).toBe(200);
    const churches = await get("/superadmin/data/churches", { token: l.json.token });
    expect(churches.status).toBe(200);
    expect(churches.json.map((c: any) => c.id)).toContain(church.churchId);

    // The stored password is hashed, never plain.
    const row = await env.DB.prepare("SELECT password_hash FROM super_admins WHERE id = ?").bind(r.json.id).first<{ password_hash: string }>();
    expect(row!.password_hash).not.toBe(PASSWORD);
  });

  it("returns 409 for an email that already belongs to a super admin (case-insensitive)", async () => {
    const root = await rootAdmin();
    const dup = await post("/superadmin/data/admins", { name: "Dup", email: "ROOT@example.test", password: PASSWORD }, { token: root.token });
    expect(dup.status).toBe(409);
    expect(dup.json.error).toMatch(/already exists/);
  });

  it("rejects a short password, a missing name and an invalid email with 400", async () => {
    const root = await rootAdmin();
    const short = await post("/superadmin/data/admins", { name: "Short", email: "short@example.test", password: "1234567" }, { token: root.token });
    expect(short.status).toBe(400);
    expect(short.json.error).toBe("Password must be at least 8 characters");

    const noName = await post("/superadmin/data/admins", { name: "  ", email: "n@example.test", password: PASSWORD }, { token: root.token });
    expect(noName.status).toBe(400);
    const badEmail = await post("/superadmin/data/admins", { name: "Bad", email: "not-an-email", password: PASSWORD }, { token: root.token });
    expect(badEmail.status).toBe(400);

    const list = await get("/superadmin/data/admins", { token: root.token });
    expect(list.json).toHaveLength(1);
  });
});

describe("authorisation", () => {
  it("refuses church admin and teacher tokens on all three routes", async () => {
    const root = await rootAdmin();
    const church = await registerChurch("Outsider");
    const teacher = await createTeacher(church.token, "5-9");
    const teacherToken = (await login(teacher.email, PASSWORD, church.slug)).json.token;
    expect(typeof teacherToken).toBe("string");

    for (const token of [church.token, teacherToken]) {
      const list = await get("/superadmin/data/admins", { token });
      expect(list.status).toBe(403);
      expect(list.json.error).toBe("Super admin access required");
      const add = await post("/superadmin/data/admins", { name: "Evil", email: "evil@example.test", password: PASSWORD }, { token });
      expect(add.status).toBe(403);
      const rm = await del(`/superadmin/data/admins/${root.id}`, { token });
      expect(rm.status).toBe(403);
    }
    expect((await get("/superadmin/data/admins")).status).toBe(401);

    const count = await env.DB.prepare("SELECT COUNT(*) AS c FROM super_admins").first<{ c: number }>();
    expect(count!.c).toBe(1);
  });
});

describe("DELETE /superadmin/data/admins/:id", () => {
  it("refuses to remove your own account", async () => {
    const root = await rootAdmin();
    await addAdmin(root.token, "second@example.test");
    const r = await del(`/superadmin/data/admins/${root.id}`, { token: root.token });
    expect(r.status).toBe(400);
    expect(r.json.error).toBe("You can't remove your own account");
  });

  it("removes another super admin and their session stops working at once", async () => {
    const root = await rootAdmin();
    const second = await addAdmin(root.token, "second@example.test");
    expect((await get("/superadmin/data/churches", { token: second.token })).status).toBe(200);

    const r = await del(`/superadmin/data/admins/${second.id}`, { token: root.token });
    expect(r.status).toBe(200);

    const after = await get("/superadmin/data/churches", { token: second.token });
    expect(after.status).toBe(401);
    expect(after.json.error).toBe("Session expired");
    expect((await post("/superadmin/login", { email: "second@example.test", password: PASSWORD })).status).toBe(401);

    const list = await get("/superadmin/data/admins", { token: root.token });
    expect(list.json.map((a: any) => a.id)).toEqual([root.id]);
  });

  it("returns 404 for an unknown id", async () => {
    const root = await rootAdmin();
    const r = await del("/superadmin/data/admins/does-not-exist", { token: root.token });
    expect(r.status).toBe(404);
  });

  it("never removes the last remaining super admin", async () => {
    // Over HTTP the caller always exists and can't remove themselves, so "last" is only reachable
    // through a race. Simulate it: remove the others first, then try to delete the sole survivor.
    const root = await rootAdmin();
    const second = await addAdmin(root.token, "second@example.test");
    const third  = await addAdmin(root.token, "third@example.test");
    expect((await del(`/superadmin/data/admins/${second.id}`, { token: root.token })).status).toBe(200);
    expect(await deleteSuperAdmin(env.DB, third.id)).toBe("deleted");

    expect(await deleteSuperAdmin(env.DB, root.id)).toBe("last");
    expect(await deleteSuperAdmin(env.DB, "nope")).toBe("not_found");
    const count = await env.DB.prepare("SELECT COUNT(*) AS c FROM super_admins").first<{ c: number }>();
    expect(count!.c).toBe(1);
    expect((await get("/superadmin/data/admins", { token: root.token })).status).toBe(200);
  });

  it("two admins removing each other at the same time still leaves one", async () => {
    const root = await rootAdmin();
    const second = await addAdmin(root.token, "second@example.test");
    const [a, b] = await Promise.all([
      del(`/superadmin/data/admins/${second.id}`, { token: root.token }),
      del(`/superadmin/data/admins/${root.id}`, { token: second.token }),
    ]);
    const statuses = [a.status, b.status];
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    const loser = a.status === 200 ? b : a;
    expect([400, 401]).toContain(loser.status);
    const count = await env.DB.prepare("SELECT COUNT(*) AS c FROM super_admins").first<{ c: number }>();
    expect(count!.c).toBe(1);
  });
});
