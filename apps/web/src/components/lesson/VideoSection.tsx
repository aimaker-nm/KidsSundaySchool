"use client";
import type { Lesson } from "@kss/types";
import { uploadedVideoSrc, youtubeId } from "@/lib/video";
import { Icon } from "./Icon";
import { Lines, SectionBar, TCard } from "./LessonChrome";

const PRIMARY = "#5B2C9F";

function ThinkCard({ lines }: { lines: string[] }) {
  return (
    <TCard tag="Think about it" ink={PRIMARY}>
      {lines.map((q, i) => (
        <div key={i} className={i > 0 ? "mt-3" : ""}>
          <p className="font-bold">{lines.length > 1 ? `${i + 1}. ` : ""}{q.replace(/^\d+\.\s*/, "")}</p>
          <Lines n={1} />
        </div>
      ))}
    </TCard>
  );
}

function SongCard({ song }: { song: NonNullable<NonNullable<Lesson["teachingExtra"]>["song"]> }) {
  return (
    <TCard tag={song.title ? `Song · ${song.title}` : "Song"} ink={PRIMARY}>
      <div className="bg-ld-primary-soft rounded-[14px] px-4 py-4 text-center">
        {song.lyrics.split("\n").map((line, i) => (
          <p key={i} className={`leading-relaxed ${
            line.startsWith("(") ? "text-ld-secondary font-extrabold"
            : line === "" ? "h-3"
            : "font-semibold"
          }`}>{line || " "}</p>
        ))}
      </div>
      {song.actions && song.actions.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-extrabold uppercase tracking-[.06em] text-[#6B5E85]">Actions</p>
          <ul className="mt-1.5 flex flex-col gap-2">
            {song.actions.map((a, i) => (
              <li key={i} className="flex items-center gap-3 border border-ld-text/10 rounded-ld-sm px-3.5 py-2">
                <span className="text-2xl flex-shrink-0" aria-hidden="true">{a.split(" ")[0]}</span>
                <span className="font-semibold">{a.split(" ").slice(1).join(" ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </TCard>
  );
}

/** Section 2, Song & Video (or just Video when the lesson has no song). Plays the uploaded video if there is one, otherwise the YouTube link. */
export function VideoSection({ lesson }: { lesson: Lesson }) {
  const videoSrc = uploadedVideoSrc(lesson.videoPath);
  const videoId = youtubeId(lesson.youtubeUrl);
  const ex = lesson.teachingExtra ?? {};
  const song = ex.song;
  const thinkLines = (ex.thinkAboutIt ?? "").split("\n").filter(Boolean);
  const rightCol = song ? <SongCard song={song} /> : thinkLines.length > 0 ? <ThinkCard lines={thinkLines} /> : null;

  return (
    <section id="video" className="scroll-mt-28 md:scroll-mt-20">
      <SectionBar n={2} title={song ? "Song & Video" : "Video"} tone="primary" subtitle="Watch, then talk about it" />
      <div className={`mt-3 grid grid-cols-1 ${rightCol ? "min-[900px]:grid-cols-2" : ""} gap-3.5 items-start`}>
        <div className="flex flex-col gap-3 min-w-0">
          <div className="aspect-video rounded-[14px] overflow-hidden bg-[#1A1030] shadow-ld">
            {videoSrc ? (
              <video src={videoSrc} controls playsInline preload="metadata" className="w-full h-full block" aria-label="Lesson video" />
            ) : videoId ? (
              <iframe src={`https://www.youtube.com/embed/${videoId}`} className="w-full h-full block"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen title="Lesson video" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 px-6 text-white text-center">
                <span className="w-16 h-16 rounded-full bg-ld-secondary grid place-items-center shadow-[0_6px_0_#C25F00] opacity-60">
                  <Icon name="play" className="w-[26px] h-[26px] ml-1" />
                </span>
                <p className="font-display font-semibold">No video for this lesson yet</p>
                <p className="text-xs font-semibold opacity-70">
                  {song ? "Sing the song and use the questions instead." : "Use the discussion questions instead."}
                </p>
              </div>
            )}
          </div>
          {ex.videoDescription && <p className="text-[13px] text-[#6B5E85]">{ex.videoDescription}</p>}
          {song && thinkLines.length > 0 && <ThinkCard lines={thinkLines} />}
        </div>
        {rightCol && <div className="min-w-0">{rightCol}</div>}
      </div>
    </section>
  );
}
