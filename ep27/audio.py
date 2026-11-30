"""Episode 27 "The Backbencher": the user's background track (numbers_temporex) under the whole video, a snore, chalk
scrapes on the board gags, class laughs, a record scratch on "ZERO?!", a ding when the principal hires Zash."""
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
rng = np.random.default_rng(127)
def chalk(d=0.45):
    x = hp_fast(noise(d), 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t_(d))); f = int(0.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); return x * 0.5
def snore(d=1.6):
    t = t_(d); return np.sin(2 * np.pi * 70 * t + 3 * np.sin(2 * np.pi * 35 * t)) * np.clip(np.sin(np.pi * t / d), 0, 1) ** 2 * 0.5


def build(m, tl):
    shots = tl['shots']; total = tl['dur']; seg = {s['id']: s for s in tl['segs']}
    def shot(n): return next(x for x in shots if x['name'] == n)
    E22.SONG = os.path.join(HERE, 'assets', 'numbers_temporex.mp3')
    m.put(E22.song(total), 0.0, E22.SONG_GAIN, bus='music')   # the user's track, in every video, start to end
    for s in shots:
        m.put(E22.softhit(), s['s'], 0.3); m.put(whoosh(0.22), max(0, s['s'] - 0.08), 0.07, pan=rng.uniform(-0.3, 0.3))
    m.put(snore(1.4), 0.0, 0.35); m.put(E22.slamdoor(), 0.05, 0.35)
    m.put(E22.laughs(1.2, 5), seg['dream']['end'] + 0.05, 0.35)
    m.put(chalk(0.6), shot('grimm_board')['s'] + 0.3, 0.5)
    m.put(E22.scratch(), seg['what']['start'] - 0.05, 0.35)
    m.put(chalk(0.5), shot('board_cut')['s'] + 0.6, 0.6); m.put(E22.pop(), shot('board_zero')['s'] + 0.1, 0.5)
    m.put(chalk(0.5), shot('board_three')['s'] + 0.2, 0.6); m.put(E22.pop(), shot('board_three')['s'] + 0.8, 0.5)
    m.put(E22.laughs(1.4, 7), shot('class_wow')['s'] + 0.1, 0.4)
    m.put(E22.boom(1.4), seg['door']['start'] - 0.1, 0.35)
    m.put(E22.ding(), seg['hired']['end'] + 0.05, 0.35); m.put(shimmer(1.6), seg['hired']['end'], 0.3)
    m.put(A.bonk(), shot('end_card')['s'] + 0.5, 0.5)


def mix(tl_path, voice_path, out_path):
    A.build_score = lambda m, tl: build(m, tl)
    A.build_sfx = lambda m, tl: None
    A.mix(tl_path, voice_path, out_path)
