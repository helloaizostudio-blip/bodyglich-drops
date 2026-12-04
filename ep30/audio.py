"""Episode 30 "Role Swap": the user's background track (numbers_temporex) under the whole video, plus hits on cuts,
record scratch on the hair joke, door slam when Mom storms in, shimmer on "my rules", ding on the end card."""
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
rng = np.random.default_rng(130)


def build(m, tl):
    shots = tl['shots']; total = tl['dur']; seg = {s['id']: s for s in tl['segs']}
    def shot(n): return next(x for x in shots if x['name'] == n)
    E22.SONG = os.path.join(HERE, 'assets', 'numbers_temporex.mp3')
    m.put(E22.song(total), 0.0, E22.SONG_GAIN, bus='music')       # the user's track, in every video, start to end
    for s in shots:
        m.put(E22.softhit(), s['s'], 0.25); m.put(whoosh(0.22), max(0, s['s'] - 0.08), 0.06, pan=rng.uniform(-0.3, 0.3))
    m.put(E22.buzz(0.4), 0.05, 0.2)
    m.put(E22.scratch(), seg['sharma']['words'][-1]['s'] - 0.05, 0.35)
    m.put(E22.slamdoor(), shot('mom_storm')['s'] + 0.02, 0.35)
    m.put(shimmer(1.4), seg['rules']['start'] + 0.2, 0.3)
    m.put(E22.ding(), shot('end_card')['s'] + 0.9, 0.3)


def mix(tl_path, voice_path, out_path):
    A.build_score = lambda m, tl: build(m, tl)
    A.build_sfx = lambda m, tl: None
    A.mix(tl_path, voice_path, out_path)
