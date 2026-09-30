import { ReactNode } from "react";

export function Card({ children, className = "", padding = true }: { children: ReactNode; className?: string; padding?: boolean }) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${padding ? "p-5 md:p-6" : ""} ${className}`}>
      {children}
    </div>
  );
}
