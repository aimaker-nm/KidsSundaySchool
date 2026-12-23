import { ReactNode } from "react";
import { ageColors } from "@/lib/theme";

type BadgeColor = "purple" | "green" | "orange" | "blue" | "pink" | "gray" | "red" | "new" | "warn" | "ok" | "soft";

const badgeColors: Record<BadgeColor, string> = {
  purple: "bg-ld-primary text-white",
  green:  "bg-ld-age-5-9-deep text-white",
  orange: "bg-ld-age-0-4-deep text-white",
  blue:   "bg-ld-age-10-12-deep text-white",
  pink:   "bg-ld-age-13-19-deep text-white",
  gray:   "bg-[#6B5E85] text-white",
  red:    "bg-red-600 text-white",
  new:    "bg-ld-accent text-ld-text",
  warn:   "bg-ld-age-0-4-soft text-[#9A4B00]",
  ok:     "bg-ld-age-5-9-soft text-[#256B2A]",
  soft:   "bg-ld-primary-soft text-ld-primary",
};

export function Badge({ children, color = "gray", className = "" }: { children: ReactNode; color?: BadgeColor; className?: string }) {
  return (
    <span className={`${badgeColors[color]} inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap leading-none ${className}`}>
      {children}
    </span>
  );
}

/** Solid age tint with white text; uses the `-deep` tint so small white text stays >= 4.5:1. */
export function AgeBadge({ value, className = "" }: { value?: string; className?: string }) {
  if (!value) return null;
  const c = ageColors[value as keyof typeof ageColors];
  return (
    <span className={`${c?.deep ?? "bg-[#6B5E85]"} text-white inline-flex items-center text-[11px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap leading-none ${className}`}>
      Ages {value}
    </span>
  );
}

/** Dark text on the soft tint, as in the layouts (higher contrast than tint-on-soft). */
const ageChipColors: Record<string, string> = {
  "0-4":   "bg-ld-age-0-4-soft text-[#B4480A]",
  "5-9":   "bg-ld-age-5-9-soft text-[#256B2A]",
  "10-12": "bg-ld-age-10-12-soft text-[#1B4FA0]",
  "13-19": "bg-ld-age-13-19-soft text-[#B0246C]",
};

export function AgeChip({ value, label, className = "", children }: { value?: string; label?: ReactNode; className?: string; children?: ReactNode }) {
  if (!value) return null;
  return (
    <span className={`${ageChipColors[value] ?? "bg-ld-primary-soft text-ld-primary"} inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap leading-none ${className}`}>
      {children ?? label ?? <>Ages {value}</>}
    </span>
  );
}

export const ageChipClass = (value?: string) => ageChipColors[value ?? ""] ?? "bg-ld-primary-soft text-ld-primary";
