/**
 * OpenAI text-to-speech. Env: OPENAI_API_KEY (required), OPENAI_TTS_MODEL (default gpt-4o-mini-tts;
 * "tts-1" / "tts-1-hd" also work), OPENAI_TTS_VOICE (default "nova"), OPENAI_TTS_INSTRUCTIONS
 * (gpt-4o-mini-tts only; style hint, defaults to a warm children's storyteller).
 */
import { writeFileSync } from "node:fs";
import { getAudioDurationSeconds } from "./duration";
import type { TTSProvider, TTSResult } from "./types";

export function createOpenAIProvider(): TTSProvider {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("TTS_PROVIDER=openai requires OPENAI_API_KEY");
  const model = process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts";
  const voice = process.env.OPENAI_TTS_VOICE || "nova";
  const instructions =
    process.env.OPENAI_TTS_INSTRUCTIONS ||
    "Warm, cheerful children's Sunday school storyteller. Clear, unhurried, friendly; smile in the voice.";

  return {
    name: `openai:${model}:${voice}`,
    async synthesize(text: string, outFile: string): Promise<TTSResult> {
      const body: Record<string, unknown> = { model, voice, input: text, response_format: "mp3" };
      if (model.startsWith("gpt-4o")) body.instructions = instructions;
      const res = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`OpenAI TTS failed (${res.status}): ${await res.text()}`);
      writeFileSync(outFile, Buffer.from(await res.arrayBuffer()));
      return { durationSeconds: await getAudioDurationSeconds(outFile) };
    },
  };
}
