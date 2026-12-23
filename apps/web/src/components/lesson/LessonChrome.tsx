"use client";
import type { ReactNode } from "react";
import { ageUi } from "./ageUi";
import { Icon } from "./Icon";

/**
 * Shared chrome for the lesson page and its /teaching, /video and /workbook sub-pages
 * (design/layouts.html, screen 3): sticky purple header with jump chips, soft age-tint
 * hero band, section bars, content cards and the footer band.
 */

export type SectionId = "teaching" | "video" | "workbook";
export const SECTION_IDS: readonly SectionId[] = ["teaching", "video", "workbook"];

const MUTED = "text-[#6B5E85]";

/* ── header ── */

export function LessonHeader({
  weekId, title, age, className, hasSong, active, hrefFor, onBack, printHref, onPrint,
}: {
  weekId: string | number;
  title: string;
  age: string;
  /** Class name when known (child mode); omitted otherwise. */
  className?: string | null;
  hasSong: boolean;
  active: SectionId | null;
  /** Where a jump chip points: "#teaching" on the lesson page, the lesson page + hash on sub-pages. */
  hrefFor: (id: SectionId) => string;
  onBack: () => void;
  /** Print button: a link (opens the printable workbook) or a handler (window.print). Neither = hidden. */
  printHref?: string | null;
  onPrint?: (() => void) | null;
}) {
  const A = ageUi(age);
  const sections: { id: SectionId; n: number; label: string; short: string }[] = [
    { id: "teaching", n: 1, label: "Teaching", short: "Teach" },
    { id: "video",    n: 2, label: hasSong ? "Song & Video" : "Video", short: "Video" },
    { id: "workbook", n: 3, label: "Workbook", short: "Workbook" },
  ];
  const chip = (s: typeof sections[number], mobile: boolean) => (
    <a key={s.id} href={hrefFor(s.id)} aria-current={active === s.id ? "location" : undefined}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition ${
        active === s.id ? "bg-white text-ld-primary" : "bg-white/[.18] text-white hover:bg-white/30"
      } ${mobile ? "flex-1" : ""}`}>
      <span>{s.n}</span><span>{mobile ? s.short : s.label}</span>
    </a>
  );
  const printCls = "inline-flex items-center gap-1.5 bg-ld-accent text-ld-text font-display font-semibold text-xs px-3 py-1.5 rounded-ld-sm shadow-[0_3px_0_#D9A900] hover:brightness-105 active:translate-y-px active:shadow-none whitespace-nowrap flex-shrink-0";

  return (
    <header className="no-print sticky top-0 z-30 bg-ld-primary text-white shadow-[0_6px_20px_rgba(42,26,74,.25)]">
      <div className="mx-auto max-w-6xl px-3 sm:px-4 md:px-7 py-2 md:py-2.5 flex items-center gap-2 md:gap-3.5">
        <button type="button" onClick={onBack} aria-label="Back"
          className="inline-flex items-center gap-1 rounded-full bg-white/[.18] hover:bg-white/30 px-2.5 py-1.5 text-xs font-extrabold flex-shrink-0 transition">
          <Icon name="back" className="w-3.5 h-3.5" /><span className="hidden sm:inline">Back</span>
        </button>
        <img src="/brand/logo-mark.svg" alt="" className="w-[30px] h-[30px] hidden sm:block flex-shrink-0" />
        <div className="flex-1 min-w-0 sm:flex sm:items-baseline sm:gap-1.5">
          <span className="block text-[10px] sm:text-xs font-extrabold tracking-[.06em] opacity-75 flex-shrink-0">WEEK {weekId}</span>
          <span className="block truncate font-display font-semibold text-sm sm:text-[17px] leading-tight">{title}</span>
        </div>
        <span className={`${A.deep} text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0`}>
          Ages {A.label}{className ? <span className="hidden sm:inline"> · {className}</span> : null}
        </span>
        <nav aria-label="Lesson sections" className="hidden md:flex items-center gap-1.5">
          {sections.map((s) => chip(s, false))}
        </nav>
        {printHref ? (
          <a href={printHref} target="_blank" rel="noopener noreferrer" aria-label="Print workbook (opens in a new tab)" className={printCls}>
            <Icon name="print" className="w-3.5 h-3.5" /><span className="hidden sm:inline">Print</span>
          </a>
        ) : onPrint ? (
          <button type="button" onClick={onPrint} aria-label="Print workbook" className={printCls}>
            <Icon name="print" className="w-3.5 h-3.5" /><span className="hidden sm:inline">Print</span>
          </button>
        ) : null}
      </div>
      <nav aria-label="Lesson sections" className="md:hidden px-3 sm:px-4 pb-2 flex gap-1.5">
        {sections.map((s) => chip(s, true))}
      </nav>
    </header>
  );
}

/* ── hero band ── */

export function LessonHero({ age, bigTruth, theme, verse, verseRef }: {
  age: string; bigTruth: string; theme?: string; verse?: string; verseRef?: string;
}) {
  const A = ageUi(age);
  return (
    <div className={`no-print ${A.soft}`}>
      <div className="mx-auto max-w-6xl px-4 md:px-7 py-3.5 md:py-[18px] flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
        <div className="flex items-center gap-3 md:gap-6 flex-1 min-w-0">
          <img src={A.mascot.src} alt={A.mascot.name} className="w-[72px] md:w-[112px] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[.08em]" style={{ color: A.ink }}>Big Truth</p>
            <h1 className="font-display font-bold text-ld-text text-[17px] md:text-[28px] leading-tight mt-0.5">{bigTruth}</h1>
            {theme && <p className={`${MUTED} text-sm mt-1 hidden md:block`}>Theme: {theme}</p>}
          </div>
        </div>
        {verse && (
          <div className={`bg-white rounded-ld shadow-ld px-4 py-3.5 md:w-[330px] flex-shrink-0 border-t-[5px] ${A.borderT}`}>
            <p className="text-[11px] font-extrabold uppercase tracking-[.08em]" style={{ color: A.ink }}>Memory verse</p>
            <p className="font-display font-medium text-[17px] md:text-[19px] leading-[1.3] text-ld-text mt-1">&ldquo;{verse}&rdquo;</p>
            {verseRef && <p className="text-xs font-extrabold text-[#9A4B00] mt-1.5">{verseRef}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── section bar, cards, lines ── */

export function SectionBar({ n, title, subtitle, tone, age, action, className = "" }: {
  n: number; title: string; subtitle?: string;
  tone: "age" | "primary" | "secondary"; age?: string;
  action?: ReactNode; className?: string;
}) {
  const A = ageUi(age ?? "5-9");
  const bar = tone === "age" ? A.soft : tone === "primary" ? "bg-ld-primary-soft" : "bg-ld-age-0-4-soft";
  const num = tone === "age" ? A.solid : tone === "primary" ? "bg-ld-primary" : "bg-ld-secondary";
  return (
    <div className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] ${bar} ${className}`}>
      <span className={`w-[30px] h-[30px] rounded-[10px] grid place-items-center font-display font-bold text-white text-[15px] flex-shrink-0 ${num}`}>{n}</span>
      <h2 className="font-display font-semibold text-ld-text text-base md:text-lg flex-1 min-w-0 truncate">{title}</h2>
      {subtitle && <span className={`hidden md:inline text-xs ${MUTED} truncate max-w-[40%]`}>{subtitle}</span>}
      {action}
    </div>
  );
}

