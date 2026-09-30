"use client";
import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { IconMore } from "@/components/icons";

export type MenuItem = { label: ReactNode; onSelect: () => void; danger?: boolean; icon?: ReactNode };

/** Small "⋯" action menu for table rows and cards. Closes on outside click and Escape. */
export function RowMenu({ items, label = "More actions", align = "right" }: { items: MenuItem[]; label?: string; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(o => !o)}
        className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] text-[#6B5E85] hover:bg-ld-primary-soft hover:text-ld-primary transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50"
      >
        <IconMore className="w-5 h-5" />
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          className={`absolute z-20 mt-1 min-w-[160px] bg-white rounded-ld-sm shadow-ld border border-ld-text/10 p-1 ${align === "right" ? "right-0" : "left-0"}`}
        >
          {items.map((it, i) => (
            <button
              key={i}
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); it.onSelect(); }}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-[9px] text-sm font-bold text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
                ${it.danger ? "text-red-700 hover:bg-red-50" : "text-ld-text hover:bg-ld-primary-soft hover:text-ld-primary"}`}
            >
              {it.icon && <span className="w-4 h-4 [&>svg]:w-full [&>svg]:h-full">{it.icon}</span>}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
