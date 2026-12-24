/**
 * A lesson has one video: a YouTube link or a file uploaded to R2 (binding VIDEOS).
 * Both live in `lessons.youtube_url`; an upload is stored as "upload:<object key>".
 * Responses never carry the raw marker: use `videoFields` to split it.
 */
const UPLOAD_PREFIX = "upload:";

/** Cloudflare rejects request bodies over 100 MB, so stop a little below that. */
export const MAX_VIDEO_BYTES = 95 * 1024 * 1024;

/** Accepted uploads: what every current browser can play. */
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };

const KEY_RE = /^[0-9a-f-]{36}\.(mp4|webm)$/;
export const isVideoKey = (key: string) => KEY_RE.test(key);

export const newVideoKey = (ext: string) => `${crypto.randomUUID()}.${ext}`;
export const storedUpload = (key: string) => `${UPLOAD_PREFIX}${key}`;

export function uploadKey(stored: string | null | undefined): string | null {
  return stored?.startsWith(UPLOAD_PREFIX) ? stored.slice(UPLOAD_PREFIX.length) : null;
}

/** `video_path` is relative to the API's own origin. */
export function videoFields(stored: string | null | undefined): { youtube_url: string | null; video_path: string | null } {
  const key = uploadKey(stored);
  return key ? { youtube_url: null, video_path: `/videos/${key}` } : { youtube_url: stored || null, video_path: null };
}

/**
 * Parse a single-range `Range` header against a file size.
 * null = no usable range, send the whole file; "invalid" = 416.
 */
export function parseRange(header: string | undefined, size: number): { offset: number; length: number } | "invalid" | null {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  if (!m[1]) {
    const length = Math.min(Number(m[2]), size);
    return length > 0 ? { offset: size - length, length } : "invalid";
  }
  const offset = Number(m[1]);
  const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (m[2] && Number(m[2]) < offset) return null;
  return offset < size ? { offset, length: end - offset + 1 } : "invalid";
}
