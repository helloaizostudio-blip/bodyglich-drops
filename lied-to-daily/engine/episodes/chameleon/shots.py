import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2])); sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import *; from _cards import build
from PIL import ImageDraw
ep = Episode(Path(__file__).parent, ("CHAMELEONS DON'T", 'CHANGE COLOUR TO HIDE'), accent=(120, 230, 120))
def cham(p, t, T, col=(90, 200, 90)):
    d = ImageDraw.Draw(p)
    d.ellipse([330, 330, 720, 560], fill=col); d.ellipse([660, 330, 800, 450], fill=col)
    d.ellipse([735, 365, 770, 400], fill=WHITE); d.ellipse([748, 378, 762, 392], fill=BLACK)
    d.arc([230, 430, 380, 600], 90, 330, fill=col, width=26)
def cham_bright(p, t, T):
    import math; h = int(t * 120) % 360
    cham(p, t, T, col=(255, 150 + int(60 * math.sin(t * 3)), 40))
def cham_dark(p, t, T): cham(p, t, T, col=(70, 70, 60))
build(ep, [
 (0, 'point', dict(pill='THE HIDING MYTH', icon=cham, stamp='NOT TO HIDE', stamp_word=('hide', 0), stamp_y=640)),
 (1, 'smug', dict(big='CARTOONS LIED', big_size=90, color=RED)),
 (2, 'thinking', dict(pill='TINY CRYSTALS IN THE SKIN', pill_size=36, big='STRETCH & SQUEEZE', big_size=76, big_word=('stretch', 2))),
 (3, 'excited', dict(big='LIGHT BOUNCES', big_size=88, color=(120, 200, 255))),
 (4, 'shocked', dict(stamp='TO TALK', stamp_word=('talk', 4), stamp_color=GREEN)),
 (5, 'point', dict(icon=cham_bright, pill='BRIGHT = BACK OFF', pill_size=38)),
 (6, 'smug', dict(icon=cham_bright, pill='OR SHOWING OFF', pill_size=38)),
 (7, 'facepalm', dict(icon=cham_dark, pill='LOST THE FIGHT = DARK', pill_size=36)),
 (8, 'thinking', dict(big='TEMPERATURE', big_size=96, color=(255, 170, 90))),
 (9, 'skeptic', dict(big='SIDE EFFECT', big_size=96, sub='NOT THE REASON')),
 (10, 'skeptic', dict(big='HIDING?', big_y=330, color=GREEN, sub='BE HONEST BELOW', sub_word=('honest', 10))),
])
ep.cli()
