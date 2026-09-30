"use client";
import type { Lesson } from "@kss/types";
import { ageUi } from "./ageUi";
import { SectionBar, TCard } from "./LessonChrome";

/** Section 1, Teaching: introduction, Bible teaching, key points, application, confession, prayer. */
export function TeachingSection({ lesson, age }: { lesson: Lesson; age: string }) {
  const A = ageUi(age);
  const ex = lesson.teachingExtra ?? {};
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
                  <span className={`w-[22px] h-[22px] rounded-full ${A.solid} text-white grid place-items-center text-xs font-display font-semibold flex-shrink-0`}>{i + 1}</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ol>
          </TCard>
        </div>
        <div className="flex flex-col gap-3 min-w-0">
          <TCard tag="Key points" ink={A.ink}>
            <ul>
              {lesson.keyPoints.map((pt, i) => (
                <li key={i} className={`flex items-start gap-2.5 ${i > 0 ? "mt-2" : ""}`}>
                  <span className="w-2 h-2 rounded-full bg-ld-primary flex-shrink-0 mt-[7px]" />
                  <span className="font-semibold">{pt}</span>
                </li>
              ))}
            </ul>
          </TCard>
          {lesson.lifeApplication && (
            <TCard tag="Life application" ink={A.ink}>{lesson.lifeApplication}</TCard>
          )}
          {ex.activityNote && (
            <TCard tag="Activity" ink={A.ink}>{ex.activityNote}</TCard>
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
