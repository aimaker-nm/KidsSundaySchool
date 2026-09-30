import { Hono } from "hono";
import { Env } from "../index";
import { authMiddleware, superAdminMiddleware, signJWT } from "../middleware/auth";
import {
  getSuperAdminByEmail, countSuperAdmins, createSuperAdmin,
  getAllChurchesWithStats, getAllLessons, getAllWeeks,
  getLessonByWeekAndAgeGroup, updateLesson, createWeekWithLessons,
  deleteChurchCascade,
} from "@kss/db";

export const superAdminRoutes = new Hono<{ Bindings: Env; Variables: { teacherId: string; role: string } }>();

/* ── Check (always open during development) ── */
superAdminRoutes.get("/check", async (c) => {
  return c.json({ needsSetup: true }); // always show setup option during dev
});

/* ── Setup: create or replace the super admin ── */
superAdminRoutes.post("/setup", async (c) => {
  const { name, email, password } = await c.req.json<{ name: string; email: string; password: string }>();
  if (!name || !email || !password || password.length < 8) {
    return c.json({ error: "Name, email and password (min 8 chars) required" }, 400);
  }

  const passwordHash = await hashPassword(password);
  const normalEmail  = email.toLowerCase().trim();

  // Replace existing super admin if one exists
  const existing = await getSuperAdminByEmail(c.env.DB, normalEmail) as any;
  let id: string;
  if (existing) {
    id = existing.id;
    await c.env.DB.prepare("UPDATE super_admins SET name = ?, password_hash = ? WHERE id = ?")
      .bind(name.trim(), passwordHash, id).run();
  } else {
    // Delete any previous super admin (only one allowed)
    await c.env.DB.prepare("DELETE FROM super_admins").run();
    id = await createSuperAdmin(c.env.DB, { name: name.trim(), email: normalEmail, passwordHash });
  }

  const token = await signJWT({ sub: id, email: normalEmail, role: "superadmin" }, c.env.JWT_SECRET);
  return c.json({ token, name: name.trim(), email: normalEmail, message: "Super admin ready" }, 201);
});

/* ── Login ── */
superAdminRoutes.post("/login", async (c) => {
  const { email, password } = await c.req.json<{ email: string; password: string }>();
  const sa = await getSuperAdminByEmail(c.env.DB, email.toLowerCase().trim()) as any;
  if (!sa) return c.json({ error: "Invalid credentials" }, 401);

  const valid = await verifyPassword(password, sa.password_hash);
  if (!valid) return c.json({ error: "Invalid credentials" }, 401);

  const token = await signJWT({ sub: sa.id, email: sa.email, role: "superadmin" }, c.env.JWT_SECRET);
  return c.json({ token, name: sa.name, email: sa.email });
});

/* ── Protected routes below ── */
superAdminRoutes.use("/data/*", authMiddleware);
superAdminRoutes.use("/data/*", superAdminMiddleware);

/* Churches */
superAdminRoutes.get("/data/churches", async (c) => {
  const res = await getAllChurchesWithStats(c.env.DB) as any;
  return c.json(res.results ?? []);
});

/* Weeks */
superAdminRoutes.get("/data/weeks", async (c) => {
  const res = await getAllWeeks(c.env.DB) as any;
  return c.json(res.results ?? []);
});

/* Lesson list (summary) */
superAdminRoutes.get("/data/lessons", async (c) => {
  const res = await getAllLessons(c.env.DB) as any;
  return c.json(res.results ?? []);
});

/* Single lesson (full detail) */
superAdminRoutes.get("/data/lessons/:weekId/:ageGroup", async (c) => {
  const { weekId, ageGroup } = c.req.param();
  const lesson = await getLessonByWeekAndAgeGroup(c.env.DB, Number(weekId), decodeURIComponent(ageGroup)) as any;
  if (!lesson) return c.json({ error: "Not found" }, 404);

  // Parse JSON fields
  const parse = (f: string) => { try { return JSON.parse(f); } catch { return f; } };
  return c.json({
    ...lesson,
    bible_teaching:  parse(lesson.bible_teaching),
    key_points:      parse(lesson.key_points),
    workbook:        parse(lesson.workbook),
    teaching_extra:  parse(lesson.teaching_extra ?? "{}"),
  });
});

