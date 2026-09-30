"use client";
import { IconTick } from "@/components/icons";

/** Tap-to-toggle roster used by both the admin and teacher attendance screens. */
export function AttendanceList({ students, attended, onToggle }: {
  students: { id: string; name: string }[]; attended: Set<string>; onToggle: (id: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      {students.map(s => {
        const on = attended.has(s.id);
        return (
          <button
            key={s.id}
            type="button"
            role="switch"
            aria-checked={on}
            onClick={() => onToggle(s.id)}
            className={`w-full flex items-center justify-between gap-3 p-3 rounded-ld-sm border-2 transition text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
              ${on ? "bg-ld-age-5-9-soft border-ld-age-5-9" : "bg-white border-[#E6DFF0] hover:border-[#C9BEDB]"}`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className={`w-6 h-6 rounded-full grid place-items-center text-white flex-none ${on ? "bg-ld-age-5-9" : "bg-[#D9D2E6]"}`}>
                {on && <IconTick className="w-3.5 h-3.5" />}
              </span>
              <span className={`font-bold truncate ${on ? "text-[#1F5A24]" : "text-ld-text"}`}>{s.name}</span>
            </span>
            <span className={`text-[11px] font-extrabold tracking-[.06em] flex-none ${on ? "text-[#256B2A]" : "text-[#9C92B0]"}`}>{on ? "PRESENT" : "TAP TO MARK"}</span>
          </button>
        );
      })}
    </div>
  );
}
