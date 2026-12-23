import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "soft" | "accent" | "success" | "dark";
type Size = "sm" | "md" | "lg";

/* "Storybook" buttons: Fredoka, hard bottom shadow on the filled variants (brand kit). */
const variants: Record<Variant, string> = {
  primary:   "bg-ld-primary text-white shadow-ld-btn hover:bg-ld-primary-dark active:translate-y-[2px] active:shadow-none",
  secondary: "bg-white text-ld-primary border-2 border-ld-primary hover:bg-ld-primary-soft",
  soft:      "bg-ld-primary-soft text-ld-primary hover:bg-[#E3D7F3]",
  accent:    "bg-ld-accent text-ld-text shadow-[0_4px_0_#D9A900] hover:bg-[#FFC81A] active:translate-y-[2px] active:shadow-none",
  success:   "bg-ld-age-5-9-deep text-white shadow-[0_4px_0_#1F5A24] hover:bg-[#256B2A] active:translate-y-[2px] active:shadow-none",
  dark:      "bg-ld-text text-white hover:bg-[#3E2A66]",
  danger:    "bg-red-600 text-white hover:bg-red-700",
  ghost:     "bg-transparent text-ld-primary hover:bg-ld-primary-soft",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-[13px] gap-1.5",
  md: "px-4 py-2.5 text-sm gap-2",
  lg: "px-6 py-3 text-base gap-2",
};

export function Button({
  variant = "primary", size = "md", loading, children, className = "", type = "button", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean; children: ReactNode }) {
  return (
    <button
      type={type}
      {...props}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center whitespace-nowrap font-display font-semibold tracking-[.01em] rounded-ld-sm transition
        focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ld-bg
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0
        ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading ? "…" : children}
    </button>
  );
}

/** Square icon-only button for table rows and card corners. */
export function IconButton({ label, children, tone = "primary", className = "", type = "button", ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: "primary" | "danger" | "muted"; children: ReactNode }) {
  const tones = {
    primary: "text-ld-primary hover:bg-ld-primary-soft",
    danger:  "text-red-600 hover:bg-red-50",
    muted:   "text-[#6B5E85] hover:bg-ld-primary-soft hover:text-ld-primary",
  };
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      {...props}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-[10px] transition ${tones[tone]}
        focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
}
