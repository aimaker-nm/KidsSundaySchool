"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormMessage } from "@/components/ui/Notice";
import { uploadedVideoSrc, youtubeId } from "@/lib/video";

const MUTED = "text-[#6B5E85]";
const MAX_MB = 95; // keep in step with MAX_VIDEO_BYTES in apps/api/src/lib/video.ts
const TYPES = ["video/mp4", "video/webm"];

export type VideoMode = "upload" | "youtube";

/** True for a link we can embed (watch, short, youtu.be, embed or live). */
export function isYoutubeLink(url: string): boolean {
  try {
    const host = new URL(url.trim()).hostname.replace(/^(www|m|music)\./, "");
    return ["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host) && /^[\w-]{11}$/.test(youtubeId(url.trim()) ?? "");
  } catch { return false; }
}

/**
 * The lesson's one video: an uploaded file or a YouTube link.
 * Uploading and removing a file happen straight away; the link is saved with the rest of the lesson.
 */
export function LessonVideoField({
  mode, onMode, link, onLink, linkError, videoPath, onVideoPath, uploadUrl, getToken, onExpired, onBusy,
}: {
  mode: VideoMode; onMode: (m: VideoMode) => void;
  link: string; onLink: (v: string) => void; linkError: string | null;
  videoPath: string | null; onVideoPath: (path: string | null) => void;
  uploadUrl: string; getToken: () => string; onExpired: () => void; onBusy: (busy: boolean) => void;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const uploading = progress !== null;

  useEffect(() => () => xhrRef.current?.abort(), []);

  function upload(file: File) {
    setConfirming(false);
    const fail = (text: string) => setMessage({ kind: "err", text });
    if (!TYPES.includes(file.type)) return fail("Use an MP4 or WebM video. Other kinds, like iPhone .mov files, need converting to MP4 first.");
    if (file.size === 0) return fail("That video file is empty.");
    if (file.size > MAX_MB * 1024 * 1024) return fail(`That video is ${Math.ceil(file.size / 1024 / 1024)} MB. The limit is ${MAX_MB} MB, so make it smaller or use a YouTube link.`);

    // XMLHttpRequest because fetch cannot report upload progress.
    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    const done = () => { xhrRef.current = null; setProgress(null); onBusy(false); };
    xhr.open("PUT", `${uploadUrl}?size=${file.size}`);
    xhr.setRequestHeader("Authorization", `Bearer ${getToken()}`);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      done();
      if (xhr.status === 401) return onExpired();
      let body: any = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* e.g. an HTML error page from the proxy */ }
      if (xhr.status !== 201 || !body.video_path) return fail(`Upload failed: ${body.error ?? `error ${xhr.status}`}. Please try again.`);
      onVideoPath(body.video_path);
      setMessage({ kind: "ok", text: "Video uploaded and live on this lesson." });
    };
    xhr.onerror = () => { done(); fail("Upload failed. Check your internet connection and try again."); };
    xhr.onabort = () => { done(); setMessage(null); };
    setMessage(null);
    setProgress(0);
    onBusy(true);
    xhr.send(file);
  }

  async function remove() {
    setRemoving(true);
    setMessage(null);
    try {
      const r = await fetch(uploadUrl, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
      if (r.status === 401) return onExpired();
      if (!r.ok) throw new Error();
      onVideoPath(null);
      setMessage({ kind: "ok", text: "Video removed." });
    } catch {
      setMessage({ kind: "err", text: "Could not remove the video. Please try again." });
    } finally {
      setRemoving(false);
      setConfirming(false);
    }
  }

  return (
    <fieldset className="min-w-0">
      <legend className="block text-[11px] font-extrabold uppercase tracking-[.08em] text-[#6B5E85] mb-1.5">Lesson video</legend>
      <div className="grid grid-cols-2 gap-2">
        {([["upload", "Upload a video"], ["youtube", "YouTube link"]] as const).map(([m, label]) => (
          <label key={m} className={`flex items-center gap-2 rounded-ld-sm border-2 px-3 py-2.5 text-[13px] sm:text-sm font-display font-semibold transition focus-within:ring-2 focus-within:ring-ld-primary/50
            ${mode === m ? "border-ld-primary bg-ld-primary-soft text-ld-primary" : "border-[#E6DFF0] bg-white hover:border-ld-primary/40"}
            ${uploading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}>
            <input type="radio" name="video-source" value={m} checked={mode === m} disabled={uploading}
              onChange={() => { setMessage(null); setConfirming(false); onMode(m); }} className="accent-ld-primary w-4 h-4 flex-none outline-none" />
            {label}
          </label>
        ))}
      </div>

      <div className="mt-3">
        {mode === "youtube" ? (
          <>
            <Input label="YouTube video URL" value={link} onChange={(e) => onLink(e.target.value)} error={linkError ?? undefined}
              placeholder="https://www.youtube.com/watch?v=..." />
            <p className={`text-xs font-semibold mt-1.5 ${MUTED}`}>
              {videoPath
                ? "This lesson has an uploaded video. Saving a link here replaces it."
                : "Paste the full link, then save. Leave blank if there is no video yet."}
            </p>
          </>
        ) : (
          <>
            {videoPath && !uploading && (
              <video key={videoPath} src={uploadedVideoSrc(videoPath)!} controls playsInline preload="metadata"
                className="w-full aspect-video rounded-ld-sm bg-[#1A1030] mb-3" aria-label="Uploaded lesson video" />
            )}
            {uploading ? (
              <div className="rounded-ld-sm border-2 border-[#E6DFF0] p-4">
                <div className="flex items-center justify-between gap-3 text-sm font-bold">
                  <span>{progress < 100 ? `Uploading… ${progress}%` : "Finishing up…"}</span>
                  <Button variant="ghost" size="sm" onClick={() => xhrRef.current?.abort()}>Cancel upload</Button>
                </div>
                <div role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}
                  className="mt-2 h-2.5 rounded-full bg-ld-primary-soft overflow-hidden">
                  <div className="h-full rounded-full bg-ld-primary transition-[width]" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : confirming ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold mr-auto">Remove this video from the lesson?</p>
                <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Keep it</Button>
                <Button variant="danger" size="sm" loading={removing} onClick={remove}>Remove video</Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>{videoPath ? "Replace video" : "Choose video"}</Button>
                {videoPath && <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>Remove</Button>}
              </div>
            )}
            <input ref={fileRef} type="file" accept={TYPES.join(",")} className="hidden" tabIndex={-1} aria-hidden="true"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
            <p className={`text-xs font-semibold mt-2 ${MUTED}`}>
              MP4 or WebM, up to {MAX_MB} MB. Uploads go live right away, without pressing Save.
              {!videoPath && link && " An upload replaces the YouTube link."}
            </p>
          </>
        )}
        {message && <div className="mt-2"><FormMessage kind={message.kind}>{message.text}</FormMessage></div>}
      </div>
    </fieldset>
  );
}
