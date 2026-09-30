"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLesson, childHomeHref } from "../useLesson";
import { Workbook } from "../Workbook";

export default function WorkbookClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Child mode (?token=) fetches via the magic-token endpoint; teacher mode uses the JWT as before.
  // weekId / ageGroup come from the real URL (window.location), not the prebuilt shell's params.
  const { loading, mode, childToken, lesson, week, weekId, ageGroup: age } = useLesson();

  function goBack() {
    if (mode === "child" && childToken) router.push(childHomeHref(childToken));
    else router.back();
  }

  // Auto-print when opened with ?print=true
  useEffect(() => {
    if (!loading && lesson && searchParams.get("print") === "true") {
      setTimeout(() => window.print(), 400);
    }
  }, [loading, lesson, searchParams]);

  function handleDownload() {
    window.print();
  }

  if (loading) return (
    <div className="min-h-screen bg-amber-50 flex items-center justify-center">
      <span className="text-orange-400 font-black animate-pulse text-xl">Loading…</span>
    </div>
  );
  if (!lesson || !week) return (
    <div className="min-h-screen flex items-center justify-center">
      <button onClick={goBack} className="text-blue-600 font-bold">← Back</button>
    </div>
  );

  const pageTitle = lesson.workbook?.title || "Workbook / Activities";

  return (
    /* workbook-print-root is revealed by @media print CSS */
    <div className="workbook-print-root min-h-screen flex flex-col bg-white font-sans">

      {/* WEEK HEADER — hidden when printing */}
      <div className="no-print bg-amber-300 py-2.5 px-6 flex items-center gap-4">
        <button onClick={goBack}
          className="text-gray-700 font-black text-xs bg-white bg-opacity-50 px-3 py-1.5 rounded-lg hover:bg-opacity-70 transition flex-shrink-0">
          ← Back
        </button>
        <p className="flex-1 text-center text-sm md:text-base font-black text-gray-800 uppercase tracking-widest">
          Week {weekId} – {week.title}
        </p>
        {/* Download PDF button (plain window.print — works for parents too, no JWT needed) */}
        <button onClick={handleDownload}
          className="flex items-center gap-1.5 bg-white text-purple-800 font-black text-xs px-3 py-1.5 rounded-lg hover:bg-purple-50 transition shadow-sm flex-shrink-0 border border-purple-200">
          📥 Download PDF
        </button>
      </div>

      {/* SUBTITLE — hidden when printing */}
      <div className="no-print bg-orange-500 py-3 px-6 text-center">
        <h1 className="text-base md:text-2xl font-black text-white uppercase tracking-widest">
          {pageTitle} (Age {age})
        </h1>
      </div>

      {/* PRINT HEADER — only shown in PDF */}
      <div className="hidden print:flex items-center justify-between px-6 py-3 border-b-2 border-orange-500 mb-2">
        <div>
          <p className="text-xs font-black text-gray-500 uppercase tracking-widest">The Growing Disciples</p>
          <p className="text-lg font-black text-gray-900">Week {weekId} – {week.title}</p>
          {lesson.workbook?.title && <p className="text-sm font-bold text-gray-600">{lesson.workbook.title}</p>}
        </div>
        <div className="bg-orange-500 text-white px-4 py-1.5 rounded-xl">
          <p className="text-sm font-black uppercase">Workbook · Ages {age}</p>
        </div>
      </div>

      {/* CONTENT — rendered from lesson.workbook.sections (or an age-appropriate default) */}
      <div className="flex-1 overflow-auto">
        <Workbook lesson={lesson} age={age} variant="sheet" />
      </div>

      {/* FOOTER — hidden when printing */}
      <div className="no-print bg-amber-300 py-2 px-6 text-center">
        <p className="text-sm font-bold text-gray-700">The Growing Disciples – Walking with Jesus Every Day</p>
      </div>

      {/* PRINT FOOTER */}
      <div className="hidden print:block text-center py-2 border-t border-gray-200 mt-4">
        <p className="text-xs text-gray-400">The Growing Disciples – Walking with Jesus Every Day</p>
      </div>
    </div>
  );
}
