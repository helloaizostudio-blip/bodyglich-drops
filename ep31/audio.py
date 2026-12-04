"""Episode 31 "Your Shadow Leaves When You Lie": the user's background track (numbers_temporex) under the whole video
(kept lower for the sad story), soft piano under the narration, whoosh when the shadow runs, heartbeat at 11:58,
a deep clock bell at 12:00, rumbles when the hands come."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'sample'))
import audio_sample as A
from audio_sample import SR, t_, whoosh, shimmer
import importlib.util
def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
E22 = _load('ep22audio', os.path.join(HERE, '..', 'ep22', 'audio.py'))
rng = np.random.default_rng(131)
def bell():
    t = t_(4.0); f = 196.0
    s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for a, r, d in [(1, 1, 0.8), (0.6, 2.0, 1.2), (0.4, 2.76, 1.6), (0.25, 5.4, 2.5)])
    return s / 2.2
def rumble(d):
    t = t_(d); n = rng.standard_normal(len(t)); k = np.exp(-np.linspace(0, 6, 400)); n = np.convolve(n, k / k.sum(), 'same')
    env = np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4); return n * env * 3.0


def build(m, tl):
    shots = tl['shots']; total = tl['dur']; seg = {s['id']: s for s in tl['segs']}
    def shot(n): return next(x for x in shots if x['name'] == n)
    E22.SONG = os.path.join(HERE, 'assets', 'numbers_temporex.mp3')
    m.put(E22.song(total) * 0.75, 0.0, E22.SONG_GAIN, bus='music')       # the user's track, in every video, start to end
    need = total + 1.0; pl = 2.4 * np.ceil(need / 2.4) - 0.01
    pn = E22.piano(pl, seg['scared']['start'])[:int((total + 0.3) * SR)]; f = int(0.8 * SR); pn[:f] *= np.linspace(0, 1, f)
    m.put(pn, 0.0, 0.3, bus='music')
    for s in shots:
        m.put(E22.softhit(), s['s'], 0.18); m.put(whoosh(0.22), max(0, s['s'] - 0.08), 0.05, pan=rng.uniform(-0.3, 0.3))
    lie = next(w['s'] for w in seg['hook']['words'] if w['w'].lower().startswith('lie'))
    m.put(whoosh(0.6), lie + 0.05, 0.35)
    m.put(rumble(2.0), shot('hands_drag')['s'], 0.25)
    m.put(E22.scratch(), shot('cls_window')['s'], 0.25)
    for k in range(6): m.put(A.heartbeat(), shot('clock_1158')['s'] + k * 0.7, 0.55)
    m.put(rumble(2.4), shot('hands_crawl')['s'], 0.22)
    m.put(whoosh(0.8), seg['first']['start'], 0.3); m.put(shimmer(1.4), seg['first']['start'] + 1.2, 0.25)
    m.put(bell(), shot('bell_12')['s'], 0.6)
    m.put(rumble(1.8), shot('hands_grab')['s'], 0.25)


def mix(tl_path, voice_path, out_path):
    A.build_score = lambda m, tl: build(m, tl)
    A.build_sfx = lambda m, tl: None
    A.mix(tl_path, voice_path, out_path)
