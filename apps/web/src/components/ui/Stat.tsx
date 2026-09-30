import { ReactNode } from "react";

type Tone = "0-4" | "5-9" | "10-12" | "13-19" | "accent" | "purple";

const tones: Record<Tone, string> = {
  "0-4":   "bg-ld-age-0-4-soft text-ld-age-0-4",
  "5-9":   "bg-ld-age-5-9-soft text-ld-age-5-9",
  "10-12": "bg-ld-age-10-12-soft text-ld-age-10-12",
  "13-19": "bg-ld-age-13-19-soft text-ld-age-13-19",
  accent:  "bg-[#FFF3C4] text-[#9A4B00]",
  purple:  "bg-ld-primary-soft text-ld-primary",
};

/** Number tile for the overview. `highlight` outlines it in the accent yellow. */
export function StatCard({ icon, value, label, suffix, tone = "purple", highlight = false, onClick }: {
  icon: ReactNode; value: ReactNode; label: string; suffix?: ReactNode; tone?: Tone; highlight?: boolean; onClick?: () => void;
}) {
  const inner = (
    <>
      <span className={`w-9 h-9 rounded-ld-sm grid place-items-center mb-1 ${tones[tone]} [&>svg]:w-[18px] [&>svg]:h-[18px]`}>{icon}</span>
      <span className="font-display font-bold text-[30px] leading-none text-ld-text">
        {value}
        {suffix && <span className="font-body font-bold text-sm text-[#6B5E85]"> {suffix}</span>}
      </span>
      <span className="text-[11px] font-extrabold uppercase tracking-[.08em] text-[#6B5E85]">{label}</span>
    </>
  );
  const base = `bg-ld-surface rounded-ld shadow-ld p-4 flex flex-col gap-1 text-left ${highlight ? "border-2 border-ld-accent" : "border-2 border-transparent"}`;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${base} transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50`}>
        {inner}
      </button>
    );
  }
  return <div className={base}>{inner}</div>;
}
