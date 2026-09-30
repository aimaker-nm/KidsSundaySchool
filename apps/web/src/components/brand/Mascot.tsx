import { ageMascots } from "@/lib/theme";

export type AgeGroup = keyof typeof ageMascots;

export const AGE_GROUP_IDS = Object.keys(ageMascots) as AgeGroup[];

export function isAgeGroup(v: unknown): v is AgeGroup {
  return typeof v === "string" && v in ageMascots;
}

/** One of Pip / Zuri / Theo / Nia, picked by age group. Falls back to Zuri (5–9). */
export function Mascot({ age, className = "w-24", alt, decorative = false }: {
  age?: string | null; className?: string; alt?: string; decorative?: boolean;
}) {
  const key: AgeGroup = isAgeGroup(age) ? age : "5-9";
  const m = ageMascots[key];
  return (
    <img
      src={m.src}
      alt={decorative ? "" : (alt ?? `${m.name}, mascot for ages ${key}`)}
      className={`block h-auto select-none ${className}`}
      draggable={false}
    />
  );
}

export function mascotName(age?: string | null): string {
  return ageMascots[isAgeGroup(age) ? age : "5-9"].name;
}
