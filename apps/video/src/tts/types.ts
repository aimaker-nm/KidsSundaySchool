export interface TTSResult {
  durationSeconds: number;
}

export interface TTSProvider {
  /** Stable identifier, used in the cache key so switching providers/voices re-synthesizes. */
  readonly name: string;
  /** Synthesize `text` into `outFile` (mp3). Return the clip duration. */
  synthesize(text: string, outFile: string): Promise<TTSResult>;
}

export type TTSProviderName = "openai" | "elevenlabs" | "none";