/* Update lesson */
superAdminRoutes.put("/data/lessons/:weekId/:ageGroup", async (c) => {
  const { weekId, ageGroup } = c.req.param();
  const body = await c.req.json<{
    memory_verse?: string;
    memory_verse_ref?: string;
    bible_teaching?: any[];
    key_points?: any[];
    life_application?: string;
    youtube_url?: string;
    workbook?: Record<string, any>;
    teaching_extra?: Record<string, any>;
  }>();

  const fields: Record<string, string> = {};
  if (body.memory_verse   !== undefined) fields.memory_verse   = body.memory_verse;
  if (body.memory_verse_ref !== undefined) fields.memory_verse_ref = body.memory_verse_ref;
  if (body.life_application !== undefined) fields.life_application = body.life_application;
  if (body.youtube_url    !== undefined) fields.youtube_url    = body.youtube_url;
  if (body.bible_teaching !== undefined) fields.bible_teaching = JSON.stringify(body.bible_teaching);
  if (body.key_points     !== undefined) fields.key_points     = JSON.stringify(body.key_points);
  if (body.workbook       !== undefined) fields.workbook       = JSON.stringify(body.workbook);
  if (body.teaching_extra !== undefined) fields.teaching_extra = JSON.stringify(body.teaching_extra);

  await updateLesson(c.env.DB, Number(weekId), decodeURIComponent(ageGroup), fields);
  return c.json({ success: true });
});

/* ── Update super admin profile (email / name / password) ── */
superAdminRoutes.put("/data/profile", async (c) => {
  const id = c.get("teacherId");
  const { name, email, newPassword, currentPassword } = await c.req.json<{
    name?: string; email?: string; newPassword?: string; currentPassword?: string;
  }>();

  const sa = await c.env.DB.prepare("SELECT * FROM super_admins WHERE id = ?").bind(id).first<any>();
  if (!sa) return c.json({ error: "Not found" }, 404);

  const updates: string[] = [];
  const vals: any[] = [];

  if (name?.trim()) { updates.push("name = ?"); vals.push(name.trim()); }

  if (email?.trim()) {
    const existing = await c.env.DB.prepare("SELECT id FROM super_admins WHERE email = ? AND id != ?")
      .bind(email.toLowerCase().trim(), id).first();
    if (existing) return c.json({ error: "That email is already in use" }, 409);
    updates.push("email = ?"); vals.push(email.toLowerCase().trim());
  }

  if (newPassword) {
    if (!currentPassword) return c.json({ error: "Current password required to set a new one" }, 400);
    if (newPassword.length < 8) return c.json({ error: "New password must be at least 8 characters" }, 400);
    const valid = await verifyPassword(currentPassword, sa.password_hash);
    if (!valid) return c.json({ error: "Current password is incorrect" }, 401);
    updates.push("password_hash = ?"); vals.push(await hashPassword(newPassword));
  }

  if (updates.length === 0) return c.json({ error: "Nothing to update" }, 400);
  vals.push(id);
  await c.env.DB.prepare(`UPDATE super_admins SET ${updates.join(", ")} WHERE id = ?`).bind(...vals).run();

  const updated = await c.env.DB.prepare("SELECT id, name, email FROM super_admins WHERE id = ?").bind(id).first();
  return c.json({ success: true, ...updated });
});

/* Delete a church and all its data */
superAdminRoutes.delete("/data/churches/:id", async (c) => {
  await deleteChurchCascade(c.env.DB, c.req.param("id"));
  return c.json({ success: true });
});

/* ── Password reset requests (super admin sees these, copies links securely) ── */
superAdminRoutes.get("/data/reset-requests", async (c) => {
  const now = Math.floor(Date.now() / 1000);
  const res = await c.env.DB.prepare(`
    SELECT prt.id, prt.token, prt.expires_at, prt.created_at,
           t.name as teacher_name, t.email as teacher_email, t.role,
           ch.name as church_name
    FROM password_reset_tokens prt
    JOIN teachers t  ON t.id  = prt.teacher_id
    JOIN churches ch ON ch.id = t.church_id
    WHERE prt.used = 0 AND prt.expires_at > ?
    ORDER BY prt.created_at DESC
  `).bind(now).all() as any;
  return c.json(res.results ?? []);
});

/* Add a new week + lesson stubs for all age groups */
superAdminRoutes.post("/data/weeks", async (c) => {
  const { title, theme, bigTruth } = await c.req.json<{ title: string; theme: string; bigTruth?: string }>();
  if (!title || !theme) return c.json({ error: "Title and theme required" }, 400);

  const weeks = await getAllWeeks(c.env.DB) as any;
  const nextId = (weeks.results ?? []).reduce((max: number, w: any) => Math.max(max, w.id), 0) + 1;

  await createWeekWithLessons(c.env.DB, nextId, title.trim(), theme.trim(), bigTruth?.trim() ?? title.trim());
  return c.json({ weekId: nextId, title: title.trim() }, 201);
});

/* ── Password helpers ── */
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
