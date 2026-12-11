"""Episode 26 "10 Seconds": the user's background track (numbers_temporex) under the whole video, a clock tick on every
second of the countdown, a door slam, a record scratch on "out of fifty", a boom on "twelve", a slipper whack at the end."""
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
rng = np.random.default_rng(126)
def tick():
    t = t_(0.09); return np.sin(2 * np.pi * 2100 * t) * np.exp(-t * 70) * 0.8 + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 50) * 0.4


def build(m, tl):
    shots = tl['shots']; total = tl['dur']; seg = {s['id']: s for s in tl['segs']}
    def shot(n): return next(x for x in shots if x['name'] == n)
    E22.SONG = os.path.join(HERE, 'assets', 'numbers_temporex.mp3')
    m.put(E22.song(total), 0.0, E22.SONG_GAIN, bus='music')   # the user's track, in every video, start to end
    for s in shots:
        m.put(E22.softhit(), s['s'], 0.3); m.put(whoosh(0.22), max(0, s['s'] - 0.08), 0.07, pan=rng.uniform(-0.3, 0.3))
    door = seg['door']['start']
    for k in range(10):                                   # one tick per countdown second, faster as it runs out
        m.put(tick(), door * k / 10, 0.45 + 0.03 * k)
    m.put(E22.slamdoor(), door - 0.05, 0.7)
    m.put(E22.squeak(), shot('pillow_hide')['s'] + 0.6, 0.35)
    m.put(E22.squeak(), shot('marker_fix')['s'] + 0.9, 0.35)
    m.put(E22.scratch(), seg['fifty']['end'] + 0.05, 0.4)
    m.put(E22.boom(1.6), seg['twelve']['end'] - 0.1, 0.5)
    m.put(E22.punch(), shot('slipper_end')['s'] + 0.6, 0.6); m.put(E22.punch(), shot('slipper_end')['s'] + 0.85, 0.5)
    m.put(E22.ding(), shot('end_card')['s'] + 0.6, 0.3)


def mix(tl_path, voice_path, out_path):
    A.build_score = lambda m, tl: build(m, tl)
    A.build_sfx = lambda m, tl: None
    A.mix(tl_path, voice_path, out_path)
