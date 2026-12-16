import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, '.')
from script import LINES
from kokoro_onnx import Kokoro
k = Kokoro('/home/claude/kokoro/kokoro-v1.0.onnx', '/home/claude/kokoro/voices-v1.0.bin')
SR = 24000; t = 0.1; tl = []; clips = [np.zeros(int(t * SR), dtype=np.float32)]
for sid, text, gap in LINES:
    voice, sp = ('bm_george', 0.95) if sid == 'l15' else ('am_echo', 1.08)
    y, sr = k.create(text, voice=voice, speed=sp, lang='en-us')
    nz = np.where(np.abs(y) > 0.01)[0]; y = y[max(0, nz[0] - 600): nz[-1] + 1500]
    if sid == 'l15': y = y * 0.9
    tl.append({"id": sid, "text": text, "start": round(t, 3), "end": round(t + len(y) / sr, 3)})
    clips += [y, np.zeros(int(gap * sr), dtype=y.dtype)]
    t += len(y) / sr + gap
v = np.concatenate(clips + [np.zeros(int(3.2 * SR), dtype=np.float32)])
sf.write('voice/voice.wav', v, SR)
json.dump(tl, open('voice/timeline.json', 'w'), indent=1)
for s in tl: print(s['id'], s['start'], s['end'], round(s['end']-s['start'],2), s['text'])
print('total', len(v) / SR)
