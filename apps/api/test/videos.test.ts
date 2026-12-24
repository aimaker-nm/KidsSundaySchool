import { beforeEach, describe, it, expect } from "vitest";
import { env } from "cloudflare:test";
import app from "../src/index";
import { get, post, put, del, call, freshIp, registerChurch, createClass, createStudent, PASSWORD, mockBrevo } from "./helpers";

const LESSON = "/superadmin/data/lessons/1/5-9";
const YT = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const BYTES = new Uint8Array(1000).map((_, i) => i % 251);

async function superToken(): Promise<string> {
  const r = await post("/superadmin/setup", { name: "Root", email: "root@example.test", password: PASSWORD }, { headers: { "X-Setup-Secret": "test-setup-secret" } });
  return r.json.token;
}

async function upload(token: string | null, opts: { type?: string; size?: number; path?: string; bytes?: Uint8Array } = {}) {
  const bytes = opts.bytes ?? BYTES;
  const res = await app.request(`${opts.path ?? LESSON}/video`, {
    method: "PUT",
    headers: {
      "Content-Type": opts.type ?? "video/mp4",
      "Content-Length": String(opts.size ?? bytes.length),
      "cf-connecting-ip": freshIp(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: bytes,
  }, env);
  return { status: res.status, json: await res.json() as any };
}

const stored = async () => (await env.VIDEOS.list()).objects.map((o) => o.key);

beforeEach(() => mockBrevo());

describe("lesson video upload", () => {
  it("stores the file and exposes it to the super admin and teacher views", async () => {
    const token = await superToken();
    const r = await upload(token);
    expect(r.status).toBe(201);
    expect(r.json.video_path).toMatch(/^\/videos\/[0-9a-f-]{36}\.mp4$/);

    const one = await get(LESSON, { token });
    expect(one.json).toMatchObject({ youtube_url: null, video_path: r.json.video_path });
    const list = await get("/superadmin/data/lessons", { token });
    expect(list.json.find((l: any) => l.week_id === 1 && l.age_group === "5-9").video_path).toBe(r.json.video_path);

    const church = await registerChurch();
    const lesson = await get("/lesson/1/5-9", { token: church.token });
    expect(lesson.json).toMatchObject({ youtube_url: null, video_path: r.json.video_path });
  });

  it("reaches the child view as videoPath, never as the stored marker", async () => {
    const { json } = await upload(await superToken());
    const church = await registerChurch();
    await createClass(church.token, "5-9");
    const student = await createStudent(church.token, "5-9");
    const r = await get(`/child/lesson/1/5-9?token=${student.magicToken}`);
    expect(r.status).toBe(200);
    expect(r.json.lesson).toMatchObject({ videoPath: json.video_path, youtubeUrl: null });
    expect(JSON.stringify(r.json)).not.toContain("upload:");
  });

  it("only lets super admins upload or remove", async () => {
    const church = await registerChurch();
    expect((await upload(null)).status).toBe(401);
    expect((await upload(church.token)).status).toBe(403);
    expect((await del(`${LESSON}/video`, { token: church.token })).status).toBe(403);
    expect(await stored()).toEqual([]);
  });

  it("rejects other file types, oversize and empty files, and unknown lessons", async () => {
    const token = await superToken();
    expect((await upload(token, { type: "text/html" })).status).toBe(415);
    expect((await upload(token, { size: 96 * 1024 * 1024 })).status).toBe(413);
    expect((await upload(token, { size: 0 })).status).toBe(400);
    expect((await upload(token, { path: "/superadmin/data/lessons/99/5-9" })).status).toBe(404);
    expect(await stored()).toEqual([]);
  });

  it("deletes the old file when it is replaced, removed, or swapped for a YouTube link", async () => {
    const token = await superToken();
    const first = await upload(token);
    const second = await upload(token, { type: "video/webm" });
    expect(await stored()).toEqual([second.json.video_path.replace("/videos/", "")]);
    expect((await get(first.json.video_path)).status).toBe(404);

    expect((await put(LESSON, { youtube_url: YT }, { token })).status).toBe(200);
    expect(await stored()).toEqual([]);
    expect((await get(LESSON, { token })).json).toMatchObject({ youtube_url: YT, video_path: null });
    expect((await del(`${LESSON}/video`, { token })).status).toBe(404); // a link is not an upload

    await upload(token);
    expect((await del(`${LESSON}/video`, { token })).status).toBe(200);
    expect(await stored()).toEqual([]);
    expect((await get(LESSON, { token })).json).toMatchObject({ youtube_url: null, video_path: null });
  });

  it("keeps an upload when the lesson is saved without a link, and refuses a forged marker", async () => {
    const token = await superToken();
    const { json } = await upload(token);
    await put(LESSON, { youtube_url: null, memory_verse: "New verse" }, { token });
    expect((await get(LESSON, { token })).json).toMatchObject({ video_path: json.video_path, memory_verse: "New verse" });
    expect((await put(LESSON, { youtube_url: "upload:x.mp4" }, { token })).status).toBe(400);
  });

  it("clears a YouTube link when saved empty", async () => {
    const token = await superToken();
    await put(LESSON, { youtube_url: YT }, { token });
    await put(LESSON, { youtube_url: null }, { token });
    expect((await get(LESSON, { token })).json.youtube_url).toBeNull();
  });
});

describe("GET /videos/:key", () => {
  async function fetchVideo(path: string, range?: string, method = "GET") {
    const res = await app.request(path, { method, headers: range ? { Range: range } : {} }, env);
    return { res, bytes: new Uint8Array(await res.arrayBuffer()) };
  }

  it("serves the whole file, byte ranges and HEAD without a login", async () => {
    const { json } = await upload(await superToken());
    const full = await fetchVideo(json.video_path);
    expect(full.res.status).toBe(200);
    expect(full.res.headers.get("Content-Type")).toBe("video/mp4");
    expect(full.bytes).toEqual(BYTES);

    for (const [range, from, to] of [["bytes=0-1", 0, 1], ["bytes=990-", 990, 999], ["bytes=-10", 990, 999], ["bytes=500-9999", 500, 999]] as const) {
      const part = await fetchVideo(json.video_path, range);
      expect(part.res.status).toBe(206);
      expect(part.res.headers.get("Content-Range")).toBe(`bytes ${from}-${to}/1000`);
      expect(part.bytes).toEqual(BYTES.slice(from, to + 1));
    }

    const bad = await fetchVideo(json.video_path, "bytes=1000-");
    expect(bad.res.status).toBe(416);
    expect(bad.res.headers.get("Content-Range")).toBe("bytes */1000");

    const head = await fetchVideo(json.video_path, undefined, "HEAD");
    expect(head.res.status).toBe(200);
    expect(head.res.headers.get("Content-Length")).toBe("1000");
    expect(head.bytes.length).toBe(0);
  });

  it("404s unknown and malformed keys", async () => {
    expect((await call("GET", `/videos/${crypto.randomUUID()}.mp4`)).status).toBe(404);
    expect((await call("GET", "/videos/anything")).status).toBe(404);
  });
});
