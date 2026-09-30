/**
 * Render a lesson video.
 *
 *   npm run render -- --week 1 --age 5-9 [--scale 0.5] [--out out/] [--frames 0-599] [--remote] [--persist-to <dir>]
 *   npm run render:all -- --week 1              # all four age groups
 *
 * Steps: sync brand assets → ensure data/week-<n>/<age>.json (runs fetch if missing or --refetch) →
 * synthesize narration if TTS_PROVIDER != none (cached) → bundle once → renderMedia (h264 MP4)
 * to out/week-<n>-<age>.mp4.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { AgeGroup } from "@kss/types";
import { AGE_GROUPS, isAgeGroup } from "../src/brand";
import { FPS, buildNarrationScript, buildPlan } from "../src/plan";
import { createProvider, resolveProviderName, synthesizeCached } from "../src/tts";
import type { LessonDataFile, LessonVideoProps, Narration } from "../src/types";
import { DATA_DIR, VIDEO_ROOT, dataFilePath, fetchLesson, parseArgs } from "./fetch-lesson";
import { PUBLIC_DIR, syncBrand } from "./sync-brand";

export const ENTRY = path.join(VIDEO_ROOT, "src/index.ts");
export const OUT_DIR_DEFAULT = path.join(VIDEO_ROOT, "out");
const MUSIC_FILE = path.join(VIDEO_ROOT, "assets/music/bed.mp3");

export interface RenderOptions {
  week: number;
  age: AgeGroup;
  scale?: number;
  outDir?: string;
  frameRange?: [number, number];
  remote?: boolean;
  persistTo?: string;
  refetch?: boolean;
  concurrency?: number | string;
}

export function loadLessonData(week: number, age: AgeGroup, opts: Pick<RenderOptions, "remote" | "persistTo" | "refetch">): LessonDataFile {
  const file = dataFilePath(week, age);
  if (!existsSync(file) || opts.refetch) {
    console.log(`[render] fetching week ${week} / ${age} from D1…`);
    fetchLesson({ week, ages: [age], remote: opts.remote, persistTo: opts.persistTo });
  }
  if (!existsSync(file)) throw new Error(`No lesson data at ${path.relative(VIDEO_ROOT, file)}`);
  return JSON.parse(readFileSync(file, "utf8")) as LessonDataFile;
}

/** Synthesize narration (cached) and copy clips into public/narration so Remotion can serve them. */
export async function prepareNarration(data: LessonDataFile): Promise<Narration | undefined> {
  const providerName = resolveProviderName();
  if (providerName === "none") return undefined;
  const provider = createProvider(providerName, data.ageGroup);
  const script = buildNarrationScript(data.week, data.lesson, data.ageGroup);
  const destDir = path.join(PUBLIC_DIR, "narration", data.lesson.id);
  mkdirSync(destDir, { recursive: true });
  const segments: Narration["segments"] = [];
  for (const seg of script) {
    const t0 = Date.now();
    const clip = await synthesizeCached(provider, data.lesson.id, seg);
    const rel = path.posix.join("narration", data.lesson.id, path.basename(clip.file));
    copyFileSync(clip.file, path.join(PUBLIC_DIR, rel));
    segments.push({ id: seg.id, file: rel, durationInFrames: Math.ceil(clip.durationSeconds * FPS) });
    console.log(`[tts] ${seg.id.padEnd(14)} ${clip.durationSeconds.toFixed(1)}s ${clip.fromCache ? "(cached)" : `(${provider.name}, ${((Date.now() - t0) / 1000).toFixed(1)}s)`}`);
  }
  return { segments };
}

export function musicProp(): string | null {
  return existsSync(MUSIC_FILE) ? "music/bed.mp3" : null;
}

function ensureMusicInPublic() {
  if (!existsSync(MUSIC_FILE)) return;
  const dest = path.join(PUBLIC_DIR, "music");
  mkdirSync(dest, { recursive: true });
  copyFileSync(MUSIC_FILE, path.join(dest, "bed.mp3"));
}

export async function buildProps(week: number, age: AgeGroup, opts: Pick<RenderOptions, "remote" | "persistTo" | "refetch">): Promise<LessonVideoProps> {
  const data = loadLessonData(week, age, opts);
  const narration = await prepareNarration(data);
  ensureMusicInPublic();
  return { week: data.week, lesson: data.lesson, ageGroup: age, narration, music: musicProp() };
}

