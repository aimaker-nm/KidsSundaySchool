import { ageColors, ageMascots } from "@/lib/theme";

/**
 * Per-age-group UI tokens for the lesson pages and the child home
 * (design/brand-kit.md, "Age tints"). Every class name is a literal so Tailwind
 * can see it; `ink` is the darker text colour used for eyebrows sitting on the
 * soft tint (the tint itself is never used for text on white).
 */

export type AgeKey = keyof typeof ageColors;

const INK: Record<AgeKey, string> = {
  "0-4":   "#B4480A",
  "5-9":   "#256B2A",
  "10-12": "#1B4FA0",
  "13-19": "#B0246C",
};

const BORDER: Record<AgeKey, string> = {
  "0-4":   "border-ld-age-0-4",
  "5-9":   "border-ld-age-5-9",
  "10-12": "border-ld-age-10-12",
  "13-19": "border-ld-age-13-19",
};

const BORDER_T: Record<AgeKey, string> = {
  "0-4":   "border-t-ld-age-0-4",
  "5-9":   "border-t-ld-age-5-9",
  "10-12": "border-t-ld-age-10-12",
  "13-19": "border-t-ld-age-13-19",
};

export function isAgeKey(age: string): age is AgeKey {
  return Object.prototype.hasOwnProperty.call(INK, age);
}

export function ageUi(age: string) {
  const key: AgeKey = isAgeKey(age) ? age : "5-9";
  const c = ageColors[key];
  return {
    key,
    /** "5–9" (en dash) for display. */
    label: key.replace("-", "–"),
    solid: c.solid,
    /** Darker tint for solid fills behind white text (>= 4.5:1). */
    deep: c.deep,
    soft: c.soft,
    text: c.text,
    border: BORDER[key],
    borderT: BORDER_T[key],
    ink: INK[key],
    mascot: ageMascots[key],
    /** Palette for the data-driven <Workbook variant="card"> renderer. */
    workbookPalette: { bg: c.solid, light: c.soft, text: c.text, border: BORDER[key] },
  };
}

export type AgeUi = ReturnType<typeof ageUi>;
