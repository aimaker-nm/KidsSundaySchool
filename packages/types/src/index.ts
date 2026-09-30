/**
 * Shared types for the parent/child (magic-token) surface.
 *
 * These describe exactly what the `/child` API endpoints return (camelCase, JSON columns
 * already parsed). They are consumed by the web `child` page and by the token path of the
 * lesson pages. Teacher/admin endpoints return raw snake_case rows and are NOT described here.
 */

export type AgeGroup = "0-4" | "5-9" | "10-12" | "13-19";

/** The student as exposed to their own parent. Never includes parent contact details or IDs. */
export interface Student {
  name: string;
  ageGroup: AgeGroup;
  /** Name of the class the student is assigned to, or null if unassigned. */
  className: string | null;
}

export interface Week {
  id: number;
  title: string;
  theme: string;
  bigTruth: string;
}

export interface WorkbookPage {
  activity: string;
  prompt: string;
  prayerGuide?: string;
}

export interface Song {
  title: string;
  lyrics: string;
  actions?: string[];
}

/** Optional per-lesson extras (stored as JSON in `lessons.teaching_extra`). */
export interface TeachingExtra {
  introduction?: string;
  activityNote?: string;
  confession?: string;
  closingPrayer?: string;
  thinkAboutIt?: string;
  videoDescription?: string;
  song?: Song;
}

export interface Lesson {
  id: string;
  weekId: number;
  ageGroup: AgeGroup;
  memoryVerse: string;
  memoryVerseRef: string;
  bibleTeaching: string[];
  keyPoints: string[];
  lifeApplication: string;
  youtubeUrl: string | null;
  workbook: WorkbookPage;
  teachingExtra: TeachingExtra;
}

/** One completed week for "My Progress". */
export interface Completion {
  weekId: number;
  weekTitle: string;
  completedAt: string;
}

/** GET /child?token=… (also GET /child/:token) */
export interface ChildHome {
  student: Student;
  completions: Completion[];
  currentWeek: Week | null;
  currentLesson: Lesson | null;
}

/** GET /child/lesson/:weekId/:ageGroup?token=… */
export interface ChildLesson {
  student: Student;
  week: Week;
  lesson: Lesson;
}

/** @deprecated Use {@link ChildHome}. Kept as an alias for existing imports. */
export type MagicLinkView = ChildHome;
