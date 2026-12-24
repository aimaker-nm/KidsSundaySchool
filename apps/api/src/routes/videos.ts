import { Hono } from "hono";
import { AppEnv } from "../index";
import { isVideoKey, parseRange } from "../lib/video";

export const videoRoutes = new Hono<AppEnv>();

/* Uploaded lesson videos. Public, like an unlisted YouTube video: a <video> tag cannot send a token,
   and the random key is only handed out inside a lesson. Safari needs Range (206) support to play. */
videoRoutes.get("/:key", async (c) => {
  const key = c.req.param("key");
  const head = isVideoKey(key) ? await c.env.VIDEOS.head(key) : null;
  if (!head) return c.json({ error: "Not found" }, 404);

  const headers = new Headers({
    "Content-Type": head.httpMetadata?.contentType ?? "video/mp4",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "ETag": head.httpEtag,
    "Cache-Control": "public, max-age=31536000, immutable", // a key's content never changes
  });

  const range = parseRange(c.req.header("Range"), head.size);
  if (range === "invalid") {
    return c.json({ error: "Range not satisfiable" }, 416, { "Content-Range": `bytes */${head.size}` });
  }
  headers.set("Content-Length", String(range ? range.length : head.size));
  if (range) headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${head.size}`);
  const status = range ? 206 : 200;

  if (c.req.method === "HEAD") return new Response(null, { status, headers });
  const object = await c.env.VIDEOS.get(key, range ? { range } : undefined);
  if (!object) return c.json({ error: "Not found" }, 404);
  return new Response(object.body, { status, headers });
});
