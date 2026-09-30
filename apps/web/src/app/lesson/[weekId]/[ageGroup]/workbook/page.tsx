import { Suspense } from "react";
import WorkbookClient from "./WorkbookClient";

export function generateStaticParams() {
  return ["1","2","3"].flatMap((weekId) =>
    ["0-4","5-9","10-12","13-19"].map((ageGroup) => ({ weekId, ageGroup }))
  );
}

export default function WorkbookPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-amber-50 flex items-center justify-center"><span className="text-orange-400 font-black animate-pulse text-xl">Loading…</span></div>}>
      <WorkbookClient />
    </Suspense>
  );
}
