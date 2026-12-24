import { videoFields } from "../lib/video";
import { Hono, Context } from "hono";
import { AppEnv } from "../index";
import {
  getStudentByToken,
  getCompletionsByStudent,
  getLessonByWeekAndAgeGroup,
  getLatestWeek,
  getWeek,
  getClassNameById,
} from "@kss/db";
import type {
  AgeGroup,
  ChildHome,
  ChildLesson,
  Completion,
  Lesson,
  Student,
  TeachingExtra,
  Week,
  WorkbookPage,
  WorkbookSection,
} from "@kss/types";

/**
 * Parent / child surface, authenticated by the student's magic token (no JWT).
 *
 *   GET /child?token=…                             -> ChildHome
 *   GET /child/:token                              -> ChildHome   (legacy path form)
 *   GET /child/lesson/:weekId/:ageGroup?token=…    -> ChildLesson
 *
 * The token may also be sent as `Authorization: Bearer <magic token>`.
 * Every response is camelCase and only ever contains the student's OWN data
 * (name, age group, class name, completions, current/requested week + lesson).
 */
export const magicLinkRoutes = new Hono<AppEnv>();

/* ─── helpers ─── */

/** Raw `students` row (only the columns we read). */
type StudentRow = {
  id: string;
  name: string;
  age_group: AgeGroup;
  class_id: string | null;
};

