import { describe, it, expect } from "vitest";
import { env } from "cloudflare:test";
import { get, post, login, registerChurch, signJWTWithExp, PASSWORD } from "./helpers";

describe("register → login → JWT", () => {
  it("registers a church + admin and the returned JWT works on a protected route", async () => {
    const r = await post("/auth/register", {
      name: "Ada", church: "Grace Chapel", email: "Ada@Grace.Test", password: PASSWORD,
    });
    expect(r.status).toBe(201);
    expect(r.json.slug).toBe("grace-chapel");
    expect(r.json.teacher.role).toBe("admin");
    expect(typeof r.json.token).toBe("string");

    const me = await get("/teacher/me", { token: r.json.token });
    expect(me.status).toBe(200);
    expect(me.json.id).toBe(r.json.teacher.id);
    expect(me.json.email).toBe("ada@grace.test"); // normalised

    const church = await get("/auth/church/grace-chapel");
    expect(church.status).toBe(200);
    expect(church.json).toEqual({ id: r.json.teacher.churchId, name: "Grace Chapel", slug: "grace-chapel" });
  });

  it("logs in with the registered credentials and rejects a wrong password", async () => {
    const c = await registerChurch("Login");
    const ok = await login(c.email);
    expect(ok.status).toBe(200);
    expect(ok.json.slug).toBe(c.slug);
    expect(ok.json.teacher.churchId).toBe(c.churchId);
    const me = await get("/teacher/me", { token: ok.json.token });
    expect(me.status).toBe(200);
    expect(me.json.id).toBe(c.adminId);

    const bad = await login(c.email, "wrong-password");
    expect(bad.status).toBe(401);
    expect(bad.json.error).toBe("Invalid email or password");
  });

  it("refuses login from another church's subdomain", async () => {
    const c = await registerChurch("Scoped");
    const r = await login(c.email, PASSWORD, "some-other-church");
    expect(r.status).toBe(403);
    const same = await login(c.email, PASSWORD, c.slug);
    expect(same.status).toBe(200);
  });

  it("rejects duplicate email and duplicate church name", async () => {
    const c = await registerChurch("Dup");
    const dupEmail = await post("/auth/register", { name: "X", church: "Another", email: c.email, password: PASSWORD });
    expect(dupEmail.status).toBe(409);
    const dupChurch = await post("/auth/register", { name: "X", church: c.name.toUpperCase(), email: "x@dup.test", password: PASSWORD });
    expect(dupChurch.status).toBe(409);
  });

  it("enforces the minimum password length", async () => {
    const r = await post("/auth/register", { name: "X", church: "Short", email: "x@short.test", password: "short" });
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch(/at least 8 characters/);
  });
});

describe("JWT validation", () => {
  it("returns 401 'Session expired' for an expired token", async () => {
    const c = await registerChurch("Expired");
    const past = Math.floor(Date.now() / 1000) - 10;
    const expired = await signJWTWithExp({ sub: c.adminId, churchId: c.churchId, slug: c.slug, role: "admin" }, past);
    const r = await get("/teacher/me", { token: expired });
    expect(r.status).toBe(401);
    expect(r.json).toEqual({ error: "Session expired" });
  });

  it("returns 401 'Invalid token' for a bad signature and 'Unauthorized' without a header", async () => {
    const c = await registerChurch("Sig");
    const future = Math.floor(Date.now() / 1000) + 3600;
    const forged = await signJWTWithExp({ sub: c.adminId, churchId: c.churchId, role: "admin" }, future, "not-the-real-secret");
    expect((await get("/teacher/me", { token: forged })).json).toEqual({ error: "Invalid token" });
    expect((await get("/teacher/me", { token: "garbage" })).json).toEqual({ error: "Invalid token" });
    const none = await get("/teacher/me");
    expect(none.status).toBe(401);
    expect(none.json).toEqual({ error: "Unauthorized" });
    expect(env.JWT_SECRET).toBe("test-jwt-secret");
  });
});

describe("rate limiting", () => {
  it("returns 429 on the 11th login attempt from one IP within the window", async () => {
    const ip = "203.0.113.7";
    for (let i = 0; i < 10; i++) {
      const r = await post("/auth/login", { email: "nobody@example.test", password: "whatever" }, { ip });
      expect(r.status).toBe(401);
    }
    const blocked = await post("/auth/login", { email: "nobody@example.test", password: "whatever" }, { ip });
    expect(blocked.status).toBe(429);
    expect(blocked.res.headers.get("Retry-After")).toMatch(/^\d+$/);
    expect(blocked.json.error).toMatch(/Too many requests/);

    // A different client is unaffected.
    const other = await post("/auth/login", { email: "nobody@example.test", password: "whatever" }, { ip: "203.0.113.8" });
    expect(other.status).toBe(401);
  });
});
