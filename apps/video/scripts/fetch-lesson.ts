/**
 * Fetch a week + lesson from the kss-db D1 database and write data/week-<n>/<age>.json
 * in the camelCase shape the video expects (same mapping as the API's child endpoints).
 *
 *   npm run fetch -- --week 1                      # local D1 (apps/api/.wrangler state), all 4 ages
 *   npm run fetch -- --week 1 --age 5-9            # one age group
 *   npm run fetch -- --week 1 --remote             # production D1
 *   npm run fetch -- --week 1 --persist-to <dir>   # a local D1 persisted elsewhere (e.g. a throwaway DB)
 *
 * Runs `npx wrangler d1 execute kss-db --json --command "..."` from apps/api so its wrangler.toml applies.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { AgeGroup, Lesson, TeachingExtra, Week } from "@kss/types";
import { AGE_GROUPS, isAgeGroup } from "../src/brand";
import type { LessonDataFile } from "../src/types";

export const VIDEO_ROOT = path.resolve(import.meta.dirname ?? __dirname, "..");
export const API_ROOT = path.resolve(VIDEO_ROOT, "../api");
export const DATA_DIR = path.join(VIDEO_ROOT, "data");

export interface FetchOptions {
  week: number;
  ages?: AgeGroup[];
  remote?: boolean;
  persistTo?: string;
  quiet?: boolean;
}

export function parseArgs(argv: string[]): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const eq = key.indexOf("=");
    if (eq >= 0) {
      out[key.slice(0, eq)] = key.slice(eq + 1);
    } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      out[key] = argv[++i];
    } else {
      out[key] = true;
    }
  }
  return out;
}

export function dataFilePath(week: number, age: AgeGroup): string {
  return path.join(DATA_DIR, `week-${week}`, `${age}.json`);
}

/* ─── snake_case row → camelCase (mirrors apps/api/src/routes/magic-link.ts) ─── */

function safeJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string") return (raw as T) ?? fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function toWeek(row: any): Week {
  return { id: Number(row.id), title: row.title, theme: row.theme, bigTruth: row.big_truth ?? "" };
}

export function toTeachingExtra(raw: unknown): TeachingExtra {
  const ex = safeJson<Record<string, any>>(raw, {}) ?? {};
  const out: TeachingExtra = {};
  if (ex.introduction) out.introduction = String(ex.introduction);
  if (ex.activity_note) out.activityNote = String(ex.activity_note);
  if (ex.confession) out.confession = String(ex.confession);
  if (ex.closing_prayer) out.closingPrayer = String(ex.closing_prayer);
  if (ex.think_about_it) out.thinkAboutIt = String(ex.think_about_it);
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

export function toLesson(row: any): Lesson {
  return {
    id: row.id,
    weekId: Number(row.week_id),
    ageGroup: row.age_group,
    memoryVerse: row.memory_verse ?? "",
    memoryVerseRef: row.memory_verse_ref ?? "",
    bibleTeaching: safeJson<string[]>(row.bible_teaching, []),
    keyPoints: safeJson<string[]>(row.key_points, []),
    lifeApplication: row.life_application ?? "",
    youtubeUrl: row.youtube_url || null,
    workbook: safeJson(row.workbook, { activity: "", prompt: "" }),
    teachingExtra: toTeachingExtra(row.teaching_extra),
  };
}

/* ─── wrangler d1 execute ─── */

function d1Query(sql: string, opts: Pick<FetchOptions, "remote" | "persistTo">): any[] {
  const args = ["wrangler", "d1", "execute", "kss-db", "--json", "--command", sql, opts.remote ? "--remote" : "--local"];
  if (opts.persistTo) args.push("--persist-to", path.resolve(opts.persistTo));
  const stdout = execFileSync("npx", args, {
    cwd: API_ROOT,
    encoding: "utf8",
    env: { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 32 * 1024 * 1024,
  });
  // wrangler --json prints a JSON array; tolerate any banner lines before it.
  const start = stdout.indexOf("[");
  if (start < 0) throw new Error(`wrangler returned no JSON:\n${stdout}`);
  const parsed = JSON.parse(stdout.slice(start));
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!first?.success) throw new Error(`D1 query failed: ${JSON.stringify(first?.error ?? first)}`);
  return first.results ?? [];
}

const sqlStr = (s: string) => `'${s.replace(/'/g, "''")}'`;

export function fetchLesson(opts: FetchOptions): { written: string[]; missing: AgeGroup[] } {
  const ages = opts.ages?.length ? opts.ages : AGE_GROUPS;
  const source: LessonDataFile["source"] = opts.persistTo ? "persist-to" : opts.remote ? "remote" : "local";
  const log = (m: string) => !opts.quiet && console.log(m);

  const weekRows = d1Query(`SELECT * FROM weeks WHERE id = ${Number(opts.week)}`, opts);
  if (!weekRows.length) throw new Error(`Week ${opts.week} not found in ${source} D1`);
  const week = toWeek(weekRows[0]);

  const inList = ages.map(sqlStr).join(",");
  const lessonRows = d1Query(`SELECT * FROM lessons WHERE week_id = ${Number(opts.week)} AND age_group IN (${inList})`, opts);
  const byAge = new Map<string, any>(lessonRows.map((r: any) => [r.age_group, r]));

  const written: string[] = [];
  const missing: AgeGroup[] = [];
  for (const age of ages) {
    const row = byAge.get(age);
    if (!row) {
      missing.push(age);
      continue;
    }
    const lesson = toLesson(row);
    const file: LessonDataFile = { week, lesson, ageGroup: age, fetchedAt: new Date().toISOString(), source };
    const out = dataFilePath(opts.week, age);
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(file, null, 2) + "\n");
    written.push(out);
    log(`[fetch] week ${opts.week} / ${age} → ${path.relative(VIDEO_ROOT, out)} (${source})`);
  }
  if (missing.length) log(`[fetch] no lesson row for: ${missing.join(", ")}`);
  return { written, missing };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? __filename);
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const week = Number(args.week);
  if (!Number.isInteger(week) || week <= 0) {
    console.error("Usage: npm run fetch -- --week <n> [--age 0-4|5-9|10-12|13-19] [--remote] [--persist-to <dir>]");
    process.exit(1);
  }
  const age = typeof args.age === "string" ? args.age : undefined;
  if (age && !isAgeGroup(age)) {
    console.error(`Unknown age group "${age}" (expected ${AGE_GROUPS.join(" | ")})`);
    process.exit(1);
  }
  try {
    const { written } = fetchLesson({
      week,
      ages: age ? [age as AgeGroup] : undefined,
      remote: args.remote === true,
      persistTo: typeof args["persist-to"] === "string" ? (args["persist-to"] as string) : undefined,
    });
    if (!written.length) process.exit(2);
  } catch (e) {
    console.error(`[fetch] ${(e as Error).message}`);
    process.exit(1);
  }
}
