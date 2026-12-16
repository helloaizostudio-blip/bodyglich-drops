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
ep.v2 = dict(hook=('YOUR PARENTS', 'LIED ABOUT', 'SUGAR'), hook_sub='IT DOES NOT MAKE KIDS HYPER', hook_dur=ep.line(1) - 0.05)
ep.sound(0.05, 'thud'); ep.sound(0.35, 'thud'); ep.sound(0.65, 'thud')
build(ep, [
 (1, 'point', dict(pill='THE SUGAR RUSH?', icon=cake, stamp='MYTH', stamp_word=('hyper', 1))),
 (2, 'smug', dict(big='PARENTS: ANGRY', big_size=86, color=RED)),
 (3, 'thinking', dict(big='16 STUDIES', big_word=('dozen', 3), sub='DOUBLE BLIND')),
 (4, 'skeptic', dict(pill='SUGAR vs FAKE SWEETENER', big='NOBODY KNEW', big_size=88)),
 (5, 'shrug', dict(stamp='SAME BEHAVIOUR', stamp_size=100, stamp_color=GREEN, stamp_word=('same', 5))),
 (6, 'excited', dict(big='THE WILD PART', color=YELLOW)),
 (7, 'point', dict(pill='PARENTS WERE TOLD: SUGAR', pill_size=36, icon=cake)),
 (8, 'shocked', dict(stamp='ZERO SUGAR', stamp_word=('none', 8))),
 (9, 'facepalm', dict(big='"WAY MORE HYPER"', big_size=82, color=(255, 120, 200))),
 (10, 'smug', dict(big="IT'S IN THEIR HEADS", big_size=76)),
 (11, 'skeptic', dict(big='AGREE?', big_y=330, color=GREEN, sub='OR STILL BLAMING THE CAKE?', sub_word=('blaming', 11))),
])
ep.cli()
