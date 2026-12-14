import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, '.')
from script import LINES
from kokoro_onnx import Kokoro
k = Kokoro('/home/claude/kokoro/kokoro-v1.0.onnx', '/home/claude/kokoro/voices-v1.0.bin')
t = 0.15; tl = []; clips = []; SR = 24000
GAP = {"s05": 0.5, "s06": 0.6, "s07": 0.8, "s09": 0.6, "s10": 0.6, "s11": 0.35}
for i, (sid, text) in enumerate(LINES):
    y, sr = k.create(text, voice='am_echo', speed=1.08, lang='en-us')
    nz = np.where(np.abs(y) > 0.01)[0]; y = y[max(0, nz[0] - 600): nz[-1] + 1500]
    gap = GAP.get(sid, 0.16)
    tl.append({"id": sid, "text": text, "start": round(t, 3), "end": round(t + len(y) / sr, 3)})
    clips += [y, np.zeros(int(gap * sr), dtype=y.dtype)]
    t += len(y) / sr + gap
v = np.concatenate([np.zeros(int(0.15 * SR), dtype=np.float32)] + clips + [np.zeros(int(1.0 * SR), dtype=np.float32)])
sf.write('voice/voice.wav', v, SR)
json.dump(tl, open('voice/timeline.json', 'w'), indent=1)
for s in tl: print(s['id'], s['start'], s['end'], s['text'])
print('total', len(v) / SR)
