# Topic videos (weeks 1 to 5)

Sources for the lesson videos uploaded to the `kss-videos` R2 bucket. Two per week: an animation for
ages 0-9 and an explainer for ages 10-19. Separate from the Remotion project next to this folder.

| Folder | Video |
|---|---|
| `w1k` / `w1t` | Week 1: Let's Share! / Tank or Pipe? |
| `w2k` / `w2t` | Week 2: Pip Obeys / Better Than Sacrifice |
| `w3k` / `w3t` | Week 3: God Is With Us / But If Not |
| `storm` / `storm_teen` | Week 4: Jesus Calms the Storm / Who Is This? |
| `sower_kids` / `sower` | Week 5: The Farmer and the Seeds / The Sower |

In each folder: `script.json` is the narration, `narrate.py` turns it into `narration.wav` and `cues.json`
(Kokoro TTS), and the scene code draws every frame from the time. Weeks 1 to 3 use the shared `lib.js` plus
`body.js` (`go2.sh`); weeks 4 and 5 use `scene.js` (`go.sh`). `kit.py` builds the page, `sfx.py` adds sounds.

This is a record of the sources, not a one-command build. The scripts also expect tools that are not in git:
Hyperframes, GSAP, FFmpeg, a Python venv with `kokoro_onnx`, `numpy` and `soundfile`, the Kokoro model
files, the Fredoka and Nunito fonts, and the explainer-video skill's `render.sh`.

Narration audio and finished MP4s are not committed. Object keys per lesson: `packages/db/drafts/videos.json`.
