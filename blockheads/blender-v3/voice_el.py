"""Fit the ElevenLabs take (one 64 s read) onto the picture timing of the Kokoro timeline."""
import json, numpy as np, soundfile as sf
y, SR = sf.read('../el/el.wav', dtype='float32')
old = json.load(open('voice_kokoro/timeline.json'))
# line id -> list of (start, end) speech parts in the take; gap = pause kept between parts
SEG = {'l01': [(0, 3.20)], 'l02': [(3.64, 5.51)], 'l03': [(6.14, 7.67)], 'l04': [(8.09, 9.84)], 'l05': [(10.33, 12.42)],
 'l06': [(12.93, 13.38), (14.03, 15.13)], 'l07': [(15.83, 17.70)], 'l08': [(18.30, 19.55)], 'l08b': [(20.03, 22.78)],
 'l09': [(23.62, 27.14)], 'l10': [(27.68, 30.87)], 'l11': [(31.39, 33.18)], 'l12': [(33.71, 35.50)],
 'l13': [(36.10, 37.29), (37.99, 39.38)], 'l13b': [(40.01, 41.83)], 'l14': [(44.57, 45.63)], 'l15': [(46.10, 47.81)],
 'l16': [(48.30, 49.41)], 'l17': [(49.89, 51.04)], 'l18': [(51.38, 52.59)], 'l19': [(53.08, 55.49)], 'l20': [(56.15, 57.60)],
 'l21': [(58.11, 59.66)], 'l22': [(59.98, 61.38)], 'l23': [(61.96, 64.05)]}
ERR = [(42.25, 42.59), (43.00, 43.33), (43.70, 44.05)]; ERR_T = [39.1, 39.58, 40.05]
PAD = 0.05
def cut(a, b):
    c = y[max(0, int((a - PAD) * SR)): int((b + PAD + 0.04) * SR)].copy()
    n = int(0.012 * SR); c[:n] *= np.linspace(0, 1, n); c[-n:] *= np.linspace(1, 0, n); return c
out = np.zeros(int(68.5 * SR), dtype=np.float32); tl = []
def put(c, t):
    i = int(t * SR); out[i:i + len(c)] += c
for k, s in enumerate(old):
    parts = [cut(a, b) for a, b in SEG[s['id']]]
    gap = np.zeros(int(0.22 * SR), dtype=np.float32)
    c = parts[0]
    for p in parts[1:]: c = np.concatenate([c, gap, p])
    nxt = old[k + 1]['start'] if k + 1 < len(old) else 65.0
    t = s['start']; end = t + len(c) / SR
    if s['id'] == 'l13b': end = 40.42
    elif end > nxt - 0.03: t = max(0.02, nxt - 0.03 - len(c) / SR); end = t + len(c) / SR   # start a touch early
    put(c, t)
    tl.append({'id': s['id'], 'text': s['text'], 'start': round(t, 3), 'end': round(end, 3)})
    print(s['id'], round(t, 2), round(end, 2), 'slot to', nxt, 'OVER' if (k and tl[-2]['end'] > t) else '')
for (a, b), t in zip(ERR, ERR_T): put(cut(a, b), t)
out /= max(1.0, np.abs(out).max())
sf.write('voice/voice.wav', out, SR); json.dump(tl, open('voice/timeline.json', 'w'), indent=1)
