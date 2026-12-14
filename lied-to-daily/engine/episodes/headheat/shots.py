import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2])); sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import *; from _cards import build
from PIL import ImageDraw
ep = Episode(Path(__file__).parent, ("YOU DON'T LOSE MOST", 'HEAT THROUGH YOUR HEAD'), accent=(120, 200, 255))
def body(p, t, T, hot_head=True):
    d = ImageDraw.Draw(p)
    d.ellipse([480, 190, 600, 310], fill=(255, 110, 80) if hot_head else (120, 170, 230))
    d.rounded_rectangle([450, 320, 630, 600], radius=40, fill=(90, 120, 170))
    d.rectangle([460, 600, 530, 820], fill=(70, 90, 140)); d.rectangle([550, 600, 620, 820], fill=(70, 90, 140))
build(ep, [
 (0, 'point', dict(pill='THE HAT MYTH', icon=body, stamp='NOT MOST', stamp_word=('most', 0), stamp_y=520)),
 (1, 'smug', dict(big='SORRY, GRANDMA', big_size=86, color=RED)),
 (2, 'thinking', dict(big='1950s', big_word=('nineteen', 2), sub='US ARMY EXPERIMENT')),
 (3, 'skeptic', dict(icon=body, sub='ARCTIC SUITS. NO HATS.', sub_word=('hats', 3))),
 (4, 'facepalm', dict(stamp='ONLY BARE PART', stamp_size=100, stamp_word=('only', 4))),
 (5, 'excited', dict(big='~10%', big_word=('ten', 5), sub='OF YOUR SURFACE')),
 (6, 'point', dict(big='~10% OF HEAT', big_size=96, big_word=('ten', 6), color=(120, 200, 255))),
 (7, 'thumbs', dict(big='COVER ANYTHING', big_size=86, color=GREEN)),
 (8, 'smug', dict(big='HAT = TROUSERS', big_size=86)),
 (9, 'skeptic', dict(big='HAT OR NO HAT?', big_y=360, big_size=90, color=GREEN, sub='FIGHT IT OUT BELOW', sub_word=('fight', 9))),
])
ep.cli()
