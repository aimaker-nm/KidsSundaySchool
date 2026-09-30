import { ReactNode } from "react";

export type Tab<T extends string> = { id: T; label: string; icon?: ReactNode; badge?: number | string };

export function TabBar<T extends string>({ tabs, active, onChange }: { tabs: Tab<T>[]; active: T; onChange: (id: T) => void }) {
  return (
    <div className="flex gap-1 bg-white rounded-2xl p-1 shadow-sm border border-gray-100 overflow-x-auto">
      {tabs.map(t => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex-1 min-w-max px-4 py-2.5 rounded-xl text-sm font-black transition whitespace-nowrap flex items-center justify-center gap-2 ${active === t.id ? "bg-purple-700 text-white shadow" : "text-gray-500 hover:text-gray-800 hover:bg-purple-50"}`}
        >
          {t.icon && <span>{t.icon}</span>}
          {t.label}
          {t.badge != null && (
            <span className={`text-xs font-black px-1.5 py-0.5 rounded-full ${active === t.id ? "bg-white/20 text-white" : "bg-purple-100 text-purple-700"}`}>
              {t.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
