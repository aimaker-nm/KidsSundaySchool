/**
 * ElevenLabs text-to-speech. Env: ELEVENLABS_API_KEY (required), ELEVENLABS_VOICE_ID
 * (default "EXAVITQu4vr4xnSDxMaL" = "Sarah"), ELEVENLABS_MODEL_ID (default eleven_multilingual_v2).
 */
import { writeFileSync } from "node:fs";
import { getAudioDurationSeconds } from "./duration";
import type { TTSProvider, TTSResult } from "./types";

export function createElevenLabsProvider(): TTSProvider {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("TTS_PROVIDER=elevenlabs requires ELEVENLABS_API_KEY");
  const voiceId = process.env.ELEVENLABS_VOICE_ID || "EXAVITQu4vr4xnSDxMaL";
  const modelId = process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";

  return {
    name: `elevenlabs:${modelId}:${voiceId}`,
    async synthesize(text: string, outFile: string): Promise<TTSResult> {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({
          text,
          model_id: modelId,
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.3, use_speaker_boost: true },
        }),
      });
      if (!res.ok) throw new Error(`ElevenLabs TTS failed (${res.status}): ${await res.text()}`);
      writeFileSync(outFile, Buffer.from(await res.arrayBuffer()));
      return { durationSeconds: await getAudioDurationSeconds(outFile) };
    },
  };
}
