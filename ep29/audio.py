"""Episode 28 "2 AM": the user's background track (numbers_temporex) under the whole video (a little lower in the
emotional half), soft piano from the reveal on, plus door, phone buzz, scooter, cycle bell, heartbeat, record scratch."""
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
rng = np.random.default_rng(128)
def bell():
    t = t_(0.8); return (np.sin(2 * np.pi * 2400 * t) + 0.6 * np.sin(2 * np.pi * 3100 * t)) * np.exp(-t * 6) * 0.5


def build(m, tl):
    shots = tl['shots']; total = tl['dur']; seg = {s['id']: s for s in tl['segs']}
    def shot(n): return next(x for x in shots if x['name'] == n)
    E22.SONG = os.path.join(HERE, 'assets', 'numbers_temporex.mp3')
    song = E22.song(total); turn = seg['why']['start']
    env = np.ones(len(song)); a = int(turn * SR); r = int(1.5 * SR); env[a:a + r] = np.linspace(1, 0.6, r)[:len(env[a:a + r])]; env[a + r:] = 0.6
    m.put(song * env, 0.0, E22.SONG_GAIN, bus='music')       # the user's track, in every video, start to end
    pn = E22.piano(total - turn + 30, seg['now']['start'] - turn)[:int((total - turn + 0.5) * SR)]; f = int(1.0 * SR); pn[:f] *= np.linspace(0, 1, f)
    m.put(pn, turn - 0.5, 0.32, bus='music')
    for s in shots:
        m.put(E22.softhit(), s['s'], 0.25); m.put(whoosh(0.22), max(0, s['s'] - 0.08), 0.06, pan=rng.uniform(-0.3, 0.3))
    m.put(E22.slamdoor(), 0.1, 0.3)
    m.put(E22.buzz(0.5), shot('phone_text')['s'] + 0.2, 0.3); m.put(E22.ding(), shot('phone_text')['s'] + 0.4, 0.25)
    m.put(E22.scratch(), seg['second']['start'] - 0.1, 0.35)
    m.put(E22.engine(2.2), shot('dad_scooter')['s'], 0.25)
    m.put(bell(), shot('zash_cycle')['s'] + 0.6, 0.35); m.put(bell(), shot('zash_cycle')['s'] + 1.1, 0.3)
    for k in range(5): m.put(A.heartbeat(), seg['sick']['start'] + k * 0.75, 0.5)
    m.put(E22.scratch(), seg['steve']['start'] - 0.1, 0.35)
    m.put(shimmer(1.4), seg['super']['start'], 0.25)
    m.put(shimmer(2.0), seg['end']['start'] + 0.5, 0.35)
    m.put(E22.ding(), shot('end_card')['s'] + 0.9, 0.3)


def mix(tl_path, voice_path, out_path):
    A.build_score = lambda m, tl: build(m, tl)
    A.build_sfx = lambda m, tl: None
    A.mix(tl_path, voice_path, out_path)
