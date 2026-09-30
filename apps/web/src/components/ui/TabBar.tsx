import { ReactNode } from "react";

export type Tab<T extends string> = { id: T; label: string; icon?: ReactNode; badge?: number | string };

/** Pill tab row (kept for callers that want an in-page switcher; the dashboard now uses AppShell). */
export function TabBar<T extends string>({ tabs, active, onChange }: { tabs: Tab<T>[]; active: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 bg-ld-primary-soft rounded-ld-sm p-1 overflow-x-auto">
      {tabs.map(t => {
        const on = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`flex-1 min-w-max px-4 py-2 rounded-[9px] text-[13px] font-display font-semibold transition whitespace-nowrap flex items-center justify-center gap-2
              focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
              ${on ? "bg-ld-primary text-white shadow" : "text-ld-primary hover:bg-white/60"}`}
          >
            {t.icon && <span>{t.icon}</span>}
            {t.label}
            {t.badge != null && (
              <span className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded-full ${on ? "bg-ld-accent text-ld-text" : "bg-white text-ld-primary"}`}>
                {t.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
