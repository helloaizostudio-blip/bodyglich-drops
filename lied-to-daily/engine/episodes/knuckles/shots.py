import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2])); sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import *; from _cards import build
from PIL import ImageDraw
ep = Episode(Path(__file__).parent, ('CRACKING KNUCKLES', "DOESN'T CAUSE ARTHRITIS"), accent=(255, 170, 90))
def hand(p, t, T, cracked=True):
    d = ImageDraw.Draw(p)
    for i in range(4): d.rounded_rectangle([370 + i * 90, 300 - (i % 2) * 30, 440 + i * 90, 560], radius=34, fill=(245, 200, 160))
    d.rounded_rectangle([350, 520, 740, 760], radius=60, fill=(245, 200, 160))
def bubbles(p, t, T):
    d = ImageDraw.Draw(p)
    for i in range(7):
        r = 20 + (i * 13) % 40; x = 260 + i * 90; y = 520 - ((t * 120 + i * 50) % 300)
        d.ellipse([x - r, y - r, x + r, y + r], outline=(160, 220, 255), width=6)
build(ep, [
 (0, 'point', dict(pill='THE KNUCKLE MYTH', icon=hand, stamp='NO ARTHRITIS', stamp_word=('arthritis', 0))),
 (1, 'smug', dict(big='MUM WAS WRONG', big_size=86, color=RED)),
 (2, 'thinking', dict(pill='THE POP = GAS BUBBLES', icon=bubbles)),
 (3, 'excited', dict(pill='DR DONALD UNGER', big='LEFT HAND ONLY', big_size=84, big_word=('left', 3))),
 (4, 'shocked', dict(big='60 YEARS', big_word=('sixty', 4), sub='CRACKED EVERY DAY')),
 (5, 'shrug', dict(big='RIGHT HAND: NEVER', big_size=78, color=(150, 200, 255))),
 (6, 'thumbs', dict(stamp='NEITHER HAD ARTHRITIS', stamp_size=86, stamp_color=GREEN, stamp_word=('neither', 6))),
 (7, 'point', dict(pill='BIGGER STUDIES', big='SAME RATE', big_word=('same', 8))),
 (9, 'smug', dict(big='CRACK AWAY', color=GREEN)),
 (10, 'skeptic', dict(big='SATISFYING', big_y=330, big_size=90, color=GREEN, sub='OR MOST ANNOYING SOUND?', sub_word=('annoying', 10))),
])
ep.cli()
