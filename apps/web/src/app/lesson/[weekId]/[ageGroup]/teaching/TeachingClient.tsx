"use client";
import { useRouter } from "next/navigation";
import { useLesson, withToken, childHomeHref } from "../useLesson";
import { LessonHeader, LessonHero, LessonFooter, LessonLoading, LessonNotFound } from "@/components/lesson/LessonChrome";
import { TeachingSection } from "@/components/lesson/TeachingSection";

/** /lesson/[week]/[age]/teaching: the lesson header and hero with only the Teaching section. */
export default function TeachingClient() {
  const router = useRouter();

  // Child mode (?token=) fetches via the magic-token endpoint; teacher mode uses the JWT as before.
  // weekId / ageGroup come from the real URL (window.location), not the prebuilt shell's params.
  const { loading, mode, childToken, lesson, week, student, weekId, ageGroup: age, basePath } = useLesson();
  const isChild = mode === "child";

  function goBack() {
    if (isChild && childToken) router.push(childHomeHref(childToken));
    else router.back();
  }

  if (loading) return <LessonLoading />;
  if (!lesson || !week) return <LessonNotFound onBack={goBack} />;

  const lessonPage = withToken(basePath, childToken);

  return (
    <div className="min-h-screen flex flex-col bg-ld-bg text-ld-text font-body overflow-x-hidden">
      <LessonHeader
        weekId={week.id || weekId} title={week.title} age={age} className={student?.className}
        hasSong={!!lesson.teachingExtra?.song} active="teaching"
        hrefFor={(id) => `${lessonPage}#${id}`} onBack={goBack}
        printHref={isChild ? null : withToken(`${basePath}/workbook?print=true`, childToken)}
      />
      <LessonHero
        age={age} bigTruth={week.bigTruth || week.title} theme={week.theme}
        verse={lesson.memoryVerse} verseRef={lesson.memoryVerseRef}
      />
      <main className="mx-auto w-full max-w-6xl px-4 md:px-7 py-5 md:py-6 flex-1">
        <TeachingSection lesson={lesson} age={age} workbookHref={withToken(`${basePath}/workbook`, childToken)} />
      </main>
      <LessonFooter />
    </div>
  );
}
