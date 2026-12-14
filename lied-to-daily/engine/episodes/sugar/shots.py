import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2])); sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import *; from _cards import build
from PIL import ImageDraw
ep = Episode(Path(__file__).parent, ("SUGAR DOESN'T MAKE", 'KIDS HYPER'), accent=(255, 120, 200))
def cake(p, t, T):
    d = ImageDraw.Draw(p)
    d.rectangle([340, 420, 740, 640], fill=(250, 200, 220)); d.rectangle([340, 400, 740, 440], fill=(255, 255, 255))
    for x in (440, 540, 640):
        d.rectangle([x - 8, 320, x + 8, 400], fill=(120, 190, 255)); d.ellipse([x - 12, 290, x + 12, 325], fill=(255, 200, 60))
build(ep, [
 (0, 'point', dict(pill='THE SUGAR RUSH?', icon=cake, stamp='MYTH', stamp_word=('hyper', 0))),
 (1, 'smug', dict(big='PARENTS: ANGRY', big_size=86, color=RED)),
 (2, 'thinking', dict(big='16 STUDIES', big_word=('dozen', 2), sub='DOUBLE BLIND')),
 (3, 'skeptic', dict(pill='SUGAR vs FAKE SWEETENER', big='NOBODY KNEW', big_size=88)),
 (4, 'shrug', dict(stamp='SAME BEHAVIOUR', stamp_size=100, stamp_color=GREEN, stamp_word=('same', 4))),
 (5, 'excited', dict(big='THE WILD PART', color=YELLOW)),
 (6, 'point', dict(pill='PARENTS WERE TOLD: SUGAR', pill_size=36, icon=cake)),
 (7, 'shocked', dict(stamp='ZERO SUGAR', stamp_word=('none', 7))),
 (8, 'facepalm', dict(big='"WAY MORE HYPER"', big_size=82, color=(255, 120, 200))),
 (9, 'smug', dict(big="IT'S IN THEIR HEADS", big_size=76)),
 (10, 'skeptic', dict(big='AGREE?', big_y=330, color=GREEN, sub='OR STILL BLAMING THE CAKE?', sub_word=('blaming', 10))),
])
ep.cli()
