"use client";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { SectionBar } from "./LessonChrome";

/**
 * Section 3, Workbook: the soft-tint bar with the optional "Print for class (PDF)" button
 * (teacher only) and the data-driven <Workbook> renderer passed as children.
 */
export function WorkbookSection({ title, printHref, onPrint, children, barClassName = "" }: {
  /** The workbook page title (lesson.workbook.title), shown as the bar subtitle. */
  title?: string;
  /** Opens the printable workbook page (lesson page). */
  printHref?: string | null;
  /** Prints directly (workbook sub-page). */
  onPrint?: (() => void) | null;
  children: ReactNode;
  barClassName?: string;
}) {
  const btn = "inline-flex items-center gap-1.5 bg-ld-secondary text-white font-display font-semibold text-xs px-3 py-1.5 rounded-ld-sm shadow-[0_3px_0_#C25F00] hover:brightness-105 active:translate-y-px active:shadow-none whitespace-nowrap flex-shrink-0";
  const label = <><Icon name="print" className="w-3.5 h-3.5" /><span className="hidden sm:inline">Print for class (PDF)</span><span className="sm:hidden">PDF</span></>;
  const action = printHref ? (
    <a href={printHref} target="_blank" rel="noopener noreferrer" aria-label="Print workbook for class as PDF (opens in a new tab)" className={btn}>{label}</a>
  ) : onPrint ? (
    <button type="button" onClick={onPrint} aria-label="Print workbook for class as PDF" className={btn}>{label}</button>
  ) : undefined;

  return (
    <section id="workbook" className="scroll-mt-28 md:scroll-mt-20">
      <SectionBar n={3} title="Workbook" tone="secondary" subtitle={title} action={action} className={barClassName} />
      <div className="mt-3">{children}</div>
    </section>
  );
}
