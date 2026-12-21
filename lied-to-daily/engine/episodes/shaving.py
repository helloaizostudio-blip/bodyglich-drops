import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('shaving')

SKIN = (236, 196, 160); HAIR = (60, 40, 30)

def razor(d, x, y, s, rot=0.0):
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    def P(px, py): return (x + px * ca - py * sa, y + px * sa + py * ca)
    d.polygon([P(-0.9 * s, -0.25 * s), P(0.9 * s, -0.25 * s), P(0.9 * s, 0.1 * s), P(-0.9 * s, 0.1 * s)], fill=(70, 120, 220), outline=(20, 30, 60))
    d.polygon([P(-0.85 * s, 0.1 * s), P(0.85 * s, 0.1 * s), P(0.85 * s, 0.2 * s), P(-0.85 * s, 0.2 * s)], fill=(220, 225, 235), outline=(90, 90, 100))
    d.polygon([P(-0.12 * s, -0.25 * s), P(0.12 * s, -0.25 * s), P(0.18 * s, -1.6 * s), P(-0.18 * s, -1.6 * s)], fill=(40, 60, 120), outline=(20, 30, 60))

def strand(d, x, base, h, w, tip='taper', col=HAIR):
    if tip == 'taper':
        d.polygon([(x - w / 2, base), (x + w / 2, base), (x + w * 0.1, base - h), (x - w * 0.1, base - h)], fill=col)
        d.polygon([(x - w * 0.1, base - h), (x + w * 0.1, base - h), (x, base - h - w * 1.8)], fill=col)
    else:
        d.rectangle([x - w / 2, base - h, x + w / 2, base], fill=col)
        d.line([(x - w / 2, base - h), (x + w / 2, base - h)], fill=(20, 12, 8), width=4)

def skin(im, top=560):
    d = ImageDraw.Draw(im); d.rectangle([0, top, W, PANEL_H], fill=SKIN); d.line([(0, top), (W, top)], fill=(190, 140, 110), width=6); return d

def sA(t, p):
    im = bg((40, 70, 110), (18, 30, 55), grid=False); d = skin(im, 600)
    for j in range(7): strand(d, 470 + j * 80, 600, 200 + 20 * (j % 3), 14)
    razor(d, 760, 330 + 15 * math.sin(t * 4), 150, rot=-10)
    stamp(im, 700, 690, 'MYTH', 130, RED, t - Wd('thicker') + 0.1, rot=-8)
    return im

def sB(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    k = popk(t, Wd('nineteen') - 0.2)
    if k > 0:
        L = Image.new('RGBA', (420, 420), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.rounded_rectangle([10, 40, 410, 410], 30, fill=(250, 250, 245), outline=(40, 40, 50), width=8)
        dl.rectangle([10, 40, 410, 130], fill=(220, 50, 50)); dl.text((210, 270), '1928', font=F900(130), fill=(25, 25, 35), anchor='mm')
        for x in (110, 310): dl.rounded_rectangle([x - 14, 10, x + 14, 70], 8, fill=(80, 80, 90))
        L = L.resize((int(420 * k), int(420 * k))); im.alpha_composite(L, (int(740 - L.width / 2), int(330 - L.height / 2)))
    pill(im, 700, 620, 'SCIENTISTS TESTED IT', 50, BLACK, k=popk(t, Wd('tested')))
    return im

def sC(t, p):
    im = bg()
    for j, (lab, w) in enumerate([('THICKNESS', 'thickness'), ('COLOUR', 'colour'), ('SPEED', 'speed')]):
        k = popk(t, Wd(w) - 0.1)
        if k <= 0: continue
        L = Image.new('RGBA', (560, 130), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.rounded_rectangle([6, 6, 554, 124], 30, fill=(250, 250, 245), outline=(40, 180, 95), width=8)
        dl.text((40, 65), 'SAME ' + lab, font=F900(52), fill=(25, 25, 35), anchor='lm')
        check(dl, 500, 65, 30, (t - Wd(w)) / 0.3, w=14)
        L = L.resize((max(1, int(560 * k)), max(1, int(130 * k)))); im.alpha_composite(L, (int(750 - L.width / 2), int(170 + j * 170 - L.height / 2)))
    return im

def sD(t, p):
    im = bg((40, 70, 110), (18, 30, 55), grid=False); d = skin(im, 600)
    for j in range(9): strand(d, 460 + j * 65, 600, 40, 16, tip='blunt')
    k = popk(t, Wd('so') - 0.1)
    if k > 0: txt(d, (740, 320), '?', max(10, int(300 * k)), fill=(255, 225, 60), stroke=10, sfill=(0, 0, 0))
    pill(im, 740, 90, 'THEN WHY DOES IT FEEL THICKER?', 40, BLACK, k=popk(t, Wd('why')))
    return im

def sE(t, p):
    im = bg((40, 70, 110), (18, 30, 55), grid=False); d = skin(im, 680)
    cut_y = 430
    strand(d, 600, 680, 520, 60, tip='taper', col=(80, 55, 40))
    q = ease((t - Wd('cuts') + 0.1) / 0.6)
    if q < 1:
        strand(d, 860, 680, 520, 60, tip='taper', col=(80, 55, 40))
    else:
        strand(d, 860, 680, 680 - cut_y, 60, tip='blunt', col=(80, 55, 40))
    if 0 < q < 1: razor(d, lerp(1060, 700, q), cut_y + 40, 90, rot=0)
    if q >= 1: d.line([(780, cut_y), (940, cut_y)], fill=(255, 225, 60), width=4)
    pill(im, 600, 120, 'NATURAL: TAPERED', 40, GREEN, k=popk(t, Wd('tapered') - 0.3))
    pill(im, 860, 360, 'SHAVED: BLUNT', 40, RED, k=popk(t, Wd('blunt')))
    return im

def sF(t, p):
    im = bg((40, 70, 110), (18, 30, 55), grid=False); d = skin(im, 200)
    import numpy as np
    rng = np.random.default_rng(5)
    for j in range(180):
        x, y = rng.uniform(460, 1060), rng.uniform(230, 640)
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(70, 50, 40))
    pill(im, 760, 120, 'FEELS COARSE', 50, BLACK, k=popk(t, Wd('coarse')))
    pill(im, 720, 660, 'LOOKS DARKER ON SKIN', 44, RED, k=popk(t, Wd('darker')))
    return im

def sG(t, p):
    im = bg((40, 70, 110), (18, 30, 55), grid=False); d = ImageDraw.Draw(im)
    razor(d, 780, 360, 150, rot=-15)
    pill(im, 740, 620, 'BELIEVED IT?', 54, BLACK, k=popk(t, Wd('comment')))
    pill(im, 740, 720, 'COMMENT', 54, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.2))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('scientists'), sB, 'point'), (c('same'), sC, 'thumbs'), (c('so'), sD, 'thinking'),
         (c('a'), sE, 'excited'), (c('that'), sF, 'skeptic'), (c('comment'), sG, 'smug')]
E.run(['DOES SHAVING MAKE', 'HAIR THICKER?'], SHOTS, sys.argv, accent=(120, 200, 255), pose_cues=[(Wd('thicker') + 0.3, 'skeptic')],
      thuds=[Wd('thicker'), Wd('nineteen'), Wd('blunt')], pops=[Wd('tested'), Wd('thickness'), Wd('colour'), Wd('speed'), Wd('why'), Wd('coarse'), Wd('darker'), Wd('comment')], key=8)
