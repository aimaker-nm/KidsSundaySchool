"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Lesson, Student, TeachingExtra, Week, WorkbookPage, WorkbookSection } from "@kss/types";
import { childApi } from "@/lib/api";
import { handleUnauthorized, rememberReturnTo } from "@/lib/auth";

/**
 * Shared data loader for the lesson pages (/lesson/[weekId]/[ageGroup]/**).
 *
 * Two modes:
 *  - "child":   the URL carries `?token=<magic token>` (a parent opened the page from /child).
 *               Fetches via the token-authenticated /child/lesson endpoint, never touches the
 *               teacher JWT, and never redirects to "/".
 *  - "teacher": no token in the URL. Requires the teacher JWT in localStorage (`kss_token`)
 *               and behaves exactly as before (redirects to "/" when missing).
 *
 * Both modes resolve to the same camelCase `Lesson` / `Week` shapes from @kss/types.
 *
 * Routing: the site is a static export, so only a fixed set of `/lesson/<week>/<age>` HTML
 * shells exist. Cloudflare Pages rewrites (public/_redirects) serve the week-1 shell for any
 * other week, and church-scoped `/<slug>/lesson/...` URLs are served by the same shells. The
 * shell's baked-in route params are therefore meaningless; `useLessonRoute()` reads the real
 * week / age group from `window.location.pathname` instead of `useParams()`.
 */

export type LessonMode = "teacher" | "child";

export type LessonRoute = {
  weekId: string;
  ageGroup: string;
  /** `/lesson/<week>/<age>` including any church slug prefix, e.g. `/acme/lesson/4/5-9`. */
  basePath: string;
};

export type LessonState = {
  loading: boolean;
  mode: LessonMode;
  /** The magic token when in child mode; pass it through on every in-app link. */
  childToken: string | null;
  lesson: Lesson | null;
  week: Week | null;
  /** The child (name, age group, class name) in child mode; null in teacher mode. */
  student: Student | null;
  /** Week / age group taken from the URL (empty strings until mounted). */
  weekId: string;
  ageGroup: string;
  /** `/lesson/<week>/<age>` (with any `/<slug>` prefix) — use it to build sub-page links. */
  basePath: string;
};

const API = process.env.NEXT_PUBLIC_API_URL ?? "";

const EMPTY_ROUTE: LessonRoute = { weekId: "", ageGroup: "", basePath: "" };

/** Parse `/[slug/]lesson/<week>/<age>[/sub]` into its parts. */
export function parseLessonPath(pathname: string): LessonRoute {
  const m = /\/lesson\/([^/]+)\/([^/]+)/.exec(pathname);
  if (!m || m.index === undefined) return EMPTY_ROUTE;
  let ageGroup = m[2];
  try { ageGroup = decodeURIComponent(m[2]); } catch { /* keep raw */ }
  return {
    weekId: m[1],
    ageGroup,
    basePath: pathname.slice(0, m.index + m[0].length),
  };
}

/** Week / age group from the real browser URL (not the prebuilt shell's params). Empty until mounted. */
export function useLessonRoute(): LessonRoute {
  const [route, setRoute] = useState<LessonRoute>(EMPTY_ROUTE);
  useEffect(() => { setRoute(parseLessonPath(window.location.pathname)); }, []);
  return route;
}

/** Read `?token=` from the current URL (client only). */
export function readChildToken(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("token");
}

