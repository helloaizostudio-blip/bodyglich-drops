import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
import numpy as np
E.init('wall')
def space(t):
    im = bg((10, 12, 30), (2, 3, 10), grid=False); stars(ImageDraw.Draw(im), t=t); return im
HILL = (150, 140, 95)
RIDGE = [(0, 470), (150, 400), (300, 440), (470, 330), (640, 400), (800, 300), (960, 370), (1080, 330)]
def hills(blend=0.0, t=0):
    im = bg((150, 200, 240), (225, 238, 246), grid=False); d = ImageDraw.Draw(im)
    d.polygon([(0, 420), (180, 250), (380, 360), (560, 220), (760, 330), (920, 210), (1080, 300), (1080, 900), (0, 900)], fill=(120, 150, 115))
    d.polygon(RIDGE + [(1080, 900), (0, 900)], fill=HILL)
    d.polygon([(0, 700), (300, 600), (600, 680), (900, 590), (1080, 640), (1080, 900), (0, 900)], fill=(130, 122, 80))
    wc = mix((235, 225, 200), HILL, blend); oc = mix((70, 60, 45), HILL, blend)
    d.line(RIDGE, fill=oc, width=34, joint='curve'); d.line(RIDGE, fill=wc, width=22, joint='curve')
    for x, y in RIDGE[1:-1]:
        d.rectangle([x - 24, y - 46, x + 24, y + 14], fill=wc, outline=oc, width=5)
    return im

def sA(t, p):
    im = space(t); earth(im, 560, 470, 290); d = ImageDraw.Draw(im)
    pill(im, 560, 80, 'GREAT WALL FROM SPACE?', 50, BLACK, k=popk(t, Wd('great') - 0.2))
    stamp(im, 640, 620, 'NOPE', 140, RED, t - Wd('space'))
    return im

def sB(t, p):
    im = hills(); d = ImageDraw.Draw(im)
    q = ease((t - Wd('thousands') + 0.2) / 0.9)
    if q > 0: arrow(d, (540 - 440 * q, 160), (540 + 440 * q, 160), col=(255, 225, 60), w=14, head=40, both=True)
    pill(im, 560, 90, 'THOUSANDS OF KM LONG', 50, BLACK, k=popk(t, Wd('thousands')))
    return im

