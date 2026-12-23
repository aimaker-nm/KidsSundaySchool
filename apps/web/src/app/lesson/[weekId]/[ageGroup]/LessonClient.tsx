"use client";
import { useRouter } from "next/navigation";
import { useLesson, withToken, childHomeHref, youtubeId } from "./useLesson";
import { Workbook } from "./Workbook";
import { ageUi } from "@/components/lesson/ageUi";
import { LessonHeader, LessonHero, LessonFooter, LessonLoading, LessonNotFound, SECTION_IDS } from "@/components/lesson/LessonChrome";
import { TeachingSection } from "@/components/lesson/TeachingSection";
import { VideoSection } from "@/components/lesson/VideoSection";
import { WorkbookSection } from "@/components/lesson/WorkbookSection";
import { useActiveSection } from "@/components/lesson/useActiveSection";

const END_ID = "lesson-end";

/**
 * The lesson page (design/layouts.html, screen 3): sticky purple header, age-tint hero band
 * with the Big Truth and memory verse, then Teaching, Song & Video and Workbook stacked.
 * Serves teachers (JWT) and parents (?token=, print hidden) through useLesson.
 */
export default function LessonClient() {
  const router = useRouter();

  // Child mode (?token=) fetches via the magic-token endpoint; teacher mode uses the JWT as before.
  // weekId / ageGroup come from the real URL (window.location), not the prebuilt shell's params.
  const { loading, mode, childToken, lesson, week, student, weekId, ageGroup, basePath } = useLesson();
  const isChild = mode === "child";
  const ready = !loading && !!lesson && !!week;
  const active = useActiveSection(SECTION_IDS, ready, END_ID);

  function dashboardUrl() {
    try {
      const t = localStorage.getItem("kss_token");
      if (!t) return "/dashboard";
      const p = JSON.parse(atob(t.split(".")[1]));
      return p.slug ? `/${p.slug}/dashboard` : "/dashboard";
    } catch { return "/dashboard"; }
  }

  function goBack() {
    // Parents always return to their child's home page — never the marketing page or a dashboard.
    if (isChild && childToken) { router.push(childHomeHref(childToken)); return; }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(dashboardUrl());
    }
  }

  if (loading) return <LessonLoading />;
  if (!lesson || !week) return <LessonNotFound onBack={goBack} />;

  const A = ageUi(ageGroup);
  const hasSong = !!lesson.teachingExtra?.song;
  // Print-for-class is a teacher tool; hidden for parents (child mode).
  const printHref = isChild ? null : withToken(`${basePath}/workbook?print=true`, childToken);

  return (
    <div className="min-h-screen flex flex-col bg-ld-bg text-ld-text font-body overflow-x-hidden">
      <LessonHeader
        weekId={week.id || weekId} title={week.title} age={ageGroup} className={student?.className}
        hasSong={hasSong} active={active as typeof SECTION_IDS[number] | null}
        hrefFor={(id) => `#${id}`} onBack={goBack} printHref={printHref}
      />
      <LessonHero
        age={ageGroup} bigTruth={week.bigTruth || week.title} theme={week.theme}
        verse={lesson.memoryVerse} verseRef={lesson.memoryVerseRef}
      />

      <main className="mx-auto w-full max-w-6xl px-4 md:px-7 py-5 md:py-6 flex flex-col gap-6 flex-1">
        <TeachingSection lesson={lesson} age={ageGroup} workbookHref="#workbook" />
        <VideoSection lesson={lesson} videoId={youtubeId(lesson.youtubeUrl)} />
        <WorkbookSection title={lesson.workbook?.title} printHref={printHref}>
          <Workbook lesson={lesson} age={ageGroup} variant="card" palette={A.workbookPalette} />
        </WorkbookSection>
      </main>

      <LessonFooter id={END_ID} />
    </div>
  );
}
