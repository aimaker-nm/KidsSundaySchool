/* ─── Password hashing (PBKDF2-SHA256) + constant-time compare ─── */

export const MIN_PASSWORD_LENGTH = 8;
const PBKDF2_ITERATIONS = 100_000;

/** Returns an error message if the password is unacceptable, otherwise null. */
export function passwordError(password: unknown, label = "Password"): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `${label} must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  return null;
}

const hex = (b: Uint8Array) => Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => new Uint8Array((h.match(/.{2}/g) ?? []).map((x) => parseInt(x, 16)));

async function pbkdf2(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, key, 256);
  return new Uint8Array(bits);
}

/**
 * Constant-time equality for two strings. Both inputs are SHA-256 digested first so the
 * comparison always runs over equal-length buffers and never short-circuits on length.
 */
export async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const ua = new Uint8Array(da), ub = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i];
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt);
  return `pbkdf2:${hex(salt)}:${hex(hash)}`;
}

/** True for rows still stored with the legacy unsalted SHA-256 scheme. */
export function isLegacyHash(stored: string | null | undefined): boolean {
  return typeof stored === "string" && stored.length > 0 && !stored.startsWith("pbkdf2:");
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  if (typeof stored !== "string" || !stored) return false;
  if (isLegacyHash(stored)) {
    // Legacy unsalted SHA-256 — kept only so existing rows can still log in; callers should re-hash on success.
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
    return constantTimeEqual(hex(new Uint8Array(buf)), stored);
  }
  const [, saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const hash = await pbkdf2(password, fromHex(saltHex));
  return constantTimeEqual(hex(hash), hashHex);
}
