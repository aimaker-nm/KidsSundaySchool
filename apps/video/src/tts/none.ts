/**
 * "none" provider: no audio is produced. Scene durations then come from the per-age
 * reading-speed estimate in src/plan.ts (estimateFrames). synthesize() is never called by
 * the pipeline for this provider, but it is implemented so the interface is honoured.
 */
import type { AgeGroup } from "@kss/types";
import { ageThemes } from "../brand";
import type { TTSProvider, TTSResult } from "./types";

export function estimateSpeechSeconds(text: string, ageGroup: AgeGroup): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return (words / ageThemes[ageGroup].wordsPerMinute) * 60;
}

export function createNoneProvider(ageGroup: AgeGroup = "5-9"): TTSProvider {
  return {
    name: "none",
    async synthesize(text: string): Promise<TTSResult> {
      return { durationSeconds: estimateSpeechSeconds(text, ageGroup) };
    },
  };
}
