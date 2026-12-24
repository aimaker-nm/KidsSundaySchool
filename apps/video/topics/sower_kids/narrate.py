"""script.json -> narration.wav + cues.json. Run from the project folder."""
import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
s = json.load(open("script.json")); sr = 24000; out = []; cues = []; n = 0
def add(a):
    global n
    out.append(np.asarray(a, dtype=np.float32)); n += len(a)
gap = lambda sec: add(np.zeros(int(sec * sr)))
k = Kokoro(".tts/kokoro-v1.0.onnx", ".tts/voices-v1.0.bin"); gap(.6)
for i, scene in enumerate(s["scenes"], 1):
    for j, l in enumerate(scene, 1):
        a, _ = k.create(l["say"], voice=s.get("voice", "af_heart"), speed=s.get("speed", 1.0), lang=s.get("lang", "en-us"))
        t = n / sr; add(a)
        cues.append(dict(scene=i, line=j, start=round(t, 2), end=round(n / sr, 2), text=l.get("show", l["say"]))); gap(.22 + l.get("pause", 0))
    gap(.55)
gap(1.2); w = np.concatenate(out); sf.write("narration.wav", w / abs(w).max() * .85, sr)
json.dump(dict(duration=round(n / sr, 2), lines=cues), open("cues.json", "w"), indent=1)
for c in cues:
    print(c["scene"], c["line"], c["start"], c["end"], c["text"], "  <-- over 80 characters" if len(c["text"]) > 80 else "")
print("total", round(n / sr, 2), "seconds")
