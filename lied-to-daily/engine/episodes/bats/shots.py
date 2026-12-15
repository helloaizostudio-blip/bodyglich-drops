import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2])); sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import *; from _cards import build
from PIL import ImageDraw
ep = Episode(Path(__file__).parent, ('BATS ARE', 'NOT BLIND'), accent=(190, 150, 255))
def bat(p, t, T):
    d = ImageDraw.Draw(p); import math
    f = 40 * math.sin(t * 8)
    d.polygon([(540, 420), (300, 330 - f), (360, 470), (430, 440)], fill=(60, 50, 80))
    d.polygon([(540, 420), (780, 330 - f), (720, 470), (650, 440)], fill=(60, 50, 80))
    d.ellipse([480, 370, 600, 500], fill=(80, 70, 100))
    d.polygon([(495, 385), (505, 330), (525, 380)], fill=(80, 70, 100)); d.polygon([(555, 380), (575, 330), (585, 385)], fill=(80, 70, 100))
    for x in (515, 565): d.ellipse([x - 12, 410, x + 12, 434], fill=(255, 220, 80)); d.ellipse([x - 5, 416, x + 5, 428], fill=BLACK)
def waves(p, t, T):
    bat(p, t, T); d = ImageDraw.Draw(p)
    for k in range(4):
        r = 80 + ((t * 200 + k * 90) % 360)
        d.arc([540 - r, 435 - r, 540 + r, 435 + r], 300, 60, fill=(160, 220, 255), width=5)
build(ep, [
 (0, 'point', dict(pill='BLIND AS A BAT?', icon=bat, stamp='NOT BLIND', stamp_word=('blind', 0), stamp_y=640)),
 (1, 'smug', dict(big='JUST WRONG', big_size=96, color=RED)),
 (2, 'excited', dict(icon=bat, pill='EVERY SPECIES CAN SEE', pill_size=38)),
 (3, 'thinking', dict(big='BIG EYES', big_size=100, sub='FRUIT BATS SEE GREAT')),
 (4, 'shocked', dict(big='BETTER THAN US', big_size=86, sub='IN DIM LIGHT', color=(190, 150, 255))),
 (5, 'point', dict(icon=waves, pill='ECHOLOCATION', pill_size=40)),
 (6, 'excited', dict(icon=waves, pill='SHOUT. LISTEN. MAP.', pill_size=40)),
 (7, 'skeptic', dict(stamp='EXTRA SENSE', stamp_word=('extra', 7), stamp_color=GREEN)),
 (8, 'shocked', dict(big='ULTRAVIOLET', big_size=96, color=(190, 150, 255))),
 (9, 'smug', dict(big='A COMPLIMENT', big_size=96, color=GREEN)),
 (10, 'thumbs', dict(big='NEXT MYTH?', big_y=330, color=YELLOW, sub='TELL ME BELOW', sub_word=('tell', 10))),
])
ep.cli()
