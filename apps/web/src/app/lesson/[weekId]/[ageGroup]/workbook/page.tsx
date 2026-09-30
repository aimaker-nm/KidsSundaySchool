import { Suspense } from "react";
import WorkbookClient from "./WorkbookClient";
import { lessonStaticParams } from "../staticParams";
import { LessonLoading } from "@/components/lesson/LessonChrome";

export function generateStaticParams() {
  return lessonStaticParams();
}

export default function WorkbookPage() {
  return (
    <Suspense fallback={<LessonLoading />}>
      <WorkbookClient />
    </Suspense>
  );
}
