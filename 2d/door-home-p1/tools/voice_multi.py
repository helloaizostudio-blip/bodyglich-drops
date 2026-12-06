"""Narration for $0 on this computer: Kokoro-82M text-to-speech (Apache-2.0) via kokoro-onnx. No account, no API.

  scripts/py scripts/voice.py <project>          script.json -> data/narration.wav + data/lines.json (exact line times)
  scripts/py scripts/voice.py --list             voices that narrate well
  scripts/py scripts/voice.py --download         only fetch the model files (~340 MB, once)

script.json: { "voice": "am_michael", "speed": 1.05, "lead": 0.45, "outro": 0.9, "gap": 0.32,
               "lines": [ { "text": "What if you swallow gum?", "caps": "...", "gap": 0.3 }, ... ] }
One line = one CUT, not one sentence: a sentence can run across several lines ("It slides down your throat and lands
in your stomach," / "where acid gets to work on it."). Lines are grouped into whole sentences and each sentence is
spoken in ONE pass, so the intonation flows naturally; then every cut inside a sentence is found in the audio (snapped
to the nearest pause, else placed by length). "gap" (on a sentence's last line) = the pause after that sentence.
Write numbers the way they're SAID. Then run words.py for the word timings.
"""
import argparse, json, os, re, sys, urllib.request
from pathlib import Path
import numpy as np
from scipy.io import wavfile

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
KDIR = HOME / 'kokoro'
FILES = {
    'kokoro-v1.0.onnx': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx',
    'voices-v1.0.bin': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin',
}
GOOD = {
    'am_michael': 'US male, steady explainer (default)', 'am_puck': 'US male, lively, playful', 'am_fenrir': 'US male, deeper',
    'am_onyx': 'US male, low', 'af_heart': 'US female, warm (best overall)', 'af_bella': 'US female, bright',
    'af_nicole': 'US female, soft and close', 'bm_george': 'UK male, documentary', 'bm_fable': 'UK male, storyteller',
    'bf_emma': 'UK female, calm',
}
SR = 24000


def ensure_models():
    KDIR.mkdir(parents=True, exist_ok=True)
    for name, url in FILES.items():
        p = KDIR / name
        if p.exists() and p.stat().st_size > 1_000_000: continue
        print(f'downloading {name} (once)...', flush=True)
        tmp = p.with_suffix('.part'); urllib.request.urlretrieve(url, tmp); tmp.rename(p)


def trim(x, thr=0.008):
    """cut leading/trailing silence so line start/end times are exact"""
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x
    a = max(0, idx[0] - int(0.01 * SR)); b = min(len(x), idx[-1] + int(0.03 * SR)); return x[a:b]


def silences(x, thr=0.012, min_len=0.06):
    """pauses inside speech: [(start_s, end_s)] where the 10 ms RMS stays under thr for >= min_len"""
    hop = int(0.01 * SR); n = len(x) // hop
    rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1)); quiet = rms < thr * np.abs(x).max()
    out, st = [], None
    for f, q in enumerate(quiet):
        if q and st is None: st = f
        if (not q or f == n - 1) and st is not None:
            if (f - st) * 0.01 >= min_len: out.append((st * 0.01, f * 0.01))
            st = None
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project', nargs='?'); ap.add_argument('--list', action='store_true'); ap.add_argument('--download', action='store_true')
    ap.add_argument('--voice'); ap.add_argument('--speed', type=float)
    a = ap.parse_args()
    if a.list:
        for k, v in GOOD.items(): print(f'{k:12s} {v}')
        return
    ensure_models()
    if a.download: return
    if not a.project: ap.error('project folder missing')
    from kokoro_onnx import Kokoro
    P = Path(a.project); S = json.loads((P / 'script.json').read_text())
    from scipy import signal as _sg
    VO = S.get('voices', {}); voice = 'multi'; speed = S.get('speed', 1.0)
    k = Kokoro(str(KDIR / 'kokoro-v1.0.onnx'), str(KDIR / 'voices-v1.0.bin'))
    cache = {}
    def say_as(text, who):
        key = (text, who)
        if key in cache: return cache[key]
        v = VO.get(who, {}); vn = v.get('voice', 'am_michael'); p = float(v.get('pitch', 1.0)); sp = float(v.get('speed', speed))
        x = np.asarray(k.create(text, voice=vn, speed=sp / p, lang='en-gb' if vn.startswith('b') else 'en-us')[0], dtype=np.float64)
        if abs(p - 1) > 1e-3: x = _sg.resample_poly(x, 100, int(round(100 * p)))
        x = trim(x); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.09 * float(v.get('gain', 1.0))
        cache[key] = x; return x
    WHO = [None]
    say = lambda text: say_as(text, WHO[0])
    # every line is spoken by its own character; each SENTENCE in a line is one pass, so sentence times are exact
    out = [np.zeros(int(S.get('lead', 0.4) * SR))]; t = len(out[0]) / SR; lines = []; words = []
    nrm = lambda w: re.sub(r'[^a-z0-9]+', '', w.lower())
    for i, ln in enumerate(S['lines']):
        who = ln.get('who', 'N'); sents = [x for x in re.findall(r'[^.?!]+[.?!]*', ln['text']) if nrm(x)]
        t0 = t
        for j, sn in enumerate(sents):
            x = say_as(sn.strip(), who); n = len(x) / SR
            toks = [w for w in sn.split() if nrm(w)]
            wts = [len(nrm(w)) + 2.0 + (3.0 if w.endswith(',') and q < len(toks) - 1 else 0) for q, w in enumerate(toks)]; tot = sum(wts); c = t
            for w, wt in zip(toks, wts):
                d = n * wt / tot; sp = n * (len(nrm(w)) + 2.0) / tot
                words.append({'w': w, 'line': i, 's': round(c, 3), 'e': round(c + sp * 0.95, 3)}); c += d
            out.append(x); t += n
            if j < len(sents) - 1: pz = np.zeros(int(float(ln.get('pause', 0.14)) * SR)); out.append(pz); t += len(pz) / SR
        lines.append({'i': i, 'text': ln['text'], 'start': round(t0, 3), 'end': round(t, 3)})
        print(f'{i:2d} {t0:6.2f}-{t:6.2f}  {who}: {ln["text"]}', flush=True)
        gap = np.zeros(int(float(ln.get('gap', S.get('gap', 0.3))) * SR)); out.append(gap); t += len(gap) / SR
    outro = np.zeros(int(float(S.get('outro', 0.9)) * SR)); out.append(outro)
    y = np.concatenate(out); y = np.tanh(y * 2.2) / 2.2; y = y / (np.abs(y).max() + 1e-9) * 0.9
    (P / 'data').mkdir(exist_ok=True)
    wavfile.write(P / 'data/narration.wav', SR, (y * 32767).astype(np.int16))
    dur = len(y) / SR
    (P / 'data/lines.json').write_text(json.dumps({'duration': round(dur, 3), 'voice': voice, 'speed': speed, 'lines': lines}, indent=1))
    (P / 'data/words.json').write_text(json.dumps(words, indent=1))
    print(f'data/narration.wav ({dur:.2f} s, {voice} x{speed}) + data/lines.json. Next: words.py')


if __name__ == '__main__':
    main()
