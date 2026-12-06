"""Assemble ElevenLabs line clips (el/NN.mp3) into data/narration.wav + lines.json + words.json (same format as voice_multi)."""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
P = Path(sys.argv[1]); EL = Path(sys.argv[2]); SR = 24000
S = json.loads((P / 'script.json').read_text())
nrm = lambda w: re.sub(r'[^a-z0-9]+', '', w.lower())
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)
def tempo(x, k):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={k}', '-f', 'f64le', '-'], input=x.astype(np.float64).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(r, dtype=np.float64).copy()
def squeeze(x, cap=0.2):
    out, last = [], 0
    for a, b in pauses(x, 0.12):
        if b - a > cap: out.append(x[last:int((a + cap / 2) * SR)]); last = int((b - cap / 2) * SR)
    out.append(x[last:]); return np.concatenate(out)
def trim(x, thr=0.02):
    m = np.abs(x).max(); idx = np.where(np.abs(x) > thr * m)[0]
    return x[max(0, idx[0] - int(0.015 * SR)):min(len(x), idx[-1] + int(0.06 * SR))]
def pauses(x, min_len=0.16):
    hop = int(0.01 * SR); n = len(x) // hop; rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1)); q = rms < 0.035 * rms.max()
    out, st = [], None
    for f, v in enumerate(q):
        if v and st is None: st = f
        if (not v or f == n - 1) and st is not None:
            if (f - st) * 0.01 >= min_len and st > 5 and f < n - 5: out.append((st * 0.01, f * 0.01))
            st = None
    return out
GAIN = {'K': 1.1}; TEMPO = 1.12; GAPK = 0.75
out = [np.zeros(int(S.get('lead', 0.3) * SR))]; t = len(out[0]) / SR; lines = []; words = []
for i, ln in enumerate(S['lines']):
    x = tempo(squeeze(trim(load(EL / f'{i:02d}.mp3'))), TEMPO); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.09 * GAIN.get(ln.get('who'), 1.0); n = len(x) / SR
    sents = [s for s in re.findall(r'[^.?!]+[.?!]*', ln['text']) if nrm(s)]
    ps = sorted(pauses(x, 0.1), key=lambda p: p[0] - p[1])[:len(sents) - 1]; ps.sort()
    if len(ps) == len(sents) - 1: segs = [(a, b) for a, b in zip([0.0] + [p[1] for p in ps], [p[0] for p in ps] + [n])]
    else:                                                    # no clear pause found: split by length
        L = np.cumsum([0] + [len(nrm(s)) + 3 for s in sents]) / sum(len(nrm(s)) + 3 for s in sents) * n; segs = list(zip(L[:-1], L[1:]))
    for sn, (a, b) in zip(sents, segs):
        toks = [w for w in sn.split() if nrm(w)]; wts = [len(nrm(w)) + 2.0 + (3.0 if w.endswith(',') and q < len(toks) - 1 else 0) for q, w in enumerate(toks)]; tot = sum(wts); c = t + a
        for w, wt in zip(toks, wts):
            d = (b - a) * wt / tot; sp = (b - a) * (len(nrm(w)) + 2.0) / tot
            words.append({'w': w, 'line': i, 's': round(c, 3), 'e': round(c + sp * 0.95, 3)}); c += d
    lines.append({'i': i, 'text': ln['text'], 'start': round(t, 3), 'end': round(t + n, 3)})
    print(f'{i:2d} {t:6.2f}-{t + n:6.2f} ({len(ps)} pauses) {ln["text"]}')
    gap = np.zeros(int(float(ln.get('gap', S.get('gap', 0.2))) * GAPK * SR)); out += [x, gap]; t += n + len(gap) / SR
out.append(np.zeros(int(3.0 * SR)))
y = np.concatenate(out); y = np.tanh(y * 2.2) / 2.2; y = y / (np.abs(y).max() + 1e-9) * 0.9
wavfile.write(P / 'data/narration.wav', SR, (y * 32767).astype(np.int16)); dur = len(y) / SR
(P / 'data/lines.json').write_text(json.dumps({'duration': round(dur, 3), 'voice': 'elevenlabs', 'lines': lines}, indent=1))
(P / 'data/words.json').write_text(json.dumps(words, indent=1)); print(f'{dur:.2f} s')