export function TCard({ tag, ink, children, bodyClass = "" }: {
  tag: string; ink: string; children: ReactNode; bodyClass?: string;
}) {
  return (
    <div className="bg-white rounded-[14px] border border-ld-text/[.08] overflow-hidden">
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-ld-text/[.07]">
        <span className="text-[11px] font-extrabold uppercase tracking-[.08em]" style={{ color: ink }}>{tag}</span>
      </div>
      <div className={`px-3.5 py-3 text-[13.5px] text-ld-text leading-relaxed ${bodyClass}`}>{children}</div>
    </div>
  );
}

export function Lines({ n = 1 }: { n?: number }) {
  return (
    <div className="mt-2">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="h-[22px] border-b-2 border-dashed border-[#DED6EA]" />
      ))}
    </div>
  );
}

/* ── footer, loading, not found ── */

export function LessonFooter({ id }: { id?: string }) {
  return (
    <footer id={id} className="no-print bg-ld-primary text-white text-center py-2.5 px-4 text-xs font-bold mt-auto">
      The Growing Disciples · Walking with Jesus Every Day
    </footer>
  );
}

export function LessonLoading({ message = "Loading…" }: { message?: string }) {
  return (
    <div className="min-h-screen bg-ld-bg flex flex-col items-center justify-center gap-3 font-body">
      <img src="/brand/logo-mark.svg" alt="" className="w-14 h-14 animate-bounce" />
      <span className="font-display font-semibold text-ld-primary text-lg animate-pulse">{message}</span>
    </div>
  );
}

export function LessonNotFound({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-ld-bg flex items-center justify-center p-4 font-body">
      <div className="bg-white rounded-ld shadow-ld p-8 max-w-md w-full text-center">
        <img src="/brand/logo-mark.svg" alt="" className="w-12 h-12 mx-auto" />
        <h1 className="font-display font-bold text-ld-text text-2xl mt-3">Lesson not found</h1>
        <p className={`${MUTED} mt-1 text-sm`}>This lesson isn&rsquo;t available right now.</p>
        <button type="button" onClick={onBack}
          className="mt-5 inline-flex items-center gap-1.5 bg-ld-primary text-white font-display font-semibold text-sm px-4 py-2 rounded-ld-sm shadow-ld-btn active:translate-y-px active:shadow-none">
          <Icon name="back" className="w-3.5 h-3.5" /> Back
        </button>
      </div>
    </div>
  );
}