/** Append `?token=` to an in-app path when in child mode. */
export function withToken(path: string, token: string | null): string {
  if (!token) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}token=${encodeURIComponent(token)}`;
}

/** Where "Back" goes for a parent: their child's home page. */
export function childHomeHref(token: string): string {
  return withToken("/child", token);
}

/* ── teacher (JWT) endpoint → shared camelCase shape ── */

function asArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") { try { const p = JSON.parse(v); return Array.isArray(p) ? p.map(String) : []; } catch { return []; } }
  return [];
}

function asObject(v: unknown): Record<string, any> {
  if (v && typeof v === "object") return v as Record<string, any>;
  if (typeof v === "string") { try { const p = JSON.parse(v); return p && typeof p === "object" ? p : {}; } catch { return {}; } }
  return {};
}

export function fromTeacherExtra(raw: unknown): TeachingExtra {
  const ex = asObject(raw);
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
 * Normalise a raw `workbook` JSON value (string or object, old or new shape) to a WorkbookPage.
 * Unknown / malformed `sections` are dropped so the renderer can fall back to defaults.
 */
export function fromRawWorkbook(raw: unknown): WorkbookPage {
  const wb = asObject(raw);
  const out: WorkbookPage = {
    activity: typeof wb.activity === "string" ? wb.activity : "",
    prompt:   typeof wb.prompt   === "string" ? wb.prompt   : "",
  };
  if (typeof wb.prayerGuide === "string") out.prayerGuide = wb.prayerGuide;
  if (typeof wb.title === "string" && wb.title)      out.title = wb.title;
  if (Array.isArray(wb.sections)) {
    out.sections = wb.sections.filter(
      (s: unknown): s is WorkbookSection => !!s && typeof s === "object" && typeof (s as any).kind === "string",
    );
  }
  return out;
}

export function fromTeacherLesson(r: any): Lesson {
  return {
    id: String(r.id),
    weekId: Number(r.week_id),
    ageGroup: r.age_group,
    memoryVerse: r.memory_verse ?? "",
    memoryVerseRef: r.memory_verse_ref ?? "",
    bibleTeaching: asArray(r.bible_teaching),
    keyPoints: asArray(r.key_points),
    lifeApplication: r.life_application ?? "",
    youtubeUrl: r.youtube_url || null,
    workbook: fromRawWorkbook(r.workbook),
    teachingExtra: fromTeacherExtra(r.teaching_extra),
  };
}

export function fromTeacherWeek(r: any): Week {
  return { id: Number(r.id), title: r.title ?? "", theme: r.theme ?? "", bigTruth: r.big_truth ?? "" };
}

/** Extract a YouTube video id from a watch/short/embed URL. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const v = url.split("v=")[1];
  const id = (v ?? url.split("/").pop() ?? "").split("&")[0].split("?")[0];
  return id || null;
}

/**
 * Load the lesson for the week / age group in the current URL.
 * Stays in `loading` until the route has been read from `window.location` on mount.
 */
export function useLesson(): LessonState {
  const router = useRouter();
  const { weekId, ageGroup: age, basePath } = useLessonRoute();
  const [data, setData] = useState<Omit<LessonState, "weekId" | "ageGroup" | "basePath">>({
    loading: true, mode: "teacher", childToken: null, lesson: null, week: null, student: null,
  });

  useEffect(() => {
    if (!weekId || !age) return; // route not read yet (first server/hydration render)
    let cancelled = false;
    const childToken = readChildToken();

    /* ── child (magic token) ── */
    if (childToken) {
      setData((s) => ({ ...s, mode: "child", childToken }));
      childApi.lesson(childToken, weekId, age).then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setData({ loading: false, mode: "child", childToken, lesson: res.data.lesson, week: res.data.week, student: res.data.student ?? null });
          return;
        }
        // Wrong age group in the URL: send the parent to their own child's page for this week.
        if (res.status === 403 && res.ageGroup && res.ageGroup !== age) {
          const from = `/lesson/${weekId}/${encodeURIComponent(age)}`;
          const to   = `/lesson/${weekId}/${encodeURIComponent(res.ageGroup)}`;
          const path = window.location.pathname.replace(from, to);
          window.location.replace(withToken(path, childToken));
          return;
        }
        setData({ loading: false, mode: "child", childToken, lesson: null, week: null, student: null });
      }).catch(() => {
        if (!cancelled) setData({ loading: false, mode: "child", childToken, lesson: null, week: null, student: null });
      });
      return () => { cancelled = true; };
    }

    /* ── teacher (JWT) ── */
    const jwt = localStorage.getItem("kss_token");
    // Logged out: remember this lesson so the sign-in form can bring the user back here.
    if (!jwt) { rememberReturnTo(); router.push("/"); return; }
    const headers = { Authorization: `Bearer ${jwt}` };
    Promise.all([
      fetch(`${API}/lesson/${weekId}/${encodeURIComponent(age)}`, { headers }),
      fetch(`${API}/lesson/week/${weekId}`,                        { headers }),
    ]).then(async ([lr, wr]) => {
      if (cancelled) return;
      // Expired / revoked session: log out like lib/api.ts does instead of showing "Lesson not found".
      if ((lr.status === 401 || wr.status === 401) && handleUnauthorized()) return;
      if (!lr.ok || !wr.ok) {
        setData({ loading: false, mode: "teacher", childToken: null, lesson: null, week: null, student: null });
        return;
      }
      const [ld, wd] = await Promise.all([lr.json(), wr.json()]);
      if (cancelled) return;
      setData({ loading: false, mode: "teacher", childToken: null, lesson: fromTeacherLesson(ld), week: fromTeacherWeek(wd), student: null });
    }).catch(() => {
      if (!cancelled) setData({ loading: false, mode: "teacher", childToken: null, lesson: null, week: null, student: null });
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekId, age]);

  return { ...data, weekId, ageGroup: age, basePath };
}
