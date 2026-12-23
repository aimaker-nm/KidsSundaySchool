import { ReactNode } from "react";
import { Mascot } from "@/components/brand/Mascot";

/** Sunrise hero band: brand gradient with faint conic rays. Children sit above the rays. */
export function Sunburst({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-ld-hero text-ld-text ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -inset-[40%] pointer-events-none"
        style={{ background: "repeating-conic-gradient(from 0deg at 72% 38%, rgba(255,255,255,.22) 0 5deg, transparent 5deg 12deg)" }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}

/** The four mascots standing on the green hill (bottom edge of the hero). Phone widths leave room at 390px so none are clipped. */
export function MascotHill({ size = "lg", className = "" }: { size?: "lg" | "sm"; className?: string }) {
  const w = size === "lg"
    ? ["w-[74px] sm:w-[120px]", "w-[86px] sm:w-[140px]", "w-[86px] sm:w-[140px]", "w-[80px] sm:w-[130px]"]
    : ["w-[64px] sm:w-[80px]", "w-[76px] sm:w-[94px]", "w-[76px] sm:w-[94px]", "w-[70px] sm:w-[88px]"];
  return (
    <div className={className}>
      <div className="flex items-end justify-around gap-1 px-3 sm:px-5 [&>img]:min-w-0 [&>img]:shrink">
        <Mascot age="0-4"   className={w[0]} />
        <Mascot age="5-9"   className={w[1]} />
        <Mascot age="10-12" className={w[2]} />
        <Mascot age="13-19" className={w[3]} />
      </div>
      <div aria-hidden="true" className="h-7 -mt-2 bg-ld-age-5-9" style={{ borderRadius: "50% 50% 0 0 / 100% 100% 0 0" }} />
    </div>
  );
}

export const ageBadgeSolid: { label: string; cls: string }[] = [
  { label: "Ages 0–4",   cls: "bg-ld-age-0-4-deep" },
  { label: "Ages 5–9",   cls: "bg-ld-age-5-9-deep" },
  { label: "Ages 10–12", cls: "bg-ld-age-10-12-deep" },
  { label: "Ages 13–19", cls: "bg-ld-age-13-19-deep" },
];

export function AgeBadgeRow({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {ageBadgeSolid.map(g => (
        <span key={g.label} className={`${g.cls} text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap`}>{g.label}</span>
      ))}
    </div>
  );
}

/** TEACH · ENGAGE · EQUIP · IMPACT strip on the accent yellow. */
export function ValuesStrip({ compact = false }: { compact?: boolean }) {
  const words = [
    { w: "TEACH",  c: "text-ld-age-0-4" },
    { w: "ENGAGE", c: "text-[#256B2A]" },
    { w: "EQUIP",  c: "text-[#1B4FA0]" },
    { w: "IMPACT", c: "text-[#B0246C]" },
  ];
  return (
    <div className={`bg-ld-accent text-center px-4 ${compact ? "py-4" : "py-5 md:py-6"}`}>
      <div className={`font-display font-bold tracking-[.04em] flex justify-center items-center flex-wrap gap-x-2.5 md:gap-x-3 ${compact ? "text-lg" : "text-xl md:text-2xl"}`}>
        {words.map((x, i) => (
          <span key={x.w} className="contents">
            {i > 0 && <span aria-hidden="true" className="opacity-40">•</span>}
            <span className={x.c}>{x.w}</span>
          </span>
        ))}
      </div>
      {!compact && (
        <>
          <p className="text-xs font-extrabold tracking-[.1em] mt-1.5 text-[#8A6A00]">PHILIPPIANS 4:13 · PROVERBS 22:6 · MATTHEW 28:19</p>
          <p className="text-[13px] font-bold mt-0.5 text-ld-text">Helping children know Jesus, love His Word, and live as His disciples.</p>
        </>
      )}
    </div>
  );
}
