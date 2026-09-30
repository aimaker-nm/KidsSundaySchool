import VideoClient from "./VideoClient";
import { lessonStaticParams } from "../staticParams";

export function generateStaticParams() {
  return lessonStaticParams();
}

export default function VideoPage() {
  return <VideoClient />;
}
