"use client";
import type { Lesson } from "@kss/types";
import { splitKeyPoint } from "@/lib/keyPoint";
import { ageUi } from "./ageUi";
import { SectionBar, TCard } from "./LessonChrome";

/* The seeded lessons use "See activity page." as the activity note: that page is the workbook. */
const ACTIVITY_PAGE_NOTE = /^\s*see (the )?activity page\.?\s*$/i;

/**
 * Section 1, Teaching: introduction, Bible teaching, key points, application, confession, prayer.
 * `workbookHref` is where the "See activity page" note links (the workbook section or sub-page).
 */
export function TeachingSection({ lesson, age, workbookHref }: { lesson: Lesson; age: string; workbookHref: string }) {
  const A = ageUi(age);
  const ex = lesson.teachingExtra ?? {};
  const activityIsPointer = !!ex.activityNote && ACTIVITY_PAGE_NOTE.test(ex.activityNote);
  return (
    <section id="teaching" aria-labelledby="teaching-title" className="scroll-mt-28 md:scroll-mt-20">
      <SectionBar n={1} title="Teaching" tone="age" age={age}
        subtitle="Introduction, Bible teaching, key points, application, prayer" />
      <div className="mt-3 grid grid-cols-1 min-[900px]:grid-cols-2 gap-3.5 items-start">
        <div className="flex flex-col gap-3 min-w-0">
          {ex.introduction && (
            <TCard tag="Introduction" ink={A.ink}>{ex.introduction}</TCard>
          )}
          <TCard tag="Bible teaching" ink={A.ink}>
            <p className="text-[11px] font-extrabold uppercase tracking-[.06em] text-[#6B5E85]">We learn from the Bible</p>
            <ol className="mt-1">
              {lesson.bibleTeaching.map((pt, i) => (
                <li key={i} className="flex items-start gap-2.5 mt-2">
                  <span className={`w-[22px] h-[22px] rounded-full ${A.deep} text-white grid place-items-center text-xs font-display font-semibold flex-shrink-0`}>{i + 1}</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ol>
          </TCard>
        </div>
        <div className="flex flex-col gap-3 min-w-0">
          <TCard tag="Key points" ink={A.ink}>
            <ul>
              {lesson.keyPoints.map((pt, i) => {
                const { lead, detail } = splitKeyPoint(pt);
                return (
                  <li key={i} className={`flex items-start gap-2.5 ${i > 0 ? (detail ? "mt-3" : "mt-2") : ""}`}>
                    <span className="w-2 h-2 rounded-full bg-ld-primary flex-shrink-0 mt-[7px]" />
                    <span><span className={detail ? "font-bold" : "font-semibold"}>{lead}</span>{detail && ` ${detail}`}</span>
                  </li>
                );
              })}
            </ul>
          </TCard>
          {lesson.lifeApplication && (
            <TCard tag="Life application" ink={A.ink}>{lesson.lifeApplication}</TCard>
          )}
          {ex.activityNote && (
            <TCard tag="Activity" ink={A.ink}>
              {activityIsPointer ? (
                <a href={workbookHref} className="font-bold text-ld-primary underline underline-offset-2 hover:text-ld-primary-dark rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">
                  See the workbook activity
                </a>
              ) : ex.activityNote}
            </TCard>
          )}
          {ex.confession && (
            <TCard tag="Confession" ink={A.ink} bodyClass={`${A.soft} font-bold italic`}>&ldquo;{ex.confession}&rdquo;</TCard>
          )}
          {ex.closingPrayer && (
            <TCard tag="Closing prayer" ink={A.ink} bodyClass="italic">{ex.closingPrayer}</TCard>
          )}
        </div>
      </div>
    </section>
  );
}
