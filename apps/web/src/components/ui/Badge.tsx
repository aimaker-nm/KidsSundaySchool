import { ReactNode } from "react";
import { ageColors } from "@/lib/theme";

export function Badge({ children, color = "gray" }: { children: ReactNode; color?: "purple" | "green" | "orange" | "blue" | "pink" | "gray" | "red" }) {
  const colors = {
    purple: "bg-purple-500 text-white",
    green:  "bg-green-600 text-white",
    orange: "bg-orange-500 text-white",
    blue:   "bg-blue-600 text-white",
    pink:   "bg-pink-600 text-white",
    gray:   "bg-gray-400 text-white",
    red:    "bg-red-500 text-white",
  };
  return <span className={`${colors[color]} text-xs font-black px-2.5 py-1 rounded-full whitespace-nowrap`}>{children}</span>;
}

export function AgeBadge({ value }: { value?: string }) {
  if (!value) return null;
  const c = ageColors[value as keyof typeof ageColors];
  return <span className={`${c?.solid ?? "bg-gray-400"} text-white text-xs font-black px-2.5 py-1 rounded-full whitespace-nowrap`}>Ages {value}</span>;
}
