import { Context, Next } from "hono";
import { AppEnv } from "../index";
import { accountExists } from "@kss/db";

export type JWTPayload = {
  sub: string;
  email?: string;
  churchId?: string;
  slug?: string;
  role?: string;
  iat?: number;
  exp?: number;
};

export async function authMiddleware(c: Context<AppEnv>, next: Next) {
  const authHeader = c.req.header("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const token = authHeader.slice(7);
  let payload: JWTPayload;
  try {
    payload = await verifyJWT(token, c.env.JWT_SECRET);
  } catch (err) {
    const expired = err instanceof Error && err.message === "Token expired";
    return c.json({ error: expired ? "Session expired" : "Invalid token" }, 401);
  }
  // A valid signature is not enough: the account may have been deleted (or moved/changed role)
  // since the token was issued. One primary-key lookup; 401 "Session expired" makes the web app log out.
  const role = payload.role ?? "teacher";
  const churchId = payload.churchId ?? "";
  if (!(await accountExists(c.env.DB, { id: payload.sub, role, churchId }))) {
    return c.json({ error: "Session expired" }, 401);
  }
  c.set("teacherId", payload.sub);
  c.set("churchId", churchId);
  c.set("role", role);
  c.set("slug", payload.slug ?? "");
  await next();
}

export async function adminMiddleware(c: Context<AppEnv>, next: Next) {
  const role = c.get("role");
  if (role !== "admin") return c.json({ error: "Admin access required" }, 403);
  await next();
}

export async function superAdminMiddleware(c: Context<AppEnv>, next: Next) {
  const role = c.get("role");
  if (role !== "superadmin") return c.json({ error: "Super admin access required" }, 403);
  await next();
}

const JWT_TTL_SECONDS = 86400 * 30;

export async function signJWT(
  payload: Record<string, string>,
  secret: string
): Promise<string> {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const body = btoa(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + JWT_TTL_SECONDS,
    })
  );
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${body}`));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  return `${header}.${body}.${sigB64}`;
}

function b64decode(s: string): string {
  return atob(s.replace(/-/g, "+").replace(/_/g, "/"));
}

export async function verifyJWT(token: string, secret: string): Promise<JWTPayload> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Malformed token");
  const [header, body, sig] = parts;

  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["verify"]
  );
  const sigBytes = Uint8Array.from(b64decode(sig), (ch) => ch.charCodeAt(0));
  const valid = await crypto.subtle.verify(
    "HMAC", key, sigBytes,
    new TextEncoder().encode(`${header}.${body}`)
  );
  if (!valid) throw new Error("Invalid signature");

  const payload = JSON.parse(b64decode(body)) as JWTPayload;
  if (!payload || typeof payload.sub !== "string") throw new Error("Malformed token");

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= now) throw new Error("Token expired");

  return payload;
}
