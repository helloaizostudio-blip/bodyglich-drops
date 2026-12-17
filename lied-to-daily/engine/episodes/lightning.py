import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
E.init('lightning')

def sky():
    return bg((40, 44, 70), (12, 14, 26), grid=False)

def clouds(d, t, y=60):
    for j in range(7):
        x = (j * 190 + t * 25) % 1300 - 110
        for k, (ox, oy, r) in enumerate([(0, 0, 80), (70, -20, 90), (140, 0, 75), (70, 25, 80)]):
            d.ellipse([x + ox - r, y + oy - r * 0.6, x + ox + r, y + oy + r * 0.6], fill=(70, 74, 100))

def bolt(img, x0, y0, x1, y1, seed, k=1.0, width=10):
    if k <= 0: return
    rng = np.random.default_rng(seed); n = 9
    pts = [(x0, y0)]
    for i in range(1, n):
        u = i / n; pts.append((lerp(x0, x1, u) + rng.uniform(-40, 40), lerp(y0, y1, u)))
    pts.append((x1, y1))
    L = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.line(pts, fill=(170, 200, 255, int(200 * k)), width=width * 4, joint='curve')
    L = L.filter(ImageFilter.GaussianBlur(14)); img.alpha_composite(L)
    if k > 0.5: img.alpha_composite(Image.new('RGBA', img.size, (200, 215, 255, int(70 * (k - 0.5) * 2))))
    d = ImageDraw.Draw(img); d.line(pts, fill=(255, 255, 255, int(255 * k)), width=width, joint='curve')

def flashk(t, t0, dur=0.35):
    if t < t0: return 0.0
    u = (t - t0) / dur
    return max(0.0, 1 - u) if u < 1 else 0.0

def empire(d, x, base, h, lit=0.0):
    col = (30, 32, 48); edge = (90, 95, 130)
    w = h * 0.22
    tiers = [(1.0, 0.0, 0.55), (0.7, 0.55, 0.72), (0.5, 0.72, 0.82), (0.32, 0.82, 0.9), (0.14, 0.9, 0.95)]
    for ww, a, b in tiers:
        d.rectangle([x - w * ww, base - h * b, x + w * ww, base - h * a], fill=col, outline=edge, width=3)
    d.line([(x, base - h * 0.95), (x, base - h * 1.05)], fill=edge, width=8)
    for r in range(14):
        for c in range(-3, 4):
            yy = base - h * 0.05 - r * h * 0.035
            if yy < base - h * 0.55: continue
            on = (r * 7 + c * 3) % 5 < 2
            if on: d.rectangle([x + c * w * 0.26 - 5, yy - 6, x + c * w * 0.26 + 5, yy + 6], fill=(255, 220, 120))

def sA(t, p):
    im = sky(); d = ImageDraw.Draw(im); clouds(d, t)
    d.rectangle([0, 760, W, PANEL_H], fill=(20, 22, 30))
    d.polygon([(700, 760), (740, 460), (780, 760)], fill=(60, 62, 80), outline=(110, 115, 150), width=3)
    for j, t0 in enumerate([0.15, 1.2]):
        k = flashk(t, t0)
        if k > 0: bolt(im, 600 + j * 120, 90, 740, 460, seed=j + 1, k=k)
    pill(im, 640, 300, 'NEVER TWICE?', 64, BLACK, k=popk(t, 0.1))
    stamp(im, 700, 640, 'WRONG', 140, RED, t - Wd('wrong'), rot=-8)
    return im

def sB(t, p):
    im = sky(); d = ImageDraw.Draw(im); clouds(d, t, 40)
    d.rectangle([0, 800, W, PANEL_H], fill=(18, 20, 28))
    empire(d, 760, 800, 520)
    t0 = Wd('empire'); tw = Wd('twenty')
    n = 0
    for j in range(20):
        ts = t0 + 0.15 + j * (tw + 0.3 - t0) / 20
        if t >= ts: n = j + 1
        k = flashk(t, ts, 0.25)
        if k > 0: bolt(im, 760 + (j % 5 - 2) * 60, 40, 760, 800 - 520 * 1.05, seed=10 + j, k=k, width=9)
    d = ImageDraw.Draw(im)
    if t >= t0 + 0.1:
        txt(d, (330, 300), f'x{n}', 150, fill=(255, 225, 60), stroke=8, sfill=(0, 0, 0))
        pill(im, 330, 450, 'EVERY YEAR', 48, BLACK, k=popk(t, Wd('every') - 0.1))
    return im

