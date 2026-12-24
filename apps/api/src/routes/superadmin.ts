import { Hono } from "hono";
import { AppEnv } from "../index";
import { authMiddleware, superAdminMiddleware, signJWT } from "../middleware/auth";
import { hashPassword, verifyPassword, isLegacyHash, passwordError, constantTimeEqual } from "../lib/password";
import { rateLimit } from "../lib/ratelimit";
import {
  getSuperAdminByEmail, countSuperAdmins, createSuperAdmin,
  getAllChurchesWithStats, getAllLessons, getAllWeeks,
  getLessonByWeekAndAgeGroup, updateLesson, createWeekWithLessons,
  deleteChurchCascade, listSuperAdmins, deleteSuperAdmin,
} from "@kss/db";

import { EMAIL_RE } from "../lib/validate";
import { MAX_VIDEO_BYTES, VIDEO_TYPES, newVideoKey, storedUpload, uploadKey, videoFields } from "../lib/video";

export const superAdminRoutes = new Hono<AppEnv>();

/* ── Check: does the first super admin still need to be created? ── */
superAdminRoutes.get("/check", async (c) => {
  const count = await countSuperAdmins(c.env.DB);
  return c.json({ needsSetup: count === 0 });
});

/* ── Setup: create the FIRST super admin (one-time, gated by SETUP_SECRET) ── */
superAdminRoutes.post("/setup", rateLimit({ limit: 10, windowMs: 60_000 }), async (c) => {
  // Refuse outright once any super admin exists — this endpoint can never replace or delete one.
  if ((await countSuperAdmins(c.env.DB)) > 0) {
    return c.json({ error: "Setup already completed" }, 403);
  }

  const body = await c.req.json<{ name: string; email: string; password: string; setupSecret?: string }>();
  const { name, email, password } = body;

  const configured = c.env.SETUP_SECRET;
  if (!configured) {
    console.error("[superadmin] SETUP_SECRET is not configured; refusing setup");
    return c.json({ error: "Setup is not enabled on this server" }, 403);
  }
  const provided = c.req.header("X-Setup-Secret") ?? body.setupSecret ?? "";
  if (!(await constantTimeEqual(provided, configured))) {
    return c.json({ error: "Invalid setup secret" }, 403);
  }

  if (!name?.trim() || !email?.trim() || !password) {
    return c.json({ error: "Name, email and password required" }, 400);
  }
  const pwErr = passwordError(password);
  if (pwErr) return c.json({ error: pwErr }, 400);

  const passwordHash = await hashPassword(password);
  const normalEmail  = email.toLowerCase().trim();

  const id = await createSuperAdmin(c.env.DB, { name: name.trim(), email: normalEmail, passwordHash });

  const token = await signJWT({ sub: id, email: normalEmail, role: "superadmin" }, c.env.JWT_SECRET);
  return c.json({ token, name: name.trim(), email: normalEmail, message: "Super admin ready" }, 201);
});

/* ── Login ── */
superAdminRoutes.post("/login", rateLimit({ limit: 10, windowMs: 60_000 }), async (c) => {
  const { email, password } = await c.req.json<{ email: string; password: string }>();
  if (!email || !password) return c.json({ error: "Invalid credentials" }, 401);
  const sa = await getSuperAdminByEmail(c.env.DB, email.toLowerCase().trim()) as any;
  if (!sa) return c.json({ error: "Invalid credentials" }, 401);

  const valid = await verifyPassword(password, sa.password_hash);
  if (!valid) return c.json({ error: "Invalid credentials" }, 401);

  // Transparently upgrade legacy (unsalted SHA-256) rows to PBKDF2 on successful login
  if (isLegacyHash(sa.password_hash)) {
    await c.env.DB.prepare("UPDATE super_admins SET password_hash = ? WHERE id = ?")
      .bind(await hashPassword(password), sa.id).run();
  }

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
  return c.json((res.results ?? []).map((l: any) => ({ ...l, ...videoFields(l.youtube_url) })));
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
    ...videoFields(lesson.youtube_url),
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
    youtube_url?: string | null;
    workbook?: Record<string, any>;
    teaching_extra?: Record<string, any>;
  }>();

  const week = Number(weekId);
  const age = decodeURIComponent(ageGroup);
  const fields: Record<string, string | null> = {};
  if (body.memory_verse   !== undefined) fields.memory_verse   = body.memory_verse;
  if (body.memory_verse_ref !== undefined) fields.memory_verse_ref = body.memory_verse_ref;
  if (body.life_application !== undefined) fields.life_application = body.life_application;
  if (body.bible_teaching !== undefined) fields.bible_teaching = JSON.stringify(body.bible_teaching);
  if (body.key_points     !== undefined) fields.key_points     = JSON.stringify(body.key_points);
  if (body.workbook       !== undefined) fields.workbook       = JSON.stringify(body.workbook);
  if (body.teaching_extra !== undefined) fields.teaching_extra = JSON.stringify(body.teaching_extra);

  // A YouTube link replaces an uploaded video. An empty one only clears a link, never an upload:
  // removing an upload is always the explicit DELETE below.
  let replacedKey: string | null = null;
  if (body.youtube_url !== undefined) {
    const link = typeof body.youtube_url === "string" ? body.youtube_url.trim() : "";
    if (uploadKey(link)) return c.json({ error: "Enter a YouTube link" }, 400);
    const current = await getLessonByWeekAndAgeGroup(c.env.DB, week, age) as any;
    const currentKey = uploadKey(current?.youtube_url);
    if (link || !currentKey) {
      fields.youtube_url = link || null;
      replacedKey = currentKey;
    }
  }

  await updateLesson(c.env.DB, week, age, fields);
  if (replacedKey) await deleteVideo(c.env.VIDEOS, replacedKey);
  return c.json({ success: true });
});

