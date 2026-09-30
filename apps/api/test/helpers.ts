import { env, fetchMock } from "cloudflare:test";
import app, { type Env } from "../src/index";

/* ─── Request helper: drives the real Hono app via app.request() ─── */

export type CallResult = { status: number; json: any; res: Response };

type CallOptions = {
  body?: unknown;
  token?: string;
  headers?: Record<string, string>;
  /** Value for cf-connecting-ip. Defaults to a fresh address per call so the login/register
   *  rate limiter never trips by accident; pass a fixed one to test the limiter itself. */
  ip?: string;
  /** Override individual bindings for this call (e.g. SETUP_SECRET: ""). */
  envOverride?: Partial<Env>;
};

let ipCounter = 0;
export function freshIp(): string {
  ipCounter += 1;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
}

export async function call(method: string, path: string, opts: CallOptions = {}): Promise<CallResult> {
  const headers = new Headers(opts.headers ?? {});
  if (opts.body !== undefined) headers.set("Content-Type", "application/json");
  if (opts.token) headers.set("Authorization", `Bearer ${opts.token}`);
  headers.set("cf-connecting-ip", opts.ip ?? freshIp());
  const res = await app.request(
    path,
    { method, headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined },
    { ...env, ...(opts.envOverride ?? {}) },
  );
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, json, res };
}

export const get  = (path: string, opts?: CallOptions) => call("GET", path, opts);
export const post = (path: string, body?: unknown, opts?: CallOptions) => call("POST", path, { ...opts, body });
export const put  = (path: string, body?: unknown, opts?: CallOptions) => call("PUT", path, { ...opts, body });
export const del  = (path: string, opts?: CallOptions) => call("DELETE", path, opts);

/* ─── Outbound email: intercept Brevo so tests never hit the network ─── */

export function mockBrevo(): void {
  fetchMock.activate();
  fetchMock.disableNetConnect();
  fetchMock
    .get("https://api.brevo.com")
    .intercept({ method: "POST", path: "/v3/smtp/email" })
    .reply(201, { messageId: "test-message" })
    .persist();
}

/* ─── Fixtures built through the public API (no direct SQL) ─── */

export const PASSWORD = "correct-horse-battery";

export type ChurchFixture = { token: string; slug: string; churchId: string; adminId: string; email: string; name: string };

let churchCounter = 0;
export async function registerChurch(label = "Church"): Promise<ChurchFixture> {
  churchCounter += 1;
  const name = `${label} ${churchCounter}`;
  const email = `admin${churchCounter}@${label.toLowerCase().replace(/\W+/g, "")}.test`;
  const r = await post("/auth/register", { name: `Admin ${churchCounter}`, church: name, email, password: PASSWORD });
  if (r.status !== 201) throw new Error(`register failed: ${r.status} ${JSON.stringify(r.json)}`);
  return { token: r.json.token, slug: r.json.slug, churchId: r.json.teacher.churchId, adminId: r.json.teacher.id, email, name };
}

export async function createClass(token: string, ageGroup: string, className = `Class ${ageGroup}`): Promise<string> {
  const r = await post("/admin/classes", { className, ageGroup }, { token });
  if (r.status !== 201) throw new Error(`createClass failed: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json.classId as string;
}

export type StudentFixture = { id: string; magicToken: string; magicLink: string };

let studentCounter = 0;
export async function createStudent(token: string, ageGroup: string, name?: string): Promise<StudentFixture> {
  studentCounter += 1;
  const r = await post("/admin/students", {
    name: name ?? `Student ${studentCounter}`,
    parentName: `Parent ${studentCounter}`,
    parentEmail: `parent${studentCounter}@example.test`,
    ageGroup,
  }, { token });
  if (r.status !== 201) throw new Error(`createStudent failed: ${r.status} ${JSON.stringify(r.json)}`);
  const magicToken = new URL(r.json.magicLink).searchParams.get("token") ?? "";
  return { id: r.json.id, magicToken, magicLink: r.json.magicLink };
}

export async function assignStudent(token: string, studentId: string, classId: string | null): Promise<CallResult> {
  return put(`/admin/students/${studentId}/class`, { classId }, { token });
}

let teacherCounter = 0;
export async function createTeacher(token: string, ageGroup: string, classId?: string): Promise<{ id: string; email: string }> {
  teacherCounter += 1;
  const email = `teacher${teacherCounter}@example.test`;
  const r = await post("/admin/teachers", { name: `Teacher ${teacherCounter}`, email, password: PASSWORD, ageGroup, classId }, { token });
  if (r.status !== 201) throw new Error(`createTeacher failed: ${r.status} ${JSON.stringify(r.json)}`);
  return { id: r.json.id, email };
}

export async function login(email: string, password = PASSWORD, churchSlug?: string): Promise<CallResult> {
  return post("/auth/login", { email, password, churchSlug });
}

/* ─── JWT with an arbitrary exp (same HS256 scheme as src/middleware/auth.ts) ─── */

export async function signJWTWithExp(payload: Record<string, string>, exp: number, secret = env.JWT_SECRET): Promise<string> {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify({ ...payload, iat: exp - 60, exp }));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${body}`));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  return `${header}.${body}.${sigB64}`;
}
