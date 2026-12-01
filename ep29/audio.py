"""Episode 29 "20 Rupees": the user's background track (numbers_temporex) under the whole video (a little lower from
Day 40 on), soft piano for the emotional half, a tape-rewind sweep on every DAY jump, rain, a coin ding, a pop on x3000."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'sample'))
import audio_sample as A
from audio_sample import SR, t_, whoosh, shimmer, noise, hp_fast
import importlib.util
def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
E22 = _load('ep22audio', os.path.join(HERE, '..', 'ep22', 'audio.py'))
rng = np.random.default_rng(129)
def rewind(d=0.6):
    t = t_(d); f = 900 * np.exp(-t * 3.2) + 180; ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sign(np.sin(ph)) * 0.25 + 0.5 * hp_fast(noise(d), 1500)) * np.clip(t / 0.05, 0, 1) * np.clip((d - t) / 0.15, 0, 1); return x * 0.6
def rain(d):
    x = hp_fast(noise(d), 900) * 0.35; f = int(0.4 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); return x


def build(m, tl):
    shots = tl['shots']; total = tl['dur']; seg = {s['id']: s for s in tl['segs']}
    def shot(n): return next(x for x in shots if x['name'] == n)
    E22.SONG = os.path.join(HERE, 'assets', 'numbers_temporex.mp3')
    song = E22.song(total); turn = seg['rain']['start']
    env = np.ones(len(song)); a = int(turn * SR); r = int(1.2 * SR); env[a:a + r] = np.linspace(1, 0.65, r)[:len(env[a:a + r])]; env[a + r:] = 0.65
    m.put(song * env, 0.0, E22.SONG_GAIN, bus='music')       # the user's track, in every video, start to end
    pn = E22.piano(2.4 * np.ceil((total - turn + 3) / 2.4) - 0.01, seg['wait']['start'] - turn)[:int((total - turn + 0.5) * SR)]; f = int(1.0 * SR); pn[:f] *= np.linspace(0, 1, f)
    m.put(pn, turn - 0.4, 0.3, bus='music')
    for s in shots:
        if not s['name'].startswith('rewind'):
            m.put(E22.softhit(), s['s'], 0.25); m.put(whoosh(0.22), max(0, s['s'] - 0.08), 0.06, pan=rng.uniform(-0.3, 0.3))
        else:
            m.put(rewind(0.6), max(0, s['s'] - 0.1), 0.5)
    m.put(E22.pop(), shot('zash_flat')['s'] + 1.0, 0.45)
    m.put(E22.scratch(), shot('cls_caught')['s'] - 0.05, 0.3)
    m.put(rain(shot('tobi_rain')['e'] - shot('rewind3')['s']), shot('rewind3')['s'], 0.35)
    m.put(E22.ding(), shot('hall_day1')['s'] + 1.0, 0.35)
    m.put(shimmer(1.6), seg['wait']['start'] + 1.2, 0.3)
    m.put(shimmer(2.0), seg['keep']['start'], 0.3)
    m.put(E22.ding(), shot('end_card')['s'] + 0.9, 0.3)


def mix(tl_path, voice_path, out_path):
    A.build_score = lambda m, tl: build(m, tl)
    A.build_sfx = lambda m, tl: None
    A.mix(tl_path, voice_path, out_path)
