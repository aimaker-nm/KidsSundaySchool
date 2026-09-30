import type { AgeGroup } from "@kss/types";
import { createElevenLabsProvider } from "./elevenlabs";
import { createNoneProvider } from "./none";
import { createOpenAIProvider } from "./openai";
import type { TTSProvider, TTSProviderName } from "./types";

export type { TTSProvider, TTSProviderName, TTSResult } from "./types";
export { synthesizeCached, CACHE_DIR } from "./cache";
export { getAudioDurationSeconds } from "./duration";

export function resolveProviderName(): TTSProviderName {
  const v = (process.env.TTS_PROVIDER || "none").toLowerCase();
  if (v === "openai" || v === "elevenlabs" || v === "none") return v;
  throw new Error(`Unknown TTS_PROVIDER "${v}" (expected openai | elevenlabs | none)`);
}

export function createProvider(name: TTSProviderName = resolveProviderName(), ageGroup?: AgeGroup): TTSProvider {
  switch (name) {
    case "openai":
      return createOpenAIProvider();
    case "elevenlabs":
      return createElevenLabsProvider();
    case "none":
      return createNoneProvider(ageGroup);
  }
}
