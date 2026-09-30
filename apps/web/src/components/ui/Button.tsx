import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:   "bg-purple-700 hover:bg-purple-800 text-white shadow-md",
  secondary: "bg-white hover:bg-gray-50 text-purple-700 border-2 border-purple-200",
  danger:    "bg-red-600 hover:bg-red-700 text-white shadow-md",
  ghost:     "bg-transparent hover:bg-purple-50 text-purple-700",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
};

export function Button({
  variant = "primary", size = "md", loading, children, className = "", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean; children: ReactNode }) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`${variants[variant]} ${sizes[size]} font-bold rounded-xl transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {loading ? "…" : children}
    </button>
  );
}
