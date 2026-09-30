import { ReactNode } from "react";

export function Card({ children, className = "", padding = true, flat = false, as: Tag = "div" }: {
  children: ReactNode; className?: string; padding?: boolean; flat?: boolean; as?: "div" | "section" | "article";
}) {
  return (
    <Tag className={`bg-ld-surface rounded-ld ${flat ? "border border-ld-text/10" : "shadow-ld"} ${padding ? "p-4 md:p-5" : ""} ${className}`}>
      {children}
    </Tag>
  );
}

/** Section heading inside a card. */
export function CardTitle({ children, className = "", right }: { children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <h3 className="font-display font-semibold text-[17px] leading-tight text-ld-text flex-1 min-w-0">{children}</h3>
      {right}
    </div>
  );
}
