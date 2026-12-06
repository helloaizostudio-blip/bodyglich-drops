import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('bulls')
_ar = {}
def arena():
    if 'a' not in _ar:
        im = bg((222, 184, 120), (190, 150, 92), grid=False); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, W, 210], fill=(96, 60, 52)); d.rectangle([0, 200, W, 228], fill=(150, 40, 40))
        import numpy as np; rng = np.random.default_rng(4)
        for j in range(260):
            x, y = rng.uniform(0, W), rng.uniform(15, 185); c = [(230, 200, 170), (200, 90, 80), (90, 120, 190), (240, 220, 120), (60, 50, 60)][j % 5]
            d.ellipse([x - 11, y - 11, x + 11, y + 11], fill=c)
        d.ellipse([200, 640, 1000, 760], fill=(176, 138, 84))
        _ar['a'] = im
    return _ar['a'].copy()

def sA(t, p):
    im = arena(); d = ImageDraw.Draw(im)
    cape(d, 300, 300, 230, 250, (220, 30, 40), t)
    bull(d, 780 - 30 * ease(p), 470, 150, face=-1, run=t * 3)
    stamp(im, 600, 650, 'MYTH', 130, RED, t - Wd('red'))
    return im

def sB(t, p):
    im = bg((70, 48, 42), (40, 26, 24), grid=False); d = ImageDraw.Draw(im)
    cx, cy = 470, 400
    d.ellipse([cx - 330, cy - 200, cx + 330, cy + 200], fill=(245, 240, 230), outline=(20, 12, 10), width=12)
    d.ellipse([cx - 150, cy - 150, cx + 150, cy + 150], fill=(95, 60, 35), outline=(20, 12, 10), width=8)
    d.rounded_rectangle([cx - 105, cy - 42, cx + 105, cy + 42], 40, fill=(8, 8, 8))
    d.ellipse([cx + 40, cy - 110, cx + 90, cy - 60], fill=(255, 255, 255))
    d.arc([cx - 360, cy - 300, cx + 360, cy + 200], 200, 340, fill=(20, 12, 10), width=26)
    k = popk(t, Wd('see') - 0.25)
    if k > 0:
        r = 85 * k; d.ellipse([900 - r, 400 - r, 900 + r, 400 + r], fill=(225, 30, 40), outline=(255, 255, 255), width=6)
        xmark(d, 900, 400, 105, (t - Wd('see')) / 0.3, col=(255, 255, 255), w=26)
    pill(im, 540, 90, "BULLS CAN'T SEE RED", 54, RED, k=popk(t, Wd("can't")))
    return im

def sC(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    d.line([(540, 60), (540, 720)], fill=(255, 255, 255), width=6)
    pill(im, 270, 100, 'YOU SEE', 50, BLACK, k=popk(t, Wd('bulls', 2)))
    cape(d, 270, 220, 250, 300, (220, 30, 40), t)
    k = popk(t, Wd('them') - 0.1)
    if k > 0:
        pill(im, 810, 100, 'BULL SEES', 50, BLACK, k=k)
        cape(d, 810, 220, 250 * k, 300 * k, (150, 140, 105), t, outline=(60, 55, 40))
    pill(im, 800, 660, 'DULL MUDDY GREY', 46, (120, 112, 85, 255), k=popk(t, Wd('dull')))
    return im

def sD(t, p):
    im = arena(); d = ImageDraw.Draw(im)
    sx = 300 + 90 * math.sin(t * 7)
    for j in range(3):
        ox = -math.copysign(1, math.cos(t * 7)) * (150 + j * 34)
        d.line([(sx + ox, 330 + j * 60), (sx + ox * 1.35, 330 + j * 60)], fill=(255, 255, 255), width=8)
    cape(d, sx, 290, 220, 240, (220, 30, 40), t * 1.5, amp=26)
    q = ease((t - Wd('charge') + 0.3) / 1.6)
    bull(d, lerp(1050, 640, q), 480, 150, face=-1, run=t * 14)
    pill(im, 560, 100, "IT'S THE MOVEMENT", 58, GREEN, k=popk(t, Wd('movement')))
    return im

def sE(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    pill(im, 540, 80, 'MYTHBUSTERS TESTED IT', 50, BLACK, k=popk(t, Wd('tested') - 0.5))
    for j, (col, cue) in enumerate([((220, 30, 40), Wd('red', 3)), ((40, 90, 220), Wd('blue')), ((245, 245, 240), Wd('white'))]):
        k = popk(t, cue - 0.05)
        if k > 0:
            cx = 240 + j * 300; cape(d, cx, 200, 210 * k, 250 * k, col, t + j)
            check(d, cx, 330, 60, (t - Wd('charged') - j * 0.18) / 0.3, col=(40, 220, 110), w=26)
    bull(d, 800, 520, 110, face=-1, run=t * 4)
    pill(im, 700, 700, 'CHARGED ALL 3', 54, RED, k=popk(t, Wd('three')))
    return im

def sF(t, p):
    im = arena(); d = ImageDraw.Draw(im)
    for j, (x, y) in enumerate([(850, 330), (975, 430)]):
        person(d, x + 14 * math.sin(t * 9 + j), y, 120, shirt=(60, 120, 220) if j else (240, 200, 60), run=t * 12 + j)
    q = ease((t - Wd('bull', 2) + 0.2) / 2.4)
    bull(d, lerp(-260, 620, q), 520, 140, face=1, run=t * 14)
    person(d, 330, 370, 170, shirt=(225, 30, 40))
    pill(im, 330, 120, 'STANDING STILL', 46, BLACK, k=popk(t, Wd('still')))
    stamp(im, 640, 300, 'IGNORED', 90, GREEN, t - Wd('past'), rot=-8)
    return im

def sG(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    cape(d, 300, 170, 290, 330, (220, 30, 40), t)
    pill(im, 780, 130, 'WHY RED?', 60, BLACK, k=popk(t, Wd('why') - 0.2))
    pill(im, 780, 300, '1. TRADITION', 52, (255, 255, 255, 255), fg=(15, 15, 15), k=popk(t, Wd('tradition')))
    pill(im, 760, 440, '2. HIDES THE BLOOD', 48, RED, k=popk(t, Wd('hides')))
    return im

def sH(t, p):
    im = arena(); d = ImageDraw.Draw(im)
    cape(d, 300, 300, 230, 250, (220, 30, 40), t); bull(d, 780, 470, 150, face=-1, run=t * 3)
    pill(im, 540, 110, 'THOUGHT IT WAS THE COLOUR?', 50, BLACK, k=popk(t, Wd('comment')))
    pill(im, 720, 650, 'COMMENT BELOW', 54, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.4))
    return im

c = lambda w, n=1: Wd(w, n) - 0.15
SHOTS = [(0, sA, 'point'), (c('they'), sB, 'shocked'), (c('bulls', 2), sC, 'skeptic'), (c('what'), sD, 'excited'),
         (c('mythbusters'), sE, 'point'), (c('then'), sF, 'shrug'), (c('so', 2), sG, 'thinking'), (c('comment'), sH, 'smug')]
E.run(["BULLS DON'T", 'HATE RED'], SHOTS, sys.argv, accent=(255, 80, 80), pose_cues=[(Wd('tradition'), 'point')],
      thuds=[Wd('red'), Wd('past')], pops=[Wd("can't"), Wd('them'), Wd('movement'), Wd('red', 3), Wd('blue'), Wd('white'), Wd('three'), Wd('still'), Wd('tradition'), Wd('hides'), Wd('comment')], key=0)
