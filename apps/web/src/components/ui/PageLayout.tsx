"use client";
import { ReactNode } from "react";
import { LogoMark, Wordmark } from "@/components/brand/Logo";

/**
 * Simple header + content layout. The dashboards moved to components/shell/AppShell;
 * this stays for any page that wants a plain purple top bar.
 */
export function PageLayout({ header, children, footer }: { header?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-screen bg-ld-bg text-ld-text font-body flex flex-col">
      {header && (
        <header className="bg-ld-primary text-white shadow-lg sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 md:px-6 py-3">{header}</div>
        </header>
      )}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-4 md:py-6">{children}</main>
      {footer && <footer className="border-t border-ld-text/10 py-4 px-4 text-center text-xs text-[#6B5E85]">{footer}</footer>}
    </div>
  );
}

export function AppHeader({ title, subtitle, right }: { title?: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <LogoMark className="w-9 h-9 flex-shrink-0" />
        <div className="min-w-0">
          {title
            ? <h1 className="font-display font-semibold text-white text-lg leading-tight truncate">{title}</h1>
            : <Wordmark className="text-base !text-white" />}
          {subtitle && <p className="text-white/75 text-xs font-semibold truncate">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="flex-shrink-0">{right}</div>}
    </div>
  );
}
