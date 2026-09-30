import { describe, it, expect } from "vitest";
import { get, post, registerChurch, PASSWORD } from "./helpers";

const SETUP_BODY = { name: "Root", email: "Root@Example.Test", password: PASSWORD };
const SECRET = "test-setup-secret"; // matches vitest.config.mts

describe("POST /superadmin/setup", () => {
  it("reports needsSetup until the first super admin exists", async () => {
    expect((await get("/superadmin/check")).json).toEqual({ needsSetup: true });
    const r = await post("/superadmin/setup", SETUP_BODY, { headers: { "X-Setup-Secret": SECRET } });
    expect(r.status).toBe(201);
    expect(r.json.email).toBe("root@example.test");
    expect(typeof r.json.token).toBe("string");
    expect((await get("/superadmin/check")).json).toEqual({ needsSetup: false });
  });

  it("is refused when SETUP_SECRET is not configured on the server", async () => {
    const r = await post("/superadmin/setup", { ...SETUP_BODY, setupSecret: SECRET }, { envOverride: { SETUP_SECRET: "" } });
    expect(r.status).toBe(403);
    expect(r.json.error).toBe("Setup is not enabled on this server");
    expect((await get("/superadmin/check")).json).toEqual({ needsSetup: true });
  });

  it("is refused with a wrong or missing secret", async () => {
    const wrong = await post("/superadmin/setup", SETUP_BODY, { headers: { "X-Setup-Secret": "nope" } });
    expect(wrong.status).toBe(403);
    expect(wrong.json.error).toBe("Invalid setup secret");
    const missing = await post("/superadmin/setup", SETUP_BODY);
    expect(missing.status).toBe(403);
    expect(missing.json.error).toBe("Invalid setup secret");
    expect((await get("/superadmin/check")).json).toEqual({ needsSetup: true });
  });

  it("is refused once a super admin exists, even with the correct secret", async () => {
    expect((await post("/superadmin/setup", SETUP_BODY, { headers: { "X-Setup-Secret": SECRET } })).status).toBe(201);
    const again = await post("/superadmin/setup", { ...SETUP_BODY, email: "second@example.test" }, { headers: { "X-Setup-Secret": SECRET } });
    expect(again.status).toBe(403);
    expect(again.json.error).toBe("Setup already completed");
    // The secret is not even consulted at that point.
    const noSecret = await post("/superadmin/setup", SETUP_BODY);
    expect(noSecret.json.error).toBe("Setup already completed");
  });

  it("accepts the secret in the body as well as the header", async () => {
    const r = await post("/superadmin/setup", { ...SETUP_BODY, setupSecret: SECRET });
    expect(r.status).toBe(201);
  });
});

describe("super admin session", () => {
  it("logs in and can list churches; church admins are refused", async () => {
    await post("/superadmin/setup", SETUP_BODY, { headers: { "X-Setup-Secret": SECRET } });
    const church = await registerChurch("Listed");

    const login = await post("/superadmin/login", { email: "root@example.test", password: PASSWORD });
    expect(login.status).toBe(200);
    const churches = await get("/superadmin/data/churches", { token: login.json.token });
    expect(churches.status).toBe(200);
    expect(churches.json.map((c: any) => c.id)).toContain(church.churchId);

    const asAdmin = await get("/superadmin/data/churches", { token: church.token });
    expect(asAdmin.status).toBe(403);
    expect(asAdmin.json.error).toBe("Super admin access required");

    // ...and a super admin token is not a church admin token.
    const asSuper = await get("/admin/classes", { token: login.json.token });
    expect(asSuper.status).toBe(403);
  });
});
