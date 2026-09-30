export const ageColors = {
  "0-4":   { solid: "bg-orange-500",  soft: "bg-orange-50",  text: "text-orange-600", ring: "ring-orange-300",  border: "border-orange-300"  },
  "5-9":   { solid: "bg-green-600",   soft: "bg-green-50",   text: "text-green-700",  ring: "ring-green-300",   border: "border-green-300"   },
  "10-12": { solid: "bg-blue-600",    soft: "bg-blue-50",    text: "text-blue-700",   ring: "ring-blue-300",    border: "border-blue-300"    },
  "13-19": { solid: "bg-pink-600",    soft: "bg-pink-50",    text: "text-pink-700",   ring: "ring-pink-300",    border: "border-pink-300"    },
} as const;

export const AGE_GROUPS = [
  { label: "Ages 0–4",   value: "0-4"   as const },
  { label: "Ages 5–9",   value: "5-9"   as const },
  { label: "Ages 10–12", value: "10-12" as const },
  { label: "Ages 13–19", value: "13-19" as const },
];

export const brand = {
  primary:  "purple-700",
  primaryDark: "purple-900",
  accent:   "yellow-400",
  radius:   "rounded-2xl",
};
