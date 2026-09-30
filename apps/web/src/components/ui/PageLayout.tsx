"use client";
import { ReactNode } from "react";

export function PageLayout({ header, children, footer }: { header?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {header && (
        <header className="bg-purple-900 shadow-lg sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 md:px-6 py-3">{header}</div>
        </header>
      )}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-4 md:py-6">{children}</main>
      {footer && <footer className="border-t border-gray-200 py-4 px-4 text-center text-xs text-gray-500">{footer}</footer>}
    </div>
  );
}

export function AppHeader({ title, subtitle, right }: { title?: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <img src="/logo.png?v=5" alt="The Growing Disciples" className="h-9 md:h-11 w-auto object-contain flex-shrink-0" />
        {(title || subtitle) && (
          <div className="min-w-0">
            {title && <h1 className="text-white font-black text-lg md:text-xl leading-tight truncate">{title}</h1>}
            {subtitle && <p className="text-purple-200 text-xs font-semibold truncate">{subtitle}</p>}
          </div>
        )}
      </div>
      {right && <div className="flex-shrink-0">{right}</div>}
    </div>
  );
}