/** The lesson no longer points at this file, so a failed delete only leaves an orphan: log, don't fail. */
async function deleteVideo(bucket: R2Bucket, key: string) {
  try { await bucket.delete(key); } catch (err) { console.error(`[videos] could not delete ${key}:`, err); }
}

/* Upload a lesson video: the raw file is the request body. Replaces any earlier upload or YouTube link. */
superAdminRoutes.put("/data/lessons/:weekId/:ageGroup/video", async (c) => {
  const week = Number(c.req.param("weekId"));
  const age = decodeURIComponent(c.req.param("ageGroup"));

  const type = (c.req.header("Content-Type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = VIDEO_TYPES[type];
  if (!ext) return c.json({ error: "Use an MP4 or WebM video" }, 415);

  // `?size=` is a fallback for proxies that drop Content-Length; FixedLengthStream enforces either one.
  const size = Number(c.req.header("Content-Length") ?? c.req.query("size"));
  const body = c.req.raw.body;
  if (!body || !Number.isSafeInteger(size) || size <= 0) return c.json({ error: "The video file is empty" }, 400);
  if (size > MAX_VIDEO_BYTES) return c.json({ error: "The video is too big. The limit is 95 MB" }, 413);

  const lesson = await getLessonByWeekAndAgeGroup(c.env.DB, week, age) as any;
  if (!lesson) return c.json({ error: "Not found" }, 404);

  const key = newVideoKey(ext);
  await c.env.VIDEOS.put(key, body.pipeThrough(new FixedLengthStream(size)), { httpMetadata: { contentType: type } });
  try {
    await updateLesson(c.env.DB, week, age, { youtube_url: storedUpload(key) });
  } catch (err) {
    await deleteVideo(c.env.VIDEOS, key);
    throw err;
  }

  const oldKey = uploadKey(lesson.youtube_url);
  if (oldKey) await deleteVideo(c.env.VIDEOS, oldKey);
  return c.json(videoFields(storedUpload(key)), 201);
});

/* Remove an uploaded lesson video (a YouTube link is left alone) */
superAdminRoutes.delete("/data/lessons/:weekId/:ageGroup/video", async (c) => {
  const week = Number(c.req.param("weekId"));
  const age = decodeURIComponent(c.req.param("ageGroup"));
  const lesson = await getLessonByWeekAndAgeGroup(c.env.DB, week, age) as any;
  const key = uploadKey(lesson?.youtube_url);
  if (!key) return c.json({ error: "Not found" }, 404);
  await updateLesson(c.env.DB, week, age, { youtube_url: null });
  await deleteVideo(c.env.VIDEOS, key);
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
    const pwErr = passwordError(newPassword, "New password");
    if (pwErr) return c.json({ error: pwErr }, 400);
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

/* ── Super admins: list / add / remove (every super admin has the same full powers) ── */
superAdminRoutes.get("/data/admins", async (c) => {
  const me = c.get("teacherId");
  const res = await listSuperAdmins(c.env.DB);
  return c.json((res.results ?? []).map((a) => ({
    id: a.id, name: a.name, email: a.email, createdAt: a.created_at, isYou: a.id === me,
  })));
});

superAdminRoutes.post("/data/admins", async (c) => {
  const body = await c.req.json<{ name?: string; email?: string; password?: string }>().catch(() => ({} as any));
  const name  = typeof body.name  === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
  if (!name) return c.json({ error: "Name is required" }, 400);
  if (!EMAIL_RE.test(email)) return c.json({ error: "A valid email is required" }, 400);
  const pwErr = passwordError(body.password);
  if (pwErr) return c.json({ error: pwErr }, 400);

  if (await getSuperAdminByEmail(c.env.DB, email)) {
    return c.json({ error: "A super admin with that email already exists" }, 409);
  }
  const passwordHash = await hashPassword(body.password as string);
  let id: string;
  try {
    id = await createSuperAdmin(c.env.DB, { name, email, passwordHash });
  } catch (err: any) {
    // Lost a race with a concurrent add of the same email (UNIQUE constraint).
    if (String(err?.message ?? err).includes("UNIQUE")) {
      return c.json({ error: "A super admin with that email already exists" }, 409);
    }
    throw err;
  }
  return c.json({ id, name, email }, 201);
});

superAdminRoutes.delete("/data/admins/:id", async (c) => {
  const id = c.req.param("id");
  if (id === c.get("teacherId")) return c.json({ error: "You can't remove your own account" }, 400);
  const result = await deleteSuperAdmin(c.env.DB, id);
  if (result === "not_found") return c.json({ error: "Super admin not found" }, 404);
  if (result === "last") return c.json({ error: "At least one super admin must remain" }, 400);
  return c.json({ success: true });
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