def sC(t, p):
    im = sky(); d = ImageDraw.Draw(im); clouds(d, t, 40)
    d.rectangle([0, 780, W, PANEL_H], fill=(25, 40, 30))
    # house, tree, tower
    d.rectangle([520, 690, 640, 780], fill=(120, 80, 60)); d.polygon([(510, 690), (580, 630), (650, 690)], fill=(150, 50, 40))
    d.rectangle([700, 700, 716, 780], fill=(90, 60, 30)); d.ellipse([660, 610, 756, 720], fill=(40, 120, 60))
    d.polygon([(860, 780), (900, 260), (940, 780)], fill=(70, 72, 92), outline=(120, 125, 160), width=3)
    for j in range(8):
        ts = Wd('loves') + j * 0.5
        k = flashk(t, ts, 0.3)
        if k > 0: bolt(im, 820 + (j % 3) * 50, 0, 900, 260, seed=40 + j, k=k)
    pill(im, 760, 170, 'TALL + POINTY = TARGET', 44, RED, k=popk(t, Wd('pointy')))
    if t > Wd('again'): pill(im, 640, 560, 'AGAIN AND AGAIN', 44, BLACK, k=popk(t, Wd('again')))
    return im

def sD(t, p):
    im = sky(); d = ImageDraw.Draw(im); clouds(d, t, 40)
    d.rectangle([0, 700, W, PANEL_H], fill=(20, 22, 30))
    d.polygon([(860, 700), (900, 330), (940, 700)], fill=(60, 62, 80), outline=(110, 115, 150), width=3)
    t0 = Wd('flash')
    for j in range(4):
        k = flashk(t, t0 + 0.2 + j * 0.45, 0.22)
        if k > 0: bolt(im, 860, 40, 900, 330, seed=7, k=k)
    d = ImageDraw.Draw(im)
    x0, x1, y = 470, 820, 520
    if t > Wd('several') - 0.4:
        d.rounded_rectangle([x0, y - 8, x1, y + 8], 8, fill=(230, 235, 245))
        txt(d, (x0, y - 40), '0 s', 32, anchor='mm'); txt(d, (x1, y - 40), '1 s', 32, anchor='mm')
        for j, u in enumerate([0.08, 0.3, 0.55, 0.8]):
            if t > Wd('several') - 0.3 + j * 0.2: d.ellipse([lerp(x0, x1, u) - 18, y - 18, lerp(x0, x1, u) + 18, y + 18], fill=(255, 225, 60), outline=INK, width=3)
    pill(im, 560, 120, 'ONE FLASH, SAME SPOT', 50, BLACK, k=popk(t, Wd('single') - 0.1))
    pill(im, 650, 640, 'SEVERAL STRIKES IN < 1 SEC', 38, RED, k=popk(t, Wd('second')))
    return im

def sE(t, p):
    im = sky(); d = ImageDraw.Draw(im); clouds(d, t, 40)
    d.rectangle([0, 780, W, PANEL_H], fill=(20, 22, 30))
    d.polygon([(760, 780), (800, 350), (840, 780)], fill=(60, 62, 80), outline=(110, 115, 150), width=3)
    r = 60 + 10 * math.sin(t * 6)
    d.ellipse([800 - r, 350 - r, 800 + r, 350 + r], outline=(255, 70, 70), width=8)
    d.line([(800 - r - 20, 350), (800 + r + 20, 350)], fill=(255, 70, 70), width=5); d.line([(800, 350 - r - 20), (800, 350 + r + 20)], fill=(255, 70, 70), width=5)
    k = flashk(t, Wd('again', 3) - 0.1, 0.4)
    if k > 0: bolt(im, 740, 0, 800, 350, seed=99, k=k)
    pill(im, 560, 140, 'HIT ONCE?', 56, BLACK, k=popk(t, Wd('once') - 0.2))
    pill(im, 560, 600, 'EXPECT ANOTHER', 52, RED, k=popk(t, Wd('probably')))
    return im

def sF(t, p):
    im = sky(); d = ImageDraw.Draw(im); clouds(d, t)
    d.rectangle([0, 800, W, PANEL_H], fill=(18, 20, 28)); empire(d, 800, 800, 480)
    k = flashk(t, Wd('comment') + 0.1, 0.4)
    if k > 0: bolt(im, 760, 40, 800, 800 - 480 * 1.05, seed=5, k=k)
    pill(im, 560, 140, 'BELIEVED IT?', 56, BLACK, k=popk(t, Wd('believed') - 0.2))
    pill(im, 560, 240, 'COMMENT', 56, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment')))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'skeptic'), (c('the', 2), sB, 'excited'), (c('lightning', 2), sC, 'point'), (c('and', 2), sD, 'shocked'),
         (c('so', 2), sE, 'smug'), (c('comment'), sF, 'thumbs')]
E.run(['SAME PLACE', 'TWICE?'], SHOTS, sys.argv, accent=(140, 190, 255), pose_cues=[(Wd('wrong'), 'shocked')],
      thuds=[0.15, Wd('wrong'), Wd('twenty'), Wd('flash') + 0.2], pops=[Wd('every'), Wd('pointy'), Wd('again'), Wd('single'), Wd('second'), Wd('once'), Wd('probably'), Wd('comment')], key=6)
