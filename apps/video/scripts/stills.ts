/**
 * Render one full-resolution PNG per scene into out/stills/week-<n>-<age>/<index>-<sceneId>.png
 * so the look can be reviewed without waiting for a full video render.
 *
 *   npm run stills -- --week 1 --age 5-9 [--out out/stills] [--persist-to <dir>] [--remote]
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { renderStill, selectComposition } from "@remotion/renderer";
import type { AgeGroup } from "@kss/types";
import { AGE_GROUPS, isAgeGroup } from "../src/brand";
import { LEAD_FRAMES, TRANSITION_FRAMES, buildPlan } from "../src/plan";
import { VIDEO_ROOT, parseArgs } from "./fetch-lesson";
import { buildProps, getBundle } from "./render";
import { syncBrand } from "./sync-brand";

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const week = Number(args.week);
  const age = typeof args.age === "string" ? args.age : "5-9";
  if (!Number.isInteger(week) || week <= 0 || !isAgeGroup(age)) {
    console.error(`Usage: npm run stills -- --week <n> --age <${AGE_GROUPS.join("|")}> [--out out/stills]`);
    process.exit(1);
  }
  syncBrand();
  const opts = {
    remote: args.remote === true,
    persistTo: typeof args["persist-to"] === "string" ? (args["persist-to"] as string) : undefined,
    refetch: args.refetch === true,
  };
  const inputProps = await buildProps(week, age as AgeGroup, opts);
  const plan = buildPlan(inputProps);
  const serveUrl = await getBundle();
  const composition = await selectComposition({ serveUrl, id: "LessonVideo", inputProps });
  const outDir = path.resolve(VIDEO_ROOT, typeof args.out === "string" ? (args.out as string) : "out/stills", `week-${week}-${age}`);
  mkdirSync(outDir, { recursive: true });

  for (const [i, scene] of plan.scenes.entries()) {
    // Pick a frame near the end of the scene, once every reveal has finished but before the fade-out.
    const frame = Math.max(scene.from + LEAD_FRAMES, scene.from + scene.durationInFrames - TRANSITION_FRAMES - 20);
    const output = path.join(outDir, `${String(i + 1).padStart(2, "0")}-${scene.id}.png`);
    await renderStill({ composition, serveUrl, output, inputProps, frame, imageFormat: "png" });
    console.log(`[stills] ${path.relative(VIDEO_ROOT, output)} (frame ${frame})`);
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
