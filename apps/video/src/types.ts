import type { AgeGroup, Lesson, Week } from "@kss/types";

export type { AgeGroup, Lesson, Week };

/** One synthesized narration clip, served from public/narration/<file>. */
export interface NarrationSegment {
  /** Matches a scene id from the scene plan (e.g. "title", "story-0", "memoryVerse"). */
  id: string;
  /** Path relative to the Remotion public dir, e.g. "narration/lesson-w1-age-5-9/title.mp3". */
  file: string;
  durationInFrames: number;
}

export interface Narration {
  segments: NarrationSegment[];
}

// A type alias (not an interface) so it is assignable to Remotion's Record<string, unknown> inputProps.
export type LessonVideoProps = {
  week: Week;
  lesson: Lesson;
  ageGroup: AgeGroup;
  narration?: Narration;
  /** Optional background music (relative to public dir). Defaults to "music/bed.mp3" if present. */
  music?: string | null;
};

/** The JSON file written by scripts/fetch-lesson.ts into data/week-<n>/<age>.json. */
export interface LessonDataFile {
  week: Week;
  lesson: Lesson;
  ageGroup: AgeGroup;
  fetchedAt: string;
  source: "local" | "remote" | "persist-to";
}
