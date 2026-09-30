/**
 * Measure an audio file's duration in seconds.
 * Primary: @remotion/media-parser (pure JS, runs in Node). Fallback: ffprobe bundled with Remotion
 * (`npx remotion ffprobe`), then a system ffprobe if one exists.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { parseMedia } from "@remotion/media-parser";
import { nodeReader } from "@remotion/media-parser/node";

const exec = promisify(execFile);

export async function getAudioDurationSeconds(file: string): Promise<number> {
  try {
    const { durationInSeconds } = await parseMedia({
      src: file,
      reader: nodeReader,
      fields: { durationInSeconds: true },
      acknowledgeRemotionLicense: true,
    });
    if (durationInSeconds && Number.isFinite(durationInSeconds) && durationInSeconds > 0) return durationInSeconds;
  } catch {
    // fall through to ffprobe
  }

  const args = ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file];
  for (const [cmd, pre] of [
    ["npx", ["remotion", "ffprobe"]],
    ["ffprobe", []],
  ] as const) {
    try {
      const { stdout } = await exec(cmd, [...pre, ...args]);
      const n = parseFloat(stdout.trim().split("\n").pop() ?? "");
      if (Number.isFinite(n) && n > 0) return n;
    } catch {
      // try next
    }
  }
  throw new Error(`Could not determine audio duration for ${file}`);
}
