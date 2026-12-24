/** Full URL of an uploaded video; the API returns a path relative to its own origin. */
export function uploadedVideoSrc(path: string | null | undefined): string | null {
  return path ? `${process.env.NEXT_PUBLIC_API_URL}${path}` : null;
}

/** Extract a YouTube video id from a watch/short/embed URL. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const v = url.split("v=")[1];
  const id = (v ?? url.split("/").pop() ?? "").split("&")[0].split("?")[0];
  return id || null;
}
