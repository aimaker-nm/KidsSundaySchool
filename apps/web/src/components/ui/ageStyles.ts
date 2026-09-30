/**
 * Literal Tailwind class names per age group (Tailwind only generates classes it can
 * see in source, so these cannot be built from strings at runtime).
 */
export const ageBorderTop: Record<string, string> = {
  "0-4":   "border-t-ld-age-0-4",
  "5-9":   "border-t-ld-age-5-9",
  "10-12": "border-t-ld-age-10-12",
  "13-19": "border-t-ld-age-13-19",
};

export const ageBorderLeft: Record<string, string> = {
  "0-4":   "border-l-ld-age-0-4",
  "5-9":   "border-l-ld-age-5-9",
  "10-12": "border-l-ld-age-10-12",
  "13-19": "border-l-ld-age-13-19",
};

export type StatTone = "0-4" | "5-9" | "10-12" | "13-19" | "accent" | "purple";

export function statToneFor(age?: string | null): StatTone {
  return age === "0-4" || age === "5-9" || age === "10-12" || age === "13-19" ? age : "purple";
}