def sC(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    x0, x1, y0, y1 = 560, 820, 260, 580; st = (200, 185, 150); dk = (70, 60, 45)
    d.rectangle([x0, y0, x1, y1], fill=st, outline=dk, width=6)
    for j in range(5): d.rectangle([x0 + j * 56, y0 - 40, x0 + j * 56 + 36, y0], fill=st, outline=dk, width=5)
    for r in range(6):
        y = y0 + 50 + r * 50; d.line([(x0, y), (x1, y)], fill=dk, width=3)
        for q in range(5): d.line([(x0 + q * 60 + (30 if r % 2 else 0), y - 50), (x0 + q * 60 + (30 if r % 2 else 0), y)], fill=dk, width=3)
    person(d, 690, y0 - 130, 100, shirt=(225, 60, 60))
    k = ease((t - Wd('six') + 0.2) / 0.5)
    if k > 0: arrow(d, (690 - 130 * k, 640), (690 + 130 * k, 640), col=(255, 225, 60), w=12, head=34, both=True)
    pill(im, 690, 710, 'ONLY 6 M WIDE', 50, RED, k=popk(t, Wd('six')))
    return im

def sD(t, p):
    im = hills(blend=0.93 * ease((t - Wd('same') + 0.3) / 1.6)); pill(im, 560, 110, 'SAME COLOUR AS THE HILLS', 48, BLACK, k=popk(t, Wd('same')))
    return im

def sE(t, p):
    im = space(t); earth(im, 540, 1150, 620); d = ImageDraw.Draw(im)
    ix, iy = 540 + 30 * math.sin(t * 0.8), 200
    for sg in (-1, 1):
        d.rectangle([ix + sg * 50 - (90 if sg < 0 else 0), iy - 34, ix + sg * 50 + (90 if sg > 0 else 0), iy + 34], fill=(50, 90, 200), outline=(200, 220, 255), width=4)
    d.rounded_rectangle([ix - 50, iy - 22, ix + 50, iy + 22], 10, fill=(220, 220, 225), outline=(90, 90, 100), width=4)
    for y in range(250, 530, 36): d.line([(ix, y), (ix, y + 20)], fill=(255, 225, 60), width=6)
    pill(im, 560, 80, 'SPACE STATION', 50, BLACK, k=popk(t, Wd('from', 2) - 0.1))
    pill(im, 780, 380, '400 KM UP', 50, RED, k=popk(t, Wd('space', 2)))
    return im

def sF(t, p):
    im = bg((238, 228, 212), (214, 200, 180), grid=False); d = ImageDraw.Draw(im)
    d.rectangle([0, 600, W, 900], fill=(176, 146, 108))
    d.ellipse([70, 290, 230, 390], fill='white', outline=INK, width=7); d.ellipse([140, 305, 210, 375], fill=(70, 110, 160)); d.ellipse([162, 327, 190, 355], fill=(0, 0, 0))
    q = ease((t - Wd('from', 3) + 0.4) / 0.8)
    for x in range(260, int(260 + 600 * q), 40): d.line([(x, 340), (x + 22, 340)], fill=INK, width=7)
    d.line([(930, 318), (934, 340), (929, 362)], fill=INK, width=2, joint='curve')
    pill(im, 560, 240, '5 METRES AWAY', 46, BLACK, k=popk(t, Wd('five')))
    k = popk(t, Wd('hair') - 0.2)
    if k > 0:
        r = 115 * k; d.line([(880, 560), (1000, 700)], fill=(60, 50, 40), width=int(26 * k))
        d.ellipse([820 - r, 490 - r, 820 + r, 490 + r], fill=(250, 248, 240), outline=(60, 50, 40), width=12)
        d.line([(790, 490 - r * 0.7), (835, 490), (800, 490 + r * 0.7)], fill=INK, width=int(10 * k), joint='curve')
    pill(im, 600, 110, 'LIKE SPOTTING ONE HAIR', 50, RED, k=popk(t, Wd('single')))
    return im

def sG(t, p):
    im = space(t); d = ImageDraw.Draw(im); cx = 660
    d.rounded_rectangle([cx - 170, 430, cx + 170, 900], 70, fill=(240, 240, 245), outline=(120, 125, 140), width=8)
    d.rounded_rectangle([cx - 60, 560, cx + 60, 640], 12, fill=(200, 60, 60))
    d.ellipse([cx - 160, 150, cx + 160, 470], fill=(245, 245, 250), outline=(120, 125, 140), width=8)
    d.rounded_rectangle([cx - 115, 220, cx + 115, 390], 70, fill=(25, 35, 70), outline=(200, 170, 60), width=8)
    d.arc([cx - 90, 240, cx + 30, 340], 180, 270, fill=(160, 190, 255), width=10)
    pill(im, 470, 80, 'YANG LIWEI · 2003', 48, BLACK, k=popk(t, Wd('yang') - 0.3))
    bubble(im, 830, 300, "COULDN'T\nSEE IT.", 54, k=popk(t, Wd("couldn't") - 0.1))
    return im

_ci = {}
def sH(t, p):
    im = space(t); earth(im, 620, 520, 380, night=True); d = ImageDraw.Draw(im)
    if 'p' not in _ci:
        rng = np.random.default_rng(11); cl = [(430, 380), (560, 300), (700, 420), (820, 330), (640, 600), (480, 560), (850, 560)]
        _ci['c'] = cl; _ci['p'] = [(cx + rng.normal(0, 38), cy + rng.normal(0, 30), rng.uniform(2, 6)) for cx, cy in cl for _ in range(45)]
    k1 = ease((t - Wd('city') + 0.3) / 0.8)
    for j, (x, y, r) in enumerate(_ci['p']):
        if j / len(_ci['p']) < k1:
            a = 0.7 + 0.3 * math.sin(t * 4 + j); d.ellipse([x - r, y - r, x + r, y + r], fill=(int(255 * a), int(215 * a), int(90 * a)))
    k2 = ease((t - Wd('highways') + 0.3) / 0.8); cl = _ci['c']
    for j, (a, b) in enumerate([(0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (3, 6), (0, 5)]):
        if k2 > 0: d.line([cl[a], (lerp(cl[a][0], cl[b][0], k2), lerp(cl[a][1], cl[b][1], k2))], fill=(255, 190, 80), width=4)
    pill(im, 480, 110, 'CITY LIGHTS', 52, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('city')))
    pill(im, 800, 200, 'HIGHWAYS', 52, (255, 150, 50, 255), fg=(15, 15, 15), k=popk(t, Wd('highways')))
    return im

def sI(t, p):
    im = space(t); earth(im, 620, 440, 260)
    pill(im, 730, 650, 'FOLLOW FOR MORE', 50, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('follow')))
    return im

c = lambda w, n=1: Wd(w, n) - 0.15
SHOTS = [(0, sA, 'point'), (c('yes'), sB, 'skeptic'), (c('but'), sC, 'shrug'), (c('and'), sD, 'thinking'), (c('from', 2), sE, 'excited'),
         (c("that's"), sF, 'shocked'), (c('in'), sG, 'facepalm'), (c('what'), sH, 'point'), (c('follow'), sI, 'thumbs')]
E.run(['GREAT WALL FROM', 'SPACE? NOPE.'], SHOTS, sys.argv, accent=(255, 200, 80), pose_cues=[(Wd('not'), 'smug'), (Wd('yang'), 'point'), (Wd('admitted'), 'facepalm')],
      thuds=[Wd('space')], pops=[Wd('great'), Wd('thousands'), Wd('six'), Wd('same'), Wd('station'), Wd('five'), Wd('single'), Wd('yang'), Wd("couldn't"), Wd('city'), Wd('highways'), Wd('follow')], key=7)
