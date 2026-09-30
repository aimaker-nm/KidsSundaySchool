import LessonClient from "./LessonClient";
import { lessonStaticParams } from "./staticParams";

export function generateStaticParams() {
  return lessonStaticParams();
}

export default function LessonPage() {
  return <LessonClient />;
}
