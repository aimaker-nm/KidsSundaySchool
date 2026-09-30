import { ReactNode } from "react";
import { IconClose, IconTick, IconWarn } from "@/components/icons";

type Kind = "ok" | "err" | "warn" | "info";

const styles: Record<Kind, { box: string; icon: ReactNode }> = {
  ok:   { box: "bg-ld-age-5-9-soft border-[#BFE3C2] text-[#1F5A24]",   icon: <IconTick className="w-4 h-4" /> },
  err:  { box: "bg-red-50 border-red-200 text-red-800",                icon: <IconWarn className="w-4 h-4" /> },
  warn: { box: "bg-[#FFF3C4] border-[#F1D45C] text-[#5C3A00]",          icon: <IconWarn className="w-4 h-4" /> },
  info: { box: "bg-ld-age-10-12-soft border-[#BFD4F5] text-[#1B4FA0]", icon: null },
};

/** Inline toast / banner. Pass `onClose` to render a dismiss button. */
export function Notice({ kind = "info", children, onClose, className = "", role }: {
  kind?: Kind; children: ReactNode; onClose?: () => void; className?: string; role?: "status" | "alert";
}) {
  const s = styles[kind];
  return (
    <div role={role ?? (kind === "err" ? "alert" : "status")} className={`flex items-start gap-3 rounded-[14px] border px-4 py-3 text-sm font-semibold ${s.box} ${className}`}>
      {s.icon && <span className="mt-0.5 flex-none">{s.icon}</span>}
      <div className="flex-1 min-w-0">{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="-mr-1 -mt-0.5 w-7 h-7 rounded-lg grid place-items-center opacity-70 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-current">
          <IconClose className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

/** Small inline field / form message (replaces the old red/green <p> lines). */
export function FormMessage({ kind, children }: { kind: "ok" | "err"; children: ReactNode }) {
  return <p role={kind === "err" ? "alert" : "status"} className={`text-sm font-semibold ${kind === "err" ? "text-red-600" : "text-[#256B2A]"}`}>{children}</p>;
}
