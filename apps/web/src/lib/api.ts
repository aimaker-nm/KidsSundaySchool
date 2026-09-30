import { authHeaders, getToken } from "./auth";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

async function req<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? authHeaders() : {}),
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.text();
  const data = body ? (() => { try { return JSON.parse(body); } catch { return body; } })() : null;
  if (!res.ok) throw new Error((data && data.error) || `Request failed: ${res.status}`);
  return data as T;
}

export const api = {
  get:  <T = any>(p: string)              => req<T>(p),
  post: <T = any>(p: string, body?: any)  => req<T>(p, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put:  <T = any>(p: string, body?: any)  => req<T>(p, { method: "PUT",  body: body ? JSON.stringify(body) : undefined }),
  del:  <T = any>(p: string)              => req<T>(p, { method: "DELETE" }),
};

// ── Teacher ──
// Session expiry: when an authenticated request is rejected by the API auth middleware
// (401 "Session expired" / "Invalid token" / "Unauthorized"), clear the stored token and
// send the user to the login page for this host. Installed by wrapping the `api` methods
// in place (rather than editing `req`) so every caller gets it. The error is still
// rethrown so callers' own catch blocks keep working.
import { handleUnauthorized } from "./auth";
const withSessionCheck = <T,>(p: Promise<T>): Promise<T> =>
  p.catch((e) => { handleUnauthorized(e); throw e; });
const baseApi = { ...api };
api.get  = <T = any>(p: string)             => withSessionCheck(baseApi.get<T>(p));
api.post = <T = any>(p: string, body?: any) => withSessionCheck(baseApi.post<T>(p, body));
api.put  = <T = any>(p: string, body?: any) => withSessionCheck(baseApi.put<T>(p, body));
api.del  = <T = any>(p: string)             => withSessionCheck(baseApi.del<T>(p));

// ── Child ──
// Parent/child (magic-token) endpoints. No JWT: the magic token goes in the query string.
// These return status + body instead of throwing so callers can react to 403 (wrong age group).
import type { ChildHome, ChildLesson } from "@kss/types";

export type ChildResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: string; ageGroup?: string };

async function childReq<T>(path: string, token: string): Promise<ChildResult<T>> {
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`${BASE}${path}${sep}token=${encodeURIComponent(token)}`);
  const body = await res.text();
  const data = body ? (() => { try { return JSON.parse(body); } catch { return null; } })() : null;
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: (data && data.error) || `Request failed: ${res.status}`,
      ageGroup: data && typeof data.ageGroup === "string" ? data.ageGroup : undefined,
    };
  }
  return { ok: true, status: res.status, data: data as T };
}

export const childApi = {
  /** GET /child?token=… */
  home: (token: string) => childReq<ChildHome>("/child", token),
  /** GET /child/lesson/:weekId/:ageGroup?token=… (403 + { ageGroup } when the age group is not the student's) */
  lesson: (token: string, weekId: string | number, ageGroup: string) =>
    childReq<ChildLesson>(`/child/lesson/${weekId}/${encodeURIComponent(ageGroup)}`, token),
};

// ── Reports ──
// Admin-only, church-scoped attendance / lesson-completion reports (GET /admin/reports/*).
// `from` / `to` are week ids; both default (server-side) to the full week range.

export type ReportWeek = { id: number; title: string };

export type AttendanceReport = {
  from: number; to: number;
  weeks: ReportWeek[];
  classes: {
    classId: string; className: string; ageGroup: string; studentCount: number;
    weeks: { weekId: number; present: number; total: number }[];
  }[];
  students: {
    studentId: string; name: string; ageGroup: string;
    classId: string | null; className: string | null;
    presentCount: number; totalWeeks: number; completedWeeks: number;
  }[];
};

export type CompletionsReport = {
  from: number; to: number;
  weeks: ReportWeek[];
  classes: {
    classId: string; className: string; ageGroup: string; studentCount: number;
    weeks: { weekId: number; completed: number; total: number }[];
  }[];
  students: {
    studentId: string; name: string; ageGroup: string;
    classId: string | null; className: string | null;
    completedWeeks: number; totalWeeks: number; completedWeekIds: number[];
  }[];
};

function weekRangeQuery(from?: number, to?: number): string {
  const q = new URLSearchParams();
  if (from != null) q.set("from", String(from));
  if (to != null) q.set("to", String(to));
  const s = q.toString();
  return s ? `?${s}` : "";
}

export const reportsApi = {
  /** GET /admin/reports/attendance?from=&to= */
  attendance: (from?: number, to?: number) =>
    api.get<AttendanceReport>(`/admin/reports/attendance${weekRangeQuery(from, to)}`),
  /** GET /admin/reports/completions?from=&to= */
  completions: (from?: number, to?: number) =>
    api.get<CompletionsReport>(`/admin/reports/completions${weekRangeQuery(from, to)}`),
};
