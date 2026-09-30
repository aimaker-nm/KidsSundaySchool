import TeachingClient from "./TeachingClient";
import { lessonStaticParams } from "../staticParams";

export function generateStaticParams() {
  return lessonStaticParams();
}

export default function TeachingPage() {
  return <TeachingClient />;
}
