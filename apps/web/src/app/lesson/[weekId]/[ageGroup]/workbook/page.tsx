import { Suspense } from "react";
import WorkbookClient from "./WorkbookClient";
import { lessonStaticParams } from "../staticParams";

export function generateStaticParams() {
  return lessonStaticParams();
}

export default function WorkbookPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-amber-50 flex items-center justify-center"><span className="text-orange-400 font-black animate-pulse text-xl">Loading…</span></div>}>
      <WorkbookClient />
    </Suspense>
  );
}
