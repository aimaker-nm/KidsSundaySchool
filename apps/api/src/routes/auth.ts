import { Hono } from "hono";
import { AppEnv } from "../index";
import { getTeacherByEmail, createChurch, createAdminTeacher, getChurchByName, getChurchBySlug, getChurchById, createResetToken, getResetToken, consumeResetToken, updateTeacherPassword } from "@kss/db";
import { signJWT } from "../middleware/auth";
import { sendEmail, resetLinkEmail } from "../lib/email";
import { hashPassword, verifyPassword, isLegacyHash, passwordError } from "../lib/password";
import { appUrl } from "../lib/url";
import { rateLimit } from "../lib/ratelimit";
import { isEmail, filled } from "../lib/validate";

export const authRoutes = new Hono<AppEnv>();

/* ─── PUBLIC: church lookup by slug (for subdomain login pages) ─── */
authRoutes.get("/church/:slug", async (c) => {
  const church = await getChurchBySlug(c.env.DB, c.req.param("slug")) as any;
  if (!church) return c.json({ error: "not_found" }, 404);
  return c.json({ id: church.id, name: church.name, slug: church.slug });
});

/* ─── REGISTER ─── */
authRoutes.post("/register", rateLimit({ limit: 10, windowMs: 60_000 }), async (c) => {
  const body = await c.req.json<{ name: string; church: string; email: string; password: string }>();
  const { name, church, email, password } = body;

  if (!filled(name) || !filled(church) || !filled(email) || !password) return c.json({ error: "All fields are required" }, 400);
  if (!isEmail(email)) return c.json({ error: "Enter a valid email" }, 400);
  const pwErr = passwordError(password);
  if (pwErr) return c.json({ error: pwErr }, 400);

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
authRoutes.post("/login", rateLimit({ limit: 10, windowMs: 60_000 }), async (c) => {
  const { email, password, churchSlug } = await c.req.json<{ email: string; password: string; churchSlug?: string }>();
  if (!email || !password) return c.json({ error: "Email and password required" }, 400);

  const teacher = await getTeacherByEmail(c.env.DB, email.toLowerCase().trim()) as any;
  if (!teacher) return c.json({ error: "Invalid email or password" }, 401);

  const valid = await verifyPassword(password, teacher.password_hash);
  if (!valid) return c.json({ error: "Invalid email or password" }, 401);

  // Transparently upgrade legacy (unsalted SHA-256) rows to PBKDF2 on successful login
  if (isLegacyHash(teacher.password_hash)) {
    await updateTeacherPassword(c.env.DB, teacher.id, await hashPassword(password));
  }

  // Fetch the church slug
  const church = await getChurchById(c.env.DB, teacher.church_id) as any;
  const slug: string = church?.slug ?? "";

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

/* ─── FORGOT PASSWORD (never reveals the link publicly) ─── */
authRoutes.post("/forgot-password", rateLimit({ limit: 10, windowMs: 60_000 }), async (c) => {
  const { email } = await c.req.json<{ email: string }>();
  if (!email) return c.json({ error: "Email required" }, 400);

  const teacher = await getTeacherByEmail(c.env.DB, email.toLowerCase().trim()) as any;
  if (teacher) {
    const token = await createResetToken(c.env.DB, teacher.id);
    const church = await getChurchById(c.env.DB, teacher.church_id) as any;
    const resetLink = `${appUrl(c.env, church?.slug)}/reset-password?token=${encodeURIComponent(token)}`;
    const sent = await sendEmail(
      c.env.BREVO_API_KEY,
      { email: teacher.email, name: teacher.name },
      "Reset your Growing Disciples password",
      resetLinkEmail(teacher.name, resetLink),
    );
    // Same response whether or not the send worked, so this endpoint never reveals which emails are registered.
    if (!sent) console.error("reset-link email failed for teacher", teacher.id);
  }
  return c.json({ message: "If that email is registered, a reset link has been sent." });
});

/* ─── RESET PASSWORD ─── */
authRoutes.post("/reset-password", async (c) => {
  const { token, newPassword } = await c.req.json<{ token: string; newPassword: string }>();
  if (!token || !newPassword) return c.json({ error: "Token and new password required" }, 400);
  const pwErr = passwordError(newPassword);
  if (pwErr) return c.json({ error: pwErr }, 400);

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
