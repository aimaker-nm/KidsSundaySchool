/**
 * Brand tokens — direction A "Sunrise Storybook" (design/brand-options.html, .theme-A).
 * Brand name is "The Growing Disciples"; "Little Disciples" is only the curriculum book title.
 */
import type { AgeGroup } from "@kss/types";

export const BRAND_NAME = "The Growing Disciples";
export const CURRICULUM_NAME = "Little Disciples";

/** Where the shared brand SVGs live (relative to apps/video). scripts/sync-brand.ts copies them into public/brand. */
export const BRAND_DIR = "../web/public/brand";

export const colors = {
  primary: "#5B2C9F",
  primaryDark: "#3E1B72",
  primarySoft: "#EFE7F8",
  secondary: "#F58A1F",
  accent: "#FFD23F",
  bg: "#FFF8EA",
  text: "#2A1A4A",
  surface: "#ffffff",
  heroEnd: "#F06A2B",
  lilac: "#C9B6E6",
} as const;

export const heroGradient = `linear-gradient(135deg, ${colors.accent} 0%, ${colors.secondary} 55%, ${colors.heroEnd} 100%)`;

export const fonts = {
  display: "Fredoka",
  body: "Nunito",
} as const;

export interface AgeTheme {
  label: string;
  tint: string;
  soft: string;
  /** Mascot file name (under BRAND_DIR) and display name. */
  mascotFile: string;
  mascotName: string;
  /** Multiplier applied to base font sizes. */
  textScale: number;
  /** Reading speed used when there is no narration. */
  wordsPerMinute: number;
  /** Minimum seconds a scene stays on screen. */
  minSceneSeconds: number;
  /** Extra seconds appended after the narration/reading time. */
  sceneTailSeconds: number;
}

export const ageThemes: Record<AgeGroup, AgeTheme> = {
  "0-4": {
    label: "Ages 0–4",
    tint: "#F97316",
    soft: "#FFEBDD",
    mascotFile: "pip.svg",
    mascotName: "Pip",
    textScale: 1.22,
    wordsPerMinute: 95,
    minSceneSeconds: 5,
    sceneTailSeconds: 1.6,
  },
  "5-9": {
    label: "Ages 5–9",
    tint: "#4CAF50",
    soft: "#E3F4E4",
    mascotFile: "zuri.svg",
    mascotName: "Zuri",
    textScale: 1.05,
    wordsPerMinute: 125,
    minSceneSeconds: 4,
    sceneTailSeconds: 1.2,
  },
  "10-12": {
    label: "Ages 10–12",
    tint: "#2F80ED",
    soft: "#E1ECFC",
    mascotFile: "theo.svg",
    mascotName: "Theo",
    textScale: 0.95,
    wordsPerMinute: 150,
    minSceneSeconds: 3.5,
    sceneTailSeconds: 1,
  },
  "13-19": {
    label: "Ages 13–19",
    tint: "#E84393",
    soft: "#FBE1EE",
    mascotFile: "nia.svg",
    mascotName: "Nia",
    textScale: 0.88,
    wordsPerMinute: 170,
    minSceneSeconds: 3,
    sceneTailSeconds: 0.8,
  },
};

export const AGE_GROUPS: AgeGroup[] = ["0-4", "5-9", "10-12", "13-19"];

export function isAgeGroup(v: string): v is AgeGroup {
  return (AGE_GROUPS as string[]).includes(v);
}
