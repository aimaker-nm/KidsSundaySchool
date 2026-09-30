import { Hono } from "hono";
import { Env } from "../index";
import { getTeacherByEmail, createChurch, createAdminTeacher, getChurchByName, getChurchBySlug, createResetToken, getResetToken, consumeResetToken, updateTeacherPassword } from "@kss/db";
import { signJWT } from "../middleware/auth";
import { sendEmail, resetLinkEmail } from "../lib/email";

export const authRoutes = new Hono<{ Bindings: Env }>();

/* ─── PUBLIC: church lookup by slug (for subdomain login pages) ─── */
authRoutes.get("/church/:slug", async (c) => {
  const church = await getChurchBySlug(c.env.DB, c.req.param("slug")) as any;
  if (!church) return c.json({ error: "not_found" }, 404);
  return c.json({ id: church.id, name: church.name, slug: church.slug });
});

/* ─── REGISTER ─── */
authRoutes.post("/register", async (c) => {
  const body = await c.req.json<{ name: string; church: string; email: string; password: string }>();
  const { name, church, email, password } = body;

  if (!name || !church || !email || !password) return c.json({ error: "All fields are required" }, 400);
  if (password.length < 8) return c.json({ error: "Password must be at least 8 characters" }, 400);

  const existingTeacher = await getTeacherByEmail(c.env.DB, email.toLowerCase().trim());
  if (existingTeacher) return c.json({ error: "An account with that email already exists" }, 409);

  const existingChurch = await getChurchByName(c.env.DB, church.trim());
  if (existingChurch) return c.json({ error: `A church named "${church.trim()}" is already registered. Please use a different name.` }, 409);

  const passwordHash = await hashPassword(password);
  const { id: churchId, slug } = await createChurch(c.env.DB, church.trim());
  const teacherId = await createAdminTeacher(c.env.DB, {
    churchId, name: name.trim(), email: email.toLowerCase().trim(), passwordHash,
  });

  const token = await signJWT(
    { sub: teacherId, email: email.toLowerCase().trim(), churchId, slug, role: "admin" },
    c.env.JWT_SECRET
  );
  return c.json({ token, slug, teacher: { id: teacherId, name: name.trim(), role: "admin", churchId, slug } }, 201);
});

/* ─── LOGIN ─── */
authRoutes.post("/login", async (c) => {
  const { email, password, churchSlug } = await c.req.json<{ email: string; password: string; churchSlug?: string }>();
  if (!email || !password) return c.json({ error: "Email and password required" }, 400);

  const teacher = await getTeacherByEmail(c.env.DB, email.toLowerCase().trim()) as any;
  if (!teacher) return c.json({ error: "Invalid email or password" }, 401);

  const valid = await verifyPassword(password, teacher.password_hash);
  if (!valid) return c.json({ error: "Invalid email or password" }, 401);

  // Fetch the church slug
  const church = await c.env.DB.prepare("SELECT slug FROM churches WHERE id = ?").bind(teacher.church_id).first<{ slug: string }>();
  const slug = church?.slug ?? "";

  // Enforce church-scoped login: if the request came from a specific church subdomain, verify match
  if (churchSlug && churchSlug !== slug) {
    return c.json({ error: "This account belongs to a different church. Please use your church's sign-in page." }, 403);
  }

  const token = await signJWT(
    { sub: teacher.id, email: teacher.email, churchId: teacher.church_id, slug, role: teacher.role ?? "teacher" },
    c.env.JWT_SECRET
  );
  return c.json({
    token, slug,
    teacher: { id: teacher.id, name: teacher.name, role: teacher.role ?? "teacher", ageGroup: teacher.age_group, churchId: teacher.church_id, slug },
  });
});

/* ─── PASSWORD HELPERS ─── */
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" }, key, 256);
  const hex = (b: Uint8Array) => Array.from(b).map(x => x.toString(16).padStart(2,"0")).join("");
  return `pbkdf2:${hex(salt)}:${hex(new Uint8Array(hash))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored.startsWith("pbkdf2:")) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,"0")).join("") === stored;
  }
  const [, saltHex, hashHex] = stored.split(":");
  const salt = new Uint8Array((saltHex.match(/.{2}/g) ?? []).map(h => parseInt(h,16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" }, key, 256);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,"0")).join("") === hashHex;
}

/* ─── FORGOT PASSWORD (never reveals the link publicly) ─── */
authRoutes.post("/forgot-password", async (c) => {
  const { email } = await c.req.json<{ email: string }>();
  if (!email) return c.json({ error: "Email required" }, 400);

  const teacher = await getTeacherByEmail(c.env.DB, email.toLowerCase().trim()) as any;
  if (teacher) {
    const token = await createResetToken(c.env.DB, teacher.id);
    const origin = c.req.header("Origin") ?? "https://thegrowingdisciples.com";
    const resetLink = `${origin}/reset-password?token=${token}`;
    const emailPromise = sendEmail(
      c.env.BREVO_API_KEY,
      { email: teacher.email, name: teacher.name },
      "Reset your Little Disciples password",
      resetLinkEmail(teacher.name, resetLink),
    ).catch((err) => console.error("reset-link email failed:", err));
    try { c.executionCtx.waitUntil(emailPromise); } catch { /* ignore if no ctx */ }
  }
  return c.json({ message: "If that email is registered, a reset link has been sent." });
});

/* ─── RESET PASSWORD ─── */
authRoutes.post("/reset-password", async (c) => {
  const { token, newPassword } = await c.req.json<{ token: string; newPassword: string }>();
  if (!token || !newPassword) return c.json({ error: "Token and new password required" }, 400);
  if (newPassword.length < 8) return c.json({ error: "Password must be at least 8 characters" }, 400);

  const record = await getResetToken(c.env.DB, token) as any;
  if (!record) return c.json({ error: "Invalid or expired reset link" }, 400);
  if (record.expires_at < Math.floor(Date.now() / 1000)) {
    return c.json({ error: "This reset link has expired. Please request a new one." }, 400);
  }

  const hash = await hashPassword(newPassword);
  await updateTeacherPassword(c.env.DB, record.teacher_id, hash);
  await consumeResetToken(c.env.DB, token);
  return c.json({ success: true, message: "Password updated successfully. You can now log in." });
});

export { hashPassword };
