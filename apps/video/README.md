# @kss/video — weekly lesson videos

Renders the weekly lesson for each age group (0-4, 5-9, 10-12, 13-19) as a 1920×1080 / 30fps
MP4 using [Remotion](https://remotion.dev). Content comes straight from the `weeks` and `lessons`
tables in D1, so once a week's lesson is entered in the superadmin editor the video is one command away.

Brand: direction A "Sunrise Storybook" (Fredoka + Nunito, purple / orange / gold). The age-group
mascot (Pip, Zuri, Theo, Nia) hosts every scene. Brand SVGs are read from
`apps/web/public/brand/` (`BRAND_DIR` in `src/brand.ts`); if a file is missing an inline
placeholder is drawn instead, so renders never fail on assets.

## Setup

```sh
# from the repo root (workspaces)
npm install
cd apps/video
npm run typecheck
```

Requirements: Node ≥ 20, Chrome (Remotion downloads a headless shell on first render),
and wrangler login for `--remote` fetches (`npx wrangler login` in `apps/api`).

## Weekly workflow

```sh
cd apps/video

# 1. pull the lesson rows from production D1 into data/week-<n>/<age>.json
npm run fetch -- --week 4 --remote

# 2. render all four age groups (each ~2.5–4 min of video)
TTS_PROVIDER=openai OPENAI_API_KEY=sk-... npm run render:all -- --week 4

# or one age group, half-size, for a quick check
npm run render -- --week 4 --age 5-9 --scale 0.5
```

Output: `apps/video/out/week-<n>-<age>.mp4` (h264 + AAC). `render` runs `fetch` automatically if
the data file is missing (`--refetch` forces it; `--remote` / `--persist-to <dir>` pass through).

Other commands:

| Command | What it does |
| --- | --- |
| `npm run studio` | Remotion Studio: live preview with the sample lesson (week 1 / 5-9); edit props in the sidebar |
| `npm run stills -- --week 1 --age 5-9` | One full-res PNG per scene into `out/stills/week-1-5-9/` |
| `npm run compositions` | Lists compositions (`LessonVideo`) |
| `npm run render -- ... --frames 0-599` | Render only a frame range (fast smoke test) |
| `npm run typecheck` | `tsc --noEmit` |

### Local / throwaway database

`fetch` defaults to the local D1 in `apps/api/.wrangler`. To use a scratch copy:

```sh
cd apps/api
npx wrangler d1 migrations apply kss-db --local --persist-to /path/to/scratch
cd ../video
npm run render -- --week 1 --age 5-9 --persist-to /path/to/scratch
```

## Environment variables

| Variable | Default | Notes |
| --- | --- | --- |
| `TTS_PROVIDER` | `none` | `openai`, `elevenlabs` or `none` (no audio; scene length = words ÷ reading speed per age group) |
| `OPENAI_API_KEY` | — | required for `openai` |
| `OPENAI_TTS_MODEL` | `gpt-4o-mini-tts` | or `tts-1`, `tts-1-hd` |
| `OPENAI_TTS_VOICE` | `nova` | any OpenAI TTS voice (alloy, echo, fable, nova, shimmer, …) |
| `OPENAI_TTS_INSTRUCTIONS` | warm storyteller | style hint, `gpt-4o-mini-tts` only |
| `ELEVENLABS_API_KEY` | — | required for `elevenlabs` |
| `ELEVENLABS_VOICE_ID` | `EXAVITQu4vr4xnSDxMaL` (Sarah) | |
| `ELEVENLABS_MODEL_ID` | `eleven_multilingual_v2` | |

Put them in `apps/video/.env` (git-ignored) or prefix the command.

### Narration and caching

`src/plan.ts` turns a lesson into an ordered scene list and, per scene, the text the narrator
says. Clips are cached under `cache/<lessonId>/<segmentId>.mp3` with a sidecar `.json`
holding a hash of (provider + voice + text) and the measured duration, so re-rendering a week only
re-synthesizes segments whose text changed. Delete a folder under `cache/` to force a re-take.
Durations are measured with `@remotion/media-parser` (falls back to Remotion's bundled ffprobe).

With narration, each scene lasts lead-in + clip + a short tail; without it, the per-age reading
speed (95 / 125 / 150 / 170 wpm) decides. Younger groups also get larger text and slower reveals.

### Background music

Drop a royalty-free `bed.mp3` into `assets/music/` — see `assets/music/README.md`. When present it
is mixed at 12% volume under the narration. Nothing is bundled.

## Scenes

Title (lockup + week title + age badge) → Big Truth → Story (introduction, then one card per
`bibleTeaching` paragraph, word-by-word reveal) → Key Points (build list) → Memory Verse (highlight
sweep) → Song (if `teachingExtra.song`) → Live it out (`lifeApplication`) → Think About It (if
present) → Closing Prayer (+ confession) → Outro ("See you next week").

Files: `src/scenes/*.tsx`, shared pieces in `src/components/`, tokens in `src/brand.ts`.

## Publishing to YouTube and linking the lesson

1. Upload `out/week-<n>-<age>.mp4` at studio.youtube.com → Create → Upload videos.
   Title suggestion: `Week <n> · <lesson title> · Ages 5–9`. Set **Visibility: Unlisted**
   (not Private, or parents can't open it; not Public unless intended). Mark "made for kids" as
   appropriate for your channel settings.
2. Copy the watch URL (`https://www.youtube.com/watch?v=…` or `https://youtu.be/…`).
3. In the app, sign in as super admin → Lessons → week `<n>` → age group → paste it into
   **YouTube URL** (`lessons.youtube_url`) and save. The child lesson page embeds it immediately.
4. Repeat for each age group — each has its own lesson row and its own video.

## Render time

Measured on an Apple M5 laptop (10 cores): 1080p h264 renders at ~55–60 frames/s, i.e. about
2× faster than real time. Week 1 without narration is 5108 + 4115 + 3789 + 3470 = 16 482 frames
(9.2 min of video) → roughly 5 minutes for all four age groups, plus ~5 s of bundling per run.
With narration the videos are a little longer (scene length follows the clip) and first-time TTS
adds a few seconds per segment (12–13 segments per lesson; cached afterwards). Budget ~10 minutes
per week on similar hardware, 2–3× that on an older Intel machine. Use `--scale 0.5` or
`--frames 0-599` for quick checks (a 600-frame half-size render takes ~8 s).

## Layout

```
apps/video
├── remotion.config.ts       CLI config (entry src/index.ts, public dir)
├── src/
│   ├── Root.tsx             registers composition "LessonVideo" (calculateMetadata → duration)
│   ├── LessonVideo.tsx      sequences the scenes, background music
│   ├── plan.ts              scene list, narration script, timing rules
│   ├── brand.ts             colours, fonts, age themes, BRAND_DIR
│   ├── components/          Background, Logo, Mascot, Text, Scene (transitions, audio)
│   ├── scenes/              Title, BigTruth, Story, KeyPoints, MemoryVerse, Song, ThinkAboutIt, ClosingPrayer, Outro
│   └── tts/                 TTSProvider interface, openai / elevenlabs / none, cache, duration
├── scripts/
│   ├── fetch-lesson.ts      D1 → data/week-<n>/<age>.json
│   ├── render.ts            fetch → narration → bundle → MP4
│   ├── stills.ts            one PNG per scene
│   └── sync-brand.ts        copies BRAND_DIR SVGs into public/brand
├── assets/music/            optional bed.mp3
├── data/, cache/, out/, public/brand, public/narration   (generated, git-ignored)
```