function tokenFromRequest(c: Context<AppEnv>): string | null {
  const q = c.req.query("token");
  if (q) return q;
  const auth = c.req.header("Authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim() || null;
  return null;
}

async function resolveStudent(c: Context<AppEnv>, token: string | null): Promise<StudentRow | null> {
  if (!token) return null;
  const row = (await getStudentByToken(c.env.DB, token)) as StudentRow | null;
  return row ?? null;
}

async function toStudent(c: Context<AppEnv>, row: StudentRow): Promise<Student> {
  let className: string | null = null;
  if (row.class_id) {
    const cls = await getClassNameById(c.env.DB, row.class_id);
    className = cls?.name ?? null;
  }
  return { name: row.name, ageGroup: row.age_group, className };
}

function toWeek(row: any): Week {
  return {
    id: Number(row.id),
    title: row.title,
    theme: row.theme,
    bigTruth: row.big_truth ?? "",
  };
}

function safeJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string") return (raw as T) ?? fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

function toTeachingExtra(raw: unknown): TeachingExtra {
  const ex = safeJson<Record<string, any>>(raw, {}) ?? {};
  const out: TeachingExtra = {};
  if (ex.introduction)      out.introduction     = String(ex.introduction);
  if (ex.activity_note)     out.activityNote     = String(ex.activity_note);
  if (ex.confession)        out.confession       = String(ex.confession);
  if (ex.closing_prayer)    out.closingPrayer    = String(ex.closing_prayer);
  if (ex.think_about_it)    out.thinkAboutIt     = String(ex.think_about_it);
  if (ex.video_description) out.videoDescription = String(ex.video_description);
  if (ex.song && typeof ex.song === "object") {
    out.song = {
      title: String(ex.song.title ?? ""),
      lyrics: String(ex.song.lyrics ?? ""),
      actions: Array.isArray(ex.song.actions) ? ex.song.actions.map(String) : undefined,
    };
  }
  return out;
}

/**
 * `lessons.workbook` JSON → WorkbookPage. Passes `sections` / `title` through untouched (the web
 * renderer validates section shapes); rows still in the old `{activity, prompt, prayerGuide}`
 * shape come back without `sections` and the web falls back to an age-appropriate default page.
 */
function toWorkbook(raw: unknown): WorkbookPage {
  const wb = safeJson<Record<string, any>>(raw, {}) ?? {};
  const out: WorkbookPage = {
    activity: typeof wb.activity === "string" ? wb.activity : "",
    prompt:   typeof wb.prompt   === "string" ? wb.prompt   : "",
  };
  if (typeof wb.prayerGuide === "string") out.prayerGuide = wb.prayerGuide;
  if (typeof wb.title === "string" && wb.title) out.title = wb.title;
  if (Array.isArray(wb.sections)) {
    out.sections = wb.sections.filter(
      (s: unknown): s is WorkbookSection => !!s && typeof s === "object" && typeof (s as any).kind === "string",
    );
  }
  return out;
}

function toLesson(row: any): Lesson {
  const video = videoFields(row.youtube_url);
  return {
    id: row.id,
    weekId: Number(row.week_id),
    ageGroup: row.age_group,
    memoryVerse: row.memory_verse ?? "",
    memoryVerseRef: row.memory_verse_ref ?? "",
    bibleTeaching: safeJson<string[]>(row.bible_teaching, []),
    keyPoints: safeJson<string[]>(row.key_points, []),
    lifeApplication: row.life_application ?? "",
    youtubeUrl: video.youtube_url,
    videoPath: video.video_path,
    workbook: toWorkbook(row.workbook),
    teachingExtra: toTeachingExtra(row.teaching_extra),
  };
}

/* ─── GET /child?token=…  and  GET /child/:token ─── */

async function childHome(c: Context<AppEnv>, token: string | null) {
  const student = await resolveStudent(c, token);
  if (!student) return c.json({ error: "Not found" }, 404);

  const [studentView, completionsResult, currentWeekRow] = await Promise.all([
    toStudent(c, student),
    getCompletionsByStudent(c.env.DB, student.id) as Promise<{ results: any[] }>,
    getLatestWeek(c.env.DB) as Promise<any>,
  ]);

  const completions: Completion[] = (completionsResult.results ?? []).map((r: any) => ({
    weekId: Number(r.week_id),
    weekTitle: r.week_title,
    completedAt: r.completed_at,
  }));

  let currentWeek: Week | null = null;
  let currentLesson: Lesson | null = null;
  if (currentWeekRow) {
    currentWeek = toWeek(currentWeekRow);
    const lessonRow = await getLessonByWeekAndAgeGroup(c.env.DB, currentWeek.id, student.age_group);
    if (lessonRow) currentLesson = toLesson(lessonRow);
  }

  const body: ChildHome = { student: studentView, completions, currentWeek, currentLesson };
  return c.json(body);
}

magicLinkRoutes.get("/", (c) => childHome(c, tokenFromRequest(c)));

/* ─── GET /child/lesson/:weekId/:ageGroup?token=… ─── */

magicLinkRoutes.get("/lesson/:weekId/:ageGroup", async (c) => {
  const student = await resolveStudent(c, tokenFromRequest(c));
  if (!student) return c.json({ error: "Unauthorized" }, 401);

  const weekId = Number(c.req.param("weekId"));
  if (!Number.isInteger(weekId) || weekId <= 0) return c.json({ error: "Week not found" }, 404);

  // A parent may only open lessons for their own child's age group.
  const requestedAge = decodeURIComponent(c.req.param("ageGroup"));
  if (requestedAge !== student.age_group) {
    return c.json({ error: "Forbidden", ageGroup: student.age_group }, 403);
  }

  const [studentView, weekRow, lessonRow] = await Promise.all([
    toStudent(c, student),
    getWeek(c.env.DB, weekId),
    getLessonByWeekAndAgeGroup(c.env.DB, weekId, student.age_group),
  ]);
  if (!weekRow) return c.json({ error: "Week not found" }, 404);
  if (!lessonRow) return c.json({ error: "Lesson not found" }, 404);

  const body: ChildLesson = { student: studentView, week: toWeek(weekRow), lesson: toLesson(lessonRow) };
  return c.json(body);
});

/* ─── legacy: GET /child/:token ─── */

magicLinkRoutes.get("/:token", (c) => childHome(c, c.req.param("token")));
