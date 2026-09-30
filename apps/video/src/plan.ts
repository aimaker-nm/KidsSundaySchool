/**
 * Scene plan: the single source of truth for which scenes a lesson video contains,
 * what each one narrates, and how long it lasts. Used by:
 *   - Root.tsx calculateMetadata (total duration)
 *   - LessonVideo.tsx (sequence layout)
 *   - scripts/render.ts (which narration segments to synthesize)
 *
 * Duration rule: if a narration segment exists for a scene, the scene lasts
 * lead + narration + tail. Otherwise it lasts max(minSceneSeconds, words / wpm) + tail,
 * using the age group's reading speed.
 */
import { ageThemes } from "./brand";
import type { AgeGroup, Lesson, LessonVideoProps, Narration, Week } from "./types";

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Frames of cross-fade between scenes (each scene is extended by this so transitions overlap). */
export const TRANSITION_FRAMES = 12;
/** Silence before narration starts in a scene, in frames. */
export const LEAD_FRAMES = 15;

export type SceneKind =
  | "title"
  | "bigTruth"
  | "story"
  | "keyPoints"
  | "memoryVerse"
  | "song"
  | "thinkAboutIt"
  | "closingPrayer"
  | "outro";

export interface SceneSpec {
  id: string;
  kind: SceneKind;
  /** What the narrator says for this scene (may be shown on screen in part). */
  narrationText: string;
  /** Scene-specific payload (paragraph index, etc). */
  data?: Record<string, unknown>;
  /** Extra seconds a scene wants beyond the reading estimate (e.g. build-in animations). */
  extraSeconds?: number;
}

export interface PlannedScene extends SceneSpec {
  from: number;
  durationInFrames: number;
  /** Frame (relative to scene start) at which narration audio starts, if any. */
  narrationFrom: number;
  narrationFile?: string;
  narrationDurationInFrames?: number;
}

export interface ScenePlan {
  scenes: PlannedScene[];
  durationInFrames: number;
}

const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

function splitLines(s: string): string[] {
  return s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** Strip a leading "1. " style numbering from a think-about-it question. */
export function stripNumbering(line: string): string {
  return line.replace(/^\s*\d+[.)]\s*/, "");
}

/** Build the ordered list of scenes (without timing) for a lesson. */
export function buildScenes(week: Week, lesson: Lesson, ageGroup: AgeGroup): SceneSpec[] {
  const t = ageThemes[ageGroup];
  const ex = lesson.teachingExtra ?? {};
  const scenes: SceneSpec[] = [];

  scenes.push({
    id: "title",
    kind: "title",
    narrationText: `Hi friends, I'm ${t.mascotName}! Welcome to The Growing Disciples. This week's lesson is: ${week.title}.`,
    extraSeconds: 1.5,
  });

  scenes.push({
    id: "bigTruth",
    kind: "bigTruth",
    narrationText: `Here is our big truth for this week. ${week.bigTruth}.`,
    extraSeconds: 1,
  });

  if (ex.introduction) {
    scenes.push({
      id: "story-intro",
      kind: "story",
      narrationText: ex.introduction,
      data: { index: -1, text: ex.introduction, heading: "Let's begin" },
      extraSeconds: 0.5,
    });
  }

  lesson.bibleTeaching.forEach((paragraph, i) => {
    scenes.push({
      id: `story-${i}`,
      kind: "story",
      narrationText: paragraph,
      data: { index: i, text: paragraph, heading: i === 0 ? "From the Bible" : undefined },
      extraSeconds: 0.5,
    });
  });

  if (lesson.keyPoints.length > 0) {
    scenes.push({
      id: "keyPoints",
      kind: "keyPoints",
      narrationText: `Let's remember the key points. ${lesson.keyPoints.map((p, i) => `Number ${i + 1}: ${p}.`).join(" ")}`,
      extraSeconds: 0.6 * lesson.keyPoints.length,
    });
  }

  scenes.push({
    id: "memoryVerse",
    kind: "memoryVerse",
    narrationText: `Our memory verse is: ${lesson.memoryVerse} ${lesson.memoryVerseRef}. Let's say it together! ${lesson.memoryVerse}`,
    extraSeconds: 2,
  });

  if (ex.song && ex.song.lyrics) {
    const lines = splitLines(ex.song.lyrics);
    scenes.push({
      id: "song",
      kind: "song",
      narrationText: `Now let's sing our song, ${ex.song.title}. ${lines.join(". ")}`,
      data: { title: ex.song.title, lines, actions: ex.song.actions ?? [] },
      extraSeconds: 0.8 * lines.length,
    });
  }

  if (lesson.lifeApplication) {
    scenes.push({
      id: "lifeApplication",
      kind: "thinkAboutIt",
      narrationText: `Here is how we live it out this week. ${lesson.lifeApplication}`,
      data: { heading: "Live it out", lines: [lesson.lifeApplication] },
      extraSeconds: 0.5,
    });
  }

  if (ex.thinkAboutIt) {
    const lines = splitLines(ex.thinkAboutIt).map(stripNumbering);
    scenes.push({
      id: "thinkAboutIt",
      kind: "thinkAboutIt",
      narrationText: `Think about it. ${lines.join(" ")}`,
      data: { heading: "Think about it", lines },
      extraSeconds: 0.7 * lines.length,
    });
  }

  const prayer = ex.closingPrayer ?? lesson.workbook?.prayerGuide ?? "Dear God, thank you for this lesson. Help me to live it out this week. In Jesus' name, Amen.";
  scenes.push({
    id: "closingPrayer",
    kind: "closingPrayer",
    narrationText: `Let's pray together. ${prayer}${/amen\.?$/i.test(prayer.trim()) ? "" : " Amen."}`,
    data: { text: prayer, confession: ex.confession },
    extraSeconds: 1.5,
  });

  scenes.push({
    id: "outro",
    kind: "outro",
    narrationText: `Great job today! See you next week at The Growing Disciples. Bye!`,
    extraSeconds: 1.5,
  });

  return scenes;
}

