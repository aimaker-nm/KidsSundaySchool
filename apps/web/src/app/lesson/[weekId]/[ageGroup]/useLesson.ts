"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Lesson, TeachingExtra, Week } from "@kss/types";
import { childApi } from "@/lib/api";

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
 */

export type LessonMode = "teacher" | "child";

export type LessonState = {
  loading: boolean;
  mode: LessonMode;
  /** The magic token when in child mode; pass it through on every in-app link. */
  childToken: string | null;
  lesson: Lesson | null;
  week: Week | null;
};

const API = process.env.NEXT_PUBLIC_API_URL ?? "";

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

export function fromTeacherLesson(r: any): Lesson {
  const wb = asObject(r.workbook);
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
    workbook: { activity: wb.activity ?? "", prompt: wb.prompt ?? "", prayerGuide: wb.prayerGuide },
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

export function useLesson(weekId: string, age: string): LessonState {
  const router = useRouter();
  const [state, setState] = useState<LessonState>({
    loading: true, mode: "teacher", childToken: null, lesson: null, week: null,
  });

  useEffect(() => {
    let cancelled = false;
    const childToken = readChildToken();

    /* ── child (magic token) ── */
    if (childToken) {
      setState((s) => ({ ...s, mode: "child", childToken }));
      childApi.lesson(childToken, weekId, age).then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setState({ loading: false, mode: "child", childToken, lesson: res.data.lesson, week: res.data.week });
          return;
        }
        // Wrong age group in the URL: send the parent to their own child's page for this week.
        if (res.status === 403 && res.ageGroup && res.ageGroup !== age) {
          const from = `/lesson/${weekId}/${encodeURIComponent(age)}`;
          const to   = `/lesson/${weekId}/${encodeURIComponent(res.ageGroup)}`;
          const path = window.location.pathname.replace(from, to);
          router.replace(withToken(path, childToken));
          return;
        }
        setState({ loading: false, mode: "child", childToken, lesson: null, week: null });
      }).catch(() => {
        if (!cancelled) setState({ loading: false, mode: "child", childToken, lesson: null, week: null });
      });
      return () => { cancelled = true; };
    }

    /* ── teacher (JWT) — unchanged behaviour ── */
    const jwt = localStorage.getItem("kss_token");
    if (!jwt) { router.push("/"); return; }
    const headers = { Authorization: `Bearer ${jwt}` };
    Promise.all([
      fetch(`${API}/lesson/${weekId}/${encodeURIComponent(age)}`, { headers }),
      fetch(`${API}/lesson/week/${weekId}`,                        { headers }),
    ]).then(async ([lr, wr]) => {
      if (cancelled) return;
      if (!lr.ok || !wr.ok) {
        setState({ loading: false, mode: "teacher", childToken: null, lesson: null, week: null });
        return;
      }
      const [ld, wd] = await Promise.all([lr.json(), wr.json()]);
      if (cancelled) return;
      setState({ loading: false, mode: "teacher", childToken: null, lesson: fromTeacherLesson(ld), week: fromTeacherWeek(wd) });
    }).catch(() => {
      if (!cancelled) setState({ loading: false, mode: "teacher", childToken: null, lesson: null, week: null });
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekId, age]);

  return state;
}
