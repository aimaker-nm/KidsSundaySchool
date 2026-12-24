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

/* ─── Workbook (stored as JSON in `lessons.workbook`) ─── */

/** Memory-verse tracing. `text` defaults to the lesson's memory verse when omitted. */
export interface WorkbookTraceSection   { kind: "trace";     title?: string; text?: string; lines?: number }
/** Draw a line from each label to its icon. Rendered label — dashed line — icon. */
export interface WorkbookMatchSection   { kind: "match";     title?: string; instruction?: string; pairs: { icon: string; label: string }[] }
/** Free drawing box with a prompt. */
export interface WorkbookDrawSection    { kind: "draw";      title?: string; prompt: string }
/** Colouring box with a prompt (e.g. "Colour the picture. Circle the children who are sharing."). */
export interface WorkbookColourSection  { kind: "colour";    title?: string; prompt: string }
/** Sentences with blanks. Blanks are written as runs of underscores, e.g. "God loves a ____ giver." */
export interface WorkbookFillSection    { kind: "fill";      title?: string; instruction?: string; sentences: string[] }
/** Tick-box list ("This week I will…"). */
export interface WorkbookChecklistSection { kind: "checklist"; title?: string; instruction?: string; items: string[] }
/** Prayer guide text. */
export interface WorkbookPrayerSection  { kind: "prayer";    title?: string; text: string }
/** Reflection questions, optionally introduced by a scenario. Each question gets `lines` writing lines. */
export interface WorkbookReflectSection { kind: "reflect";   title?: string; scenario?: string; questions: string[]; lines?: number }
/** A written response: a prompt followed by `lines` writing lines. */
export interface WorkbookWriteSection   { kind: "write";     title?: string; prompt: string; lines?: number }

export type WorkbookSection =
  | WorkbookTraceSection
  | WorkbookMatchSection
  | WorkbookDrawSection
  | WorkbookColourSection
  | WorkbookFillSection
  | WorkbookChecklistSection
  | WorkbookPrayerSection
  | WorkbookReflectSection
  | WorkbookWriteSection;

export type WorkbookSectionKind = WorkbookSection["kind"];

export const WORKBOOK_SECTION_KINDS: readonly WorkbookSectionKind[] = [
  "trace", "match", "draw", "colour", "fill", "checklist", "prayer", "reflect", "write",
] as const;

/**
 * One workbook page for a lesson.
 *
 * `sections` is the source of truth for what is rendered. `activity` / `prompt` / `prayerGuide`
 * are the original summary fields; they are kept so that older rows (and the admin editor's
 * quick fields) keep working — when `sections` is missing or empty the UI derives an
 * age-appropriate default page from them and from the lesson (see web `Workbook.tsx`).
 */
export interface WorkbookPage {
  activity: string;
  prompt: string;
  prayerGuide?: string;
  /** Optional heading shown above the page (defaults to "Workbook / Activities"). */
  title?: string;
  sections?: WorkbookSection[];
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
  /** Uploaded video, relative to the API origin. Set only when youtubeUrl is null. */
  videoPath: string | null;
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
