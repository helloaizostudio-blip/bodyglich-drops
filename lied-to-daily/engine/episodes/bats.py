import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
E.init('bats')

def night(t):
    im = bg((20, 22, 55), (6, 6, 20), grid=False); d = ImageDraw.Draw(im); stars(d, 60, seed=9, t=t)
    d.ellipse([880, 40, 1020, 180], fill=(250, 245, 210)); return im

def bat(d, x, y, s, flap=0.0, eyes=1.0, col=(55, 45, 70), glow=False):
    up = math.sin(flap) * 0.35
    for sg in (-1, 1):
        tip = (x + sg * 1.9 * s, y - (0.5 + up) * s)
        pts = [(x + sg * 0.3 * s, y - 0.2 * s), tip]
        for k in range(3, 0, -1):
            pts.append((x + sg * (0.3 + 0.55 * k) * s, y + 0.25 * s - 0.1 * s * (k % 2)))
        pts.append((x + sg * 0.3 * s, y + 0.3 * s))
        d.polygon(pts, fill=col, outline=(20, 15, 30))
    d.ellipse([x - 0.45 * s, y - 0.5 * s, x + 0.45 * s, y + 0.55 * s], fill=col, outline=(20, 15, 30), width=3)
    for sg in (-1, 1):
        d.polygon([(x + sg * 0.15 * s, y - 0.4 * s), (x + sg * 0.42 * s, y - 0.95 * s), (x + sg * 0.42 * s, y - 0.3 * s)], fill=col, outline=(20, 15, 30))
    if eyes > 0:
        r = 0.14 * s * eyes
        for sg in (-1, 1):
            ex, ey = x + sg * 0.18 * s, y - 0.18 * s
            if glow: d.ellipse([ex - 2.2 * r, ey - 2.2 * r, ex + 2.2 * r, ey + 2.2 * r], fill=(255, 230, 120))
            d.ellipse([ex - r, ey - r, ex + r, ey + r], fill=(255, 255, 255)); d.ellipse([ex - 0.5 * r, ey - 0.5 * r, ex + 0.5 * r, ey + 0.5 * r], fill=(10, 10, 10))
    else:
        for sg in (-1, 1):
            ex, ey = x + sg * 0.18 * s, y - 0.18 * s; d.line([(ex - 0.1 * s, ey), (ex + 0.1 * s, ey)], fill=(10, 10, 10), width=4)