/** Estimate a scene duration in frames when no narration audio exists. */
export function estimateFrames(spec: SceneSpec, ageGroup: AgeGroup): number {
  const t = ageThemes[ageGroup];
  const readingSeconds = (countWords(spec.narrationText) / t.wordsPerMinute) * 60;
  const seconds = Math.max(t.minSceneSeconds, readingSeconds) + (spec.extraSeconds ?? 0) + t.sceneTailSeconds;
  return Math.round(seconds * FPS);
}

/** Lay out scenes on the timeline, honouring narration durations when provided. */
export function buildPlan(props: LessonVideoProps): ScenePlan {
  const { week, lesson, ageGroup, narration } = props;
  const t = ageThemes[ageGroup];
  const specs = buildScenes(week, lesson, ageGroup);
  const byId = new Map((narration?.segments ?? []).map((s) => [s.id, s]));

  let cursor = 0;
  const scenes: PlannedScene[] = specs.map((spec) => {
    const seg = byId.get(spec.id);
    let durationInFrames: number;
    if (seg) {
      const tail = Math.round((t.sceneTailSeconds + (spec.extraSeconds ?? 0) * 0.5) * FPS);
      durationInFrames = LEAD_FRAMES + seg.durationInFrames + tail;
    } else {
      durationInFrames = estimateFrames(spec, ageGroup);
    }
    // Scenes overlap by TRANSITION_FRAMES so the cross-fade has material on both sides.
    const scene: PlannedScene = {
      ...spec,
      from: cursor,
      durationInFrames: durationInFrames + TRANSITION_FRAMES,
      narrationFrom: LEAD_FRAMES,
      narrationFile: seg?.file,
      narrationDurationInFrames: seg?.durationInFrames,
    };
    cursor += durationInFrames;
    return scene;
  });

  return { scenes, durationInFrames: cursor + TRANSITION_FRAMES };
}

/** Narration script as `{id, text}` pairs — what the TTS step synthesizes. */
export function buildNarrationScript(week: Week, lesson: Lesson, ageGroup: AgeGroup): { id: string; text: string }[] {
  return buildScenes(week, lesson, ageGroup).map((s) => ({ id: s.id, text: s.narrationText }));
}

export type { Narration };
