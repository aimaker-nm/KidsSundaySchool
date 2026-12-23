export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const AGE_GROUPS = ["0-4", "5-9", "10-12", "13-19"] as const;

export const isEmail = (v: unknown): v is string => typeof v === "string" && EMAIL_RE.test(v.trim());
export const isAgeGroup = (v: unknown): v is string => typeof v === "string" && (AGE_GROUPS as readonly string[]).includes(v);
/** Non-empty after trimming. */
export const filled = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