def sA(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    bat(d, 640, 330 + 20 * math.sin(t * 3), 150, flap=t * 9, glow=True)
    stamp(im, 700, 660, 'NOT BLIND', 110, GREEN, t - Wd('blind') + 0.1, rot=-8)
    return im

def sB(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    rng = np.random.default_rng(3); n = 0
    for r in range(3):
        for c in range(4):
            k = popk(t, Wd('one') - 0.2 + (r * 4 + c) * 0.05)
            if k > 0.05:
                bat(d, 520 + c * 160 + (60 if r % 2 else 0), 170 + r * 150, 58 * k, flap=t * 10 + r + c, eyes=1.0)
    pill(im, 740, 680, '0 BLIND SPECIES', 52, GREEN, k=popk(t, Wd('species')))
    return im

def sC(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    e = ease((t - Wd('working') + 0.1) / 0.4)
    bat(d, 650, 380, 260, flap=0.6, eyes=max(0.0, e), glow=e > 0.9)
    pill(im, 700, 690, 'WORKING EYES', 56, BLACK, k=popk(t, Wd('eyes')))
    return im

def sD(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    d.line([(420, 90), (1060, 90)], fill=(90, 60, 40), width=16)
    x = 760
    # hanging fruit bat (upside down: draw normal then flip region)
    L = Image.new('RGBA', (500, 420), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    bat(dl, 250, 200, 120, flap=-1.2, col=(120, 80, 50), glow=True)
    L = L.transpose(Image.FLIP_TOP_BOTTOM); im.alpha_composite(L, (x - 250, 90))
    d = ImageDraw.Draw(im)
    d.line([(x - 60, 90), (x - 60, 120)], fill=(40, 30, 20), width=6); d.line([(x + 60, 90), (x + 60, 120)], fill=(40, 30, 20), width=6)
    d.ellipse([930, 330, 1030, 450], fill=(250, 160, 40), outline=(140, 80, 10), width=4)
    if t > Wd('echolocation') - 0.4:
        for r in (40, 75, 110):
            d.arc([560 - r, 420 - r, 560 + r, 420 + r], 140, 220, fill=(120, 200, 255), width=8)
        xmark(d, 520, 420, 80, (t - Wd('echolocation') + 0.2) / 0.4, w=18)
    pill(im, 650, 640, 'FRUIT BATS: EYES FIRST', 44, BLACK, k=popk(t, Wd('fruit')))
    return im

def sE(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    x0, x1, y = 470, 1030, 300
    cols = [(150, 0, 255), (40, 60, 255), (0, 200, 255), (40, 220, 80), (250, 230, 40), (255, 140, 0), (240, 30, 30)]
    seg = (x1 - x0) / len(cols)
    for j, c in enumerate(cols): d.rectangle([x0 + j * seg, y, x0 + (j + 1) * seg, y + 90], fill=c)
    k = ease((t - Wd('ultraviolet') + 0.2) / 0.6)
    if k > 0:
        d.rectangle([x0 - 140 * k, y, x0, y + 90], fill=(120, 40, 170)); txt(d, (x0 - 70, y + 45), 'UV', 40 * max(k, 0.2))
    d.line([(x0, y + 120), (x1, y + 120)], fill=(255, 255, 255), width=6); txt(d, ((x0 + x1) / 2, y + 160), 'YOU SEE', 40)
    if k > 0:
        d.line([(x0 - 140 * k, y - 30), (x1, y - 30)], fill=(255, 225, 60), width=6); txt(d, ((x0 + x1) / 2, y - 70), 'SOME BATS SEE', 40, fill=(255, 225, 60))
    pill(im, 700, 640, "UV LIGHT. YOU CAN'T.", 50, RED, k=popk(t, Wd("can't")))
    return im

def sF(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    d.polygon([(860, 760), (960, 520), (1080, 500), (1080, 760)], fill=(40, 36, 46)); d.ellipse([950, 600, 1040, 700], fill=(8, 8, 12))
    u = ease((t - Wd('still')) / 1.6)
    bx, by = lerp(520, 990, u), lerp(250, 640, u) - 80 * math.sin(u * math.pi)
    bat(d, bx, by, 60, flap=t * 12)
    if t < Wd('still'):
        for r in (40, 70, 100):
            d.arc([600 - r, 250 - r, 600 + r, 250 + r], -40, 40, fill=(120, 200, 255), width=6)
        d.ellipse([720, 230, 750, 260], fill=(230, 220, 180))
    else:
        for j in range(12):
            uu = j / 12
            if uu < u: d.ellipse([lerp(520, 990, uu) - 5, lerp(250, 640, uu) - 80 * math.sin(uu * math.pi) - 5, lerp(520, 990, uu) + 5, lerp(250, 640, uu) - 80 * math.sin(uu * math.pi) + 5], fill=(255, 225, 60))
    pill(im, 680, 120, 'HUNT WITH SOUND', 44, BLACK, k=popk(t, Wd('sound') - 0.3))
    pill(im, 700, 640, 'NAVIGATE WITH EYES', 46, GREEN, k=popk(t, Wd('eyes', 2)))
    return im

def sG(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    txt(d, (700, 230), '"BLIND AS', 90); txt(d, (700, 340), 'A BAT"', 90)
    if t > Wd('actually'): d.line([(420, 300), (980, 260)], fill=(235, 40, 40), width=22)
    stamp(im, 720, 600, 'SEES PRETTY WELL', 70, GREEN, t - Wd('pretty'), rot=-6)
    return im

def sH(t, p):
    im = night(t); d = ImageDraw.Draw(im)
    bat(d, 760, 300, 140, flap=t * 9, glow=True)
    pill(im, 740, 560, 'BELIEVED IT?', 54, BLACK, k=popk(t, Wd('comment')))
    pill(im, 740, 660, 'COMMENT', 54, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.2))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('not', 2), sB, 'point'), (c('every'), sC, 'excited'), (c('big'), sD, 'thinking'),
         (c('some'), sE, 'shocked'), (c('and'), sF, 'point'), (c('so', 2), sG, 'smug'), (c('comment'), sH, 'thumbs')]
E.run(['ARE BATS', 'REALLY BLIND?'], SHOTS, sys.argv, accent=(190, 140, 255), pose_cues=[(Wd('blind') + 0.4, 'skeptic')],
      thuds=[Wd('blind'), Wd("can't"), Wd('pretty')], pops=[Wd('species'), Wd('eyes'), Wd('fruit'), Wd('echolocation'), Wd('ultraviolet'), Wd('sound'), Wd('eyes', 2), Wd('comment')], key=2)
