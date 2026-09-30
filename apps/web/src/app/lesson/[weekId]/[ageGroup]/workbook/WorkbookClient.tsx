"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLesson, withToken, childHomeHref } from "../useLesson";
import { Workbook } from "../Workbook";
import { ageUi } from "@/components/lesson/ageUi";
import { LessonHeader, LessonHero, LessonFooter, LessonLoading, LessonNotFound } from "@/components/lesson/LessonChrome";
import { WorkbookSection } from "@/components/lesson/WorkbookSection";

/**
 * /lesson/[week]/[age]/workbook: the lesson header and hero with only the Workbook section,
 * rendered as the printable sheet. `?print=true` opens the print dialog on load; the
 * @media print CSS in globals.css reveals only `.workbook-print-root` and hides `.no-print`.
 */
export default function WorkbookClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Child mode (?token=) fetches via the magic-token endpoint; teacher mode uses the JWT as before.
  // weekId / ageGroup come from the real URL (window.location), not the prebuilt shell's params.
  const { loading, mode, childToken, lesson, week, student, weekId, ageGroup: age, basePath } = useLesson();
  const isChild = mode === "child";

  function goBack() {
    if (isChild && childToken) router.push(childHomeHref(childToken));
    else router.back();
  }

  // Auto-print when opened with ?print=true
  useEffect(() => {
    if (!loading && lesson && searchParams.get("print") === "true") {
      setTimeout(() => window.print(), 400);
    }
  }, [loading, lesson, searchParams]);

  function handlePrint() {
    window.print();
  }

  if (loading) return <LessonLoading />;
  if (!lesson || !week) return <LessonNotFound onBack={goBack} />;

  const A = ageUi(age);
  const lessonPage = withToken(basePath, childToken);
  const weekNo = week.id || weekId;

  return (
    /* workbook-print-root is revealed by @media print CSS; header, hero and footer are .no-print */
    <div className="workbook-print-root min-h-screen flex flex-col bg-ld-bg text-ld-text font-body overflow-x-hidden print:bg-white">
      <LessonHeader
        weekId={weekNo} title={week.title} age={age} className={student?.className}
        hasSong={!!lesson.teachingExtra?.song} active="workbook"
        hrefFor={(id) => `${lessonPage}#${id}`} onBack={goBack}
        onPrint={isChild ? null : handlePrint}
      />
      <LessonHero
        age={age} bigTruth={week.bigTruth || week.title} theme={week.theme}
        verse={lesson.memoryVerse} verseRef={lesson.memoryVerseRef}
      />

      {/* PRINT HEADER — only shown in the PDF */}
      <div className="hidden print:flex items-center justify-between px-6 py-3 border-b-2 border-ld-primary mb-2">
        <div>
          <p className="text-xs font-extrabold text-[#6B5E85] uppercase tracking-[.08em]">Little Disciples curriculum · Week {weekNo}</p>
          <p className="font-display font-bold text-lg text-ld-text">{week.title}</p>
          {lesson.workbook?.title && <p className="text-sm font-bold text-[#6B5E85]">{lesson.workbook.title}</p>}
        </div>
        <div className={`${A.solid} text-white px-4 py-1.5 rounded-ld-sm`}>
          <p className="text-sm font-extrabold uppercase">Workbook · Ages {A.label}</p>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 md:px-7 py-5 md:py-6 flex-1 print:p-0 print:max-w-none">
        <WorkbookSection title={lesson.workbook?.title} onPrint={isChild ? null : handlePrint} barClassName="no-print">
          {/* CONTENT — rendered from lesson.workbook.sections (or an age-appropriate default) */}
          <div className="bg-white rounded-ld shadow-ld overflow-hidden print:shadow-none print:rounded-none print:mt-0">
            <Workbook lesson={lesson} age={age} variant="sheet" />
          </div>
        </WorkbookSection>
      </main>

      <LessonFooter />

      {/* PRINT FOOTER */}
      <div className="hidden print:block text-center py-2 border-t border-gray-200 mt-4">
        <p className="text-xs text-gray-400">The Growing Disciples · Walking with Jesus Every Day</p>
      </div>
    </div>
  );
}