let bundlePromise: Promise<string> | null = null;
export function getBundle(): Promise<string> {
  if (!bundlePromise) {
    console.log("[render] bundling…");
    bundlePromise = bundle({ entryPoint: ENTRY, publicDir: PUBLIC_DIR, onProgress: () => {} });
  }
  return bundlePromise;
}

export async function renderLesson(opts: RenderOptions): Promise<{ outFile: string; durationInFrames: number; seconds: number }> {
  const inputProps = await buildProps(opts.week, opts.age, opts);
  const plan = buildPlan(inputProps);
  const serveUrl = await getBundle();
  const composition = await selectComposition({ serveUrl, id: "LessonVideo", inputProps });

  const outDir = path.resolve(VIDEO_ROOT, opts.outDir ?? OUT_DIR_DEFAULT);
  mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `week-${opts.week}-${opts.age}.mp4`);

  console.log(
    `[render] week ${opts.week} / ${opts.age}: ${composition.durationInFrames} frames (${(composition.durationInFrames / FPS).toFixed(1)}s), ${plan.scenes.length} scenes, scale ${opts.scale ?? 1}${opts.frameRange ? `, frames ${opts.frameRange.join("-")}` : ""}`,
  );
  const t0 = Date.now();
  let lastPct = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: outFile,
    inputProps,
    scale: opts.scale ?? 1,
    frameRange: opts.frameRange,
    concurrency: opts.concurrency ?? null,
    audioCodec: "aac",
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 20) * 5;
      if (pct !== lastPct) {
        lastPct = pct;
        process.stdout.write(`\r[render] ${pct}%   `);
      }
    },
  });
  const seconds = (Date.now() - t0) / 1000;
  process.stdout.write("\n");
  console.log(`[render] wrote ${path.relative(VIDEO_ROOT, outFile)} in ${seconds.toFixed(1)}s`);
  return { outFile, durationInFrames: composition.durationInFrames, seconds };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? __filename);
if (isMain) {
  (async () => {
    const args = parseArgs(process.argv.slice(2));
    const week = Number(args.week);
    if (!Number.isInteger(week) || week <= 0) {
      console.error("Usage: npm run render -- --week <n> --age <0-4|5-9|10-12|13-19> [--scale 0.5] [--out out/] [--frames 0-599] [--remote] [--persist-to <dir>] [--refetch]");
      process.exit(1);
    }
    const allAges = args["all-ages"] === true;
    const age = typeof args.age === "string" ? args.age : undefined;
    if (!allAges && (!age || !isAgeGroup(age))) {
      console.error(`--age is required (${AGE_GROUPS.join(" | ")}), or use render:all`);
      process.exit(1);
    }
    let frameRange: [number, number] | undefined;
    if (typeof args.frames === "string") {
      const [a, b] = (args.frames as string).split("-").map(Number);
      frameRange = [a, Number.isFinite(b) ? b : a];
    }
    const common = {
      week,
      scale: typeof args.scale === "string" ? Number(args.scale) : undefined,
      outDir: typeof args.out === "string" ? (args.out as string) : undefined,
      frameRange,
      remote: args.remote === true,
      persistTo: typeof args["persist-to"] === "string" ? (args["persist-to"] as string) : undefined,
      refetch: args.refetch === true,
      concurrency: typeof args.concurrency === "string" ? Number(args.concurrency) : undefined,
    };

    syncBrand();
    const ages = allAges ? AGE_GROUPS : [age as AgeGroup];
    const results: { age: AgeGroup; outFile: string; seconds: number; durationInFrames: number }[] = [];
    for (const a of ages) {
      try {
        const r = await renderLesson({ ...common, age: a });
        results.push({ age: a, ...r });
      } catch (e) {
        console.error(`[render] week ${week} / ${a} failed: ${(e as Error).message}`);
        if (!allAges) process.exit(1);
      }
    }
    if (results.length > 1) {
      const total = results.reduce((s, r) => s + r.seconds, 0);
      console.log(`[render] done: ${results.length} videos in ${total.toFixed(0)}s`);
    }
    process.exit(0);
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
