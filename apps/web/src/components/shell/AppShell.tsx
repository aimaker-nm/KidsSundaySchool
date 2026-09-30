"use client";
import { ReactNode, useEffect, useState } from "react";
import { LogoLockup, LogoMark } from "@/components/brand/Logo";
import { IconClose, IconMore } from "@/components/icons";

export type NavItem<T extends string> = { id: T; label: string; icon: ReactNode; badge?: number };

export function initialsOf(name?: string | null, fallback = "?"): string {
  const s = (name ?? "").trim();
  if (!s) return fallback;
  const parts = s.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase() || fallback;
}

/**
 * Dashboard shell: 232px purple sidebar on >=1024px, a compact purple header plus a
 * five-slot bottom tab bar below that. The fifth slot ("More") opens a sheet with the
 * remaining sections and Sign out. Sections are buttons (state, not routes).
 */
export function AppShell<T extends string>({
  nav, active, onNavigate, church, role, userName, userEmail, onSignOut, mobileSubtitle, children,
}: {
  nav: NavItem<T>[];
  active: T;
  onNavigate: (id: T) => void;
  church?: string | null;
  role: string;
  userName?: string | null;
  userEmail?: string | null;
  onSignOut: () => void;
  mobileSubtitle?: ReactNode;
  children: ReactNode;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const primary = nav.slice(0, 4);
  const rest = nav.slice(4);
  const activeItem = nav.find(n => n.id === active) ?? nav[0];
  const moreActive = rest.some(n => n.id === active);
  const displayName = userName || userEmail || "Signed in";
  const initials = initialsOf(userName || userEmail?.split("@")[0], "TG");

  useEffect(() => { setMoreOpen(false); }, [active]);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  function go(id: T) { onNavigate(id); setMoreOpen(false); }

  return (
    <div className="min-h-screen bg-ld-bg text-ld-text font-body lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      {/* ── Sidebar (desktop) ── */}
      <aside className="hidden lg:flex lg:flex-col sticky top-0 h-screen bg-ld-primary text-white px-3.5 py-4">
        <div className="px-1.5 pb-4">
          <LogoLockup variant="white" className="h-[52px] w-auto -ml-1" />
          <div className="text-[11px] font-bold text-white/75 mt-1.5 truncate pl-0.5" title={church ?? undefined}>
            {church ? `${church} · ${role}` : role}
          </div>
        </div>
        <nav aria-label="Sections" className="flex flex-col gap-1">
          {nav.map(item => {
            const on = item.id === active;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-ld-sm text-sm font-bold text-left transition
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-accent
                  ${on ? "bg-white/[.16] text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
              >
                <span className="w-[18px] h-[18px] flex-none [&>svg]:w-full [&>svg]:h-full">{item.icon}</span>
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge != null && item.badge > 0 && (
                  <span className={`text-[11px] font-extrabold px-2 py-px rounded-full ${on ? "bg-ld-accent text-ld-text" : "bg-white/20 text-white"}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto pt-4 border-t border-white/15">
          <div className="flex items-center gap-2.5 px-1">
            <span aria-hidden="true" className="w-8 h-8 rounded-full bg-ld-accent text-ld-text grid place-items-center text-xs font-extrabold flex-none">{initials}</span>
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-extrabold truncate" title={displayName}>{displayName}</div>
              <button
                type="button"
                onClick={onSignOut}
                className="text-white/75 hover:text-white hover:underline font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-accent rounded"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Content column ── */}
      <div className="min-w-0 flex flex-col min-h-screen">
        <header className="lg:hidden sticky top-0 z-30 bg-ld-primary text-white shadow-md">
          <div className="flex items-center gap-2.5 px-4 py-2.5">
            <LogoMark className="w-8 h-8 flex-none" />
            <div className="min-w-0 flex-1">
              <div className="font-display font-semibold text-[15px] leading-tight truncate">{activeItem?.label}</div>
              <div className="text-[11px] text-white/80 font-semibold truncate">
                {mobileSubtitle ?? (church ? `${church} · ${role}` : role)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label="Account and more sections"
              className="w-8 h-8 rounded-full bg-ld-accent text-ld-text grid place-items-center text-[11px] font-extrabold flex-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {initials}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 pt-4 pb-24 lg:px-7 lg:pt-6 lg:pb-8">
          {children}
        </main>

        {/* ── Bottom tab bar (phone / tablet) ── */}
        <nav
          aria-label="Sections"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-ld-text/10 flex px-1.5 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))]"
        >
          {primary.map(item => {
            const on = item.id === active;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                aria-current={on ? "page" : undefined}
                className={`flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1 rounded-lg text-[10px] font-extrabold transition
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
                  ${on ? "text-ld-primary" : "text-[#8C81A3] hover:text-ld-primary"}`}
              >
                <span className="relative w-[22px] h-[22px] [&>svg]:w-full [&>svg]:h-full">
                  {item.icon}
                  {item.badge != null && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-ld-accent text-ld-text text-[9px] font-extrabold grid place-items-center">{item.badge}</span>
                  )}
                </span>
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            aria-current={moreActive ? "page" : undefined}
            className={`flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1 rounded-lg text-[10px] font-extrabold transition
              focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
              ${moreActive ? "text-ld-primary" : "text-[#8C81A3] hover:text-ld-primary"}`}
          >
            <IconMore className="w-[22px] h-[22px]" />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* ── "More" sheet ── */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-ld-text/55 flex items-end" onClick={() => setMoreOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More sections"
            className="w-full bg-white rounded-t-ld p-4 pb-[max(16px,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-3">
              <span aria-hidden="true" className="w-9 h-9 rounded-full bg-ld-accent text-ld-text grid place-items-center text-xs font-extrabold flex-none">{initials}</span>
              <div className="min-w-0 flex-1">
                <div className="font-extrabold text-sm truncate">{displayName}</div>
                <div className="text-xs text-[#6B5E85] font-semibold truncate">{church ? `${church} · ${role}` : role}</div>
              </div>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close" className="w-9 h-9 rounded-[10px] grid place-items-center text-[#6B5E85] hover:bg-ld-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">
                <IconClose className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {rest.map(item => {
                const on = item.id === active;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    aria-current={on ? "page" : undefined}
                    className={`flex items-center gap-3 px-3 py-3 rounded-ld-sm text-sm font-bold text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
                      ${on ? "bg-ld-primary-soft text-ld-primary" : "text-ld-text hover:bg-ld-bg"}`}
                  >
                    <span className="w-5 h-5 [&>svg]:w-full [&>svg]:h-full">{item.icon}</span>
                    <span className="flex-1">{item.label}</span>
                    {item.badge != null && item.badge > 0 && <span className="text-[11px] font-extrabold px-2 py-px rounded-full bg-ld-primary-soft text-ld-primary">{item.badge}</span>}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center gap-3 px-3 py-3 rounded-ld-sm text-sm font-bold text-left text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300 mt-1 border-t border-ld-text/10"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
