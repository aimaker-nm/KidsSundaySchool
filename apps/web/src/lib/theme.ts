/**
 * Brand tokens for The Growing Disciples (direction A "Sunrise Storybook").
 * Class names below map to the `ld` palette in tailwind.config.ts; the raw hex
 * values live in src/app/globals.css as --ld-* variables and in design/brand-kit.md.
 */

/** `solid` is the bright tint (bars, borders, accents); `deep` is the darker fill for white text (>= 4.5:1). */
export const ageColors = {
  "0-4":   { solid: "bg-ld-age-0-4",   deep: "bg-ld-age-0-4-deep", soft: "bg-ld-age-0-4-soft",   text: "text-ld-age-0-4",   ring: "ring-ld-age-0-4/40",   border: "border-ld-age-0-4/40"   },
  "5-9":   { solid: "bg-ld-age-5-9",   deep: "bg-ld-age-5-9-deep", soft: "bg-ld-age-5-9-soft",   text: "text-ld-age-5-9",   ring: "ring-ld-age-5-9/40",   border: "border-ld-age-5-9/40"   },
  "10-12": { solid: "bg-ld-age-10-12", deep: "bg-ld-age-10-12-deep", soft: "bg-ld-age-10-12-soft", text: "text-ld-age-10-12", ring: "ring-ld-age-10-12/40", border: "border-ld-age-10-12/40" },
  "13-19": { solid: "bg-ld-age-13-19", deep: "bg-ld-age-13-19-deep", soft: "bg-ld-age-13-19-soft", text: "text-ld-age-13-19", ring: "ring-ld-age-13-19/40", border: "border-ld-age-13-19/40" },
} as const;

/** Raw hex values for the age tints, for inline styles, SVG fills and charts. */
export const ageHex = {
  "0-4":   { tint: "#F97316", deep: "#C2410C", soft: "#FFEBDD" },
  "5-9":   { tint: "#4CAF50", deep: "#2E7D32", soft: "#E3F4E4" },
  "10-12": { tint: "#2F80ED", deep: "#1E66D0", soft: "#E1ECFC" },
  "13-19": { tint: "#E84393", deep: "#C42A78", soft: "#FBE1EE" },
} as const;

/** Mascot per age group; files live in public/brand/. */
export const ageMascots = {
  "0-4":   { name: "Pip",  src: "/brand/pip.svg"  },
  "5-9":   { name: "Zuri", src: "/brand/zuri.svg" },
  "10-12": { name: "Theo", src: "/brand/theo.svg" },
  "13-19": { name: "Nia",  src: "/brand/nia.svg"  },
} as const;

export const AGE_GROUPS = [
  { label: "Ages 0–4",   value: "0-4"   as const },
  { label: "Ages 5–9",   value: "5-9"   as const },
  { label: "Ages 10–12", value: "10-12" as const },
  { label: "Ages 13–19", value: "13-19" as const },
];

export const brand = {
  name:        "The Growing Disciples",
  primary:     "ld-primary",
  primaryDark: "ld-primary-dark",
  accent:      "ld-accent",
  radius:      "rounded-ld",
  logo: {
    mark:   "/brand/logo-mark.svg",
    lockup: "/brand/logo-lockup.svg",
    mono:   "/brand/logo-lockup-mono.svg",
    white:  "/brand/logo-lockup-white.svg",
  },
};
