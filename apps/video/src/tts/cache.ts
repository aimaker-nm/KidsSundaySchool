/**
 * Narration cache: apps/video/cache/<lessonId>/<segmentId>.mp3 plus a sidecar .json holding
 * the text hash, provider name and measured duration. A segment is re-synthesized only when
 * the text (or provider/voice) changes.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getAudioDurationSeconds } from "./duration";
import type { TTSProvider } from "./types";

export const CACHE_DIR = path.resolve(import.meta.dirname ?? __dirname, "../../cache");

interface CacheMeta {
  hash: string;
  provider: string;
  durationSeconds: number;
  text: string;
}

export function textHash(provider: string, text: string): string {
  return createHash("sha256").update(`${provider}\n${text}`).digest("hex").slice(0, 16);
}

export interface CachedSegment {
  id: string;
  file: string; // absolute path to mp3
  durationSeconds: number;
  fromCache: boolean;
}

export async function synthesizeCached(
  provider: TTSProvider,
  lessonId: string,
  segment: { id: string; text: string },
): Promise<CachedSegment> {
  const dir = path.join(CACHE_DIR, lessonId);
  mkdirSync(dir, { recursive: true });
  const mp3 = path.join(dir, `${segment.id}.mp3`);
  const metaFile = path.join(dir, `${segment.id}.json`);
  const hash = textHash(provider.name, segment.text);

  if (existsSync(mp3) && existsSync(metaFile)) {
    try {
      const meta = JSON.parse(readFileSync(metaFile, "utf8")) as CacheMeta;
      if (meta.hash === hash && meta.provider === provider.name && meta.durationSeconds > 0) {
        return { id: segment.id, file: mp3, durationSeconds: meta.durationSeconds, fromCache: true };
      }
    } catch {
      // corrupt meta -> resynthesize
    }
  }

  const result = await provider.synthesize(segment.text, mp3);
  let durationSeconds = result.durationSeconds;
  if (!(durationSeconds > 0)) durationSeconds = await getAudioDurationSeconds(mp3);
  const meta: CacheMeta = { hash, provider: provider.name, durationSeconds, text: segment.text };
  writeFileSync(metaFile, JSON.stringify(meta, null, 2));
  return { id: segment.id, file: mp3, durationSeconds, fromCache: false };
}
