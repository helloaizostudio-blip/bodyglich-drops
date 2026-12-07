import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('napoleon')

NAVY = (35, 50, 110); GOLD = (230, 185, 60); WHITE = (245, 242, 235); SKIN = (240, 205, 170)

def napoleon(d, x, foot, h, angry=False, t=0.0, hand=True):
    """standing Napoleon, feet at y=foot, total height h px (hat included)"""
    s = h / 10.0
    hy = foot - 8.6 * s                     # head centre
    # legs (white breeches, black boots)
    for sg in (-1, 1):
        lx = x + sg * 0.55 * s
        d.rectangle([lx - 0.45 * s, foot - 4.2 * s, lx + 0.45 * s, foot - 2.0 * s], fill=WHITE, outline=INK, width=3)
        d.rounded_rectangle([lx - 0.5 * s, foot - 2.2 * s, lx + 0.5 * s, foot], int(0.2 * s), fill=(25, 22, 25))
    # coat
    d.polygon([(x - 1.6 * s, foot - 7.6 * s), (x + 1.6 * s, foot - 7.6 * s), (x + 1.9 * s, foot - 3.4 * s), (x - 1.9 * s, foot - 3.4 * s)], fill=NAVY, outline=INK, width=4)
    d.rectangle([x - 0.55 * s, foot - 7.5 * s, x + 0.55 * s, foot - 3.6 * s], fill=WHITE)
    for k in range(4): d.ellipse([x - 0.12 * s, foot - (7.0 - k * 0.9) * s - 0.12 * s, x + 0.12 * s, foot - (7.0 - k * 0.9) * s + 0.12 * s], fill=GOLD)
    for sg in (-1, 1): d.rectangle([x + sg * 1.25 * s - 0.5 * s, foot - 7.8 * s, x + sg * 1.25 * s + 0.5 * s, foot - 7.4 * s], fill=GOLD)
    # arms
    if hand:
        d.line([(x - 1.5 * s, foot - 7.2 * s), (x - 1.8 * s, foot - 4.4 * s)], fill=NAVY, width=int(0.7 * s))
        d.line([(x + 1.5 * s, foot - 7.2 * s), (x + 0.3 * s, foot - 6.0 * s)], fill=NAVY, width=int(0.7 * s))
    # head
    d.ellipse([x - 0.95 * s, hy - 1.05 * s, x + 0.95 * s, hy + 1.05 * s], fill=SKIN, outline=INK, width=3)
    ex = 0.35 * s
    for sg in (-1, 1):
        d.ellipse([x + sg * ex - 0.11 * s, hy - 0.2 * s, x + sg * ex + 0.11 * s, hy + 0.02 * s], fill=INK)
        if angry: d.line([(x + sg * 0.6 * s, hy - 0.55 * s), (x + sg * 0.15 * s, hy - 0.3 * s)], fill=INK, width=max(3, int(0.12 * s)))
    if angry: d.arc([x - 0.35 * s, hy + 0.35 * s, x + 0.35 * s, hy + 0.85 * s], 200, 340, fill=INK, width=3)
    else: d.arc([x - 0.35 * s, hy + 0.15 * s, x + 0.35 * s, hy + 0.6 * s], 20, 160, fill=INK, width=3)
    # bicorne hat
    d.chord([x - 2.0 * s, hy - 2.2 * s, x + 2.0 * s, hy + 0.2 * s], 180, 360, fill=(20, 20, 28), outline=INK, width=3)
    d.ellipse([x - 0.25 * s, hy - 1.45 * s, x + 0.25 * s, hy - 1.0 * s], fill=(200, 40, 50))

def ruler(d, x, foot, top_cm, px_per_cm, label=True):
    d.rectangle([x - 26, foot - top_cm * px_per_cm - 10, x + 26, foot], fill=(250, 235, 180), outline=INK, width=3)
    for cm in range(0, int(top_cm) + 1, 10):
        y = foot - cm * px_per_cm; w = 26 if cm % 50 == 0 else 14
        d.line([(x - 26, y), (x - 26 + w, y)], fill=INK, width=3)
        if label and cm % 50 == 0 and cm: d.text((x + 34, y), str(cm), font=F800(26), fill=(230, 235, 245), anchor='lm')

def sA(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    ruler(d, 300, 820, 190, 3.8)
    napoleon(d, 560, 820, 168 * 3.8 * 1.0)
    stamp(im, 840, 300, 'MYTH', 120, RED, t - Wd('short'))
    pill(im, 720, 690, 'TALLER THAN AVERAGE', 38, GREEN, k=popk(t, Wd('taller')))
    return im

def sB(t, p):
    im = bg((70, 52, 36), (36, 26, 18), grid=False); d = ImageDraw.Draw(im)
    d.polygon([(140, 160), (540, 200), (540, 780), (140, 740)], fill=(245, 236, 210), outline=(110, 80, 50), width=6)
    d.polygon([(540, 200), (940, 160), (940, 740), (540, 780)], fill=(250, 242, 220), outline=(110, 80, 50), width=6)
    txt(d, (340, 280), 'HISTORY', 46, fill=(110, 80, 50))
    for j in range(6): d.line([(190, 360 + j * 55), (490, 365 + j * 55)], fill=(170, 150, 120), width=6)
    napoleon(d, 740, 640, 320, hand=False)
    stamp(im, 740, 700, "5'2\"", 110, RED, t - Wd('five'), rot=-8)
    return im

def sC(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    pill(im, 540, 90, 'NOT THE SAME INCH', 50, BLACK, k=popk(t, Wd('french') - 0.2))
    k1 = ease((t - Wd('french') + 0.1) / 0.6); k2 = ease((t - Wd('english') + 0.1) / 0.6)
    PX = 220
    if k1 > 0:
        d.rounded_rectangle([200, 260, 200 + 2.707 * PX * k1, 340], 12, fill=(60, 110, 230), outline=INK, width=4)
        txt(d, (200, 230), 'FRENCH INCH  2.71 cm', 40, anchor='lm')
    if k2 > 0:
        d.rounded_rectangle([200, 470, 200 + 2.54 * PX * k2, 550], 12, fill=(220, 60, 60), outline=INK, width=4)
        txt(d, (200, 440), 'ENGLISH INCH  2.54 cm', 40, anchor='lm')
    if t > Wd('english') + 0.5:
        x0, x1 = 200 + 2.54 * PX, 200 + 2.707 * PX
        d.rectangle([x0, 250, x1, 560], outline=(255, 225, 60), width=6)
        pill(im, 760, 680, 'LONGER', 52, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('english') + 0.5))
    return im

def sD(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    ppc = 3.6; foot = 840
    ruler(d, 330, foot, 190, ppc)
    q = ease((t - Wd('convert')) / (Wd('six') + 0.2 - Wd('convert')))
    hcm = lerp(157, 168, q)
    napoleon(d, 600, foot, hcm * ppc)
    d.line([(330, foot - hcm * ppc), (800, foot - hcm * ppc)], fill=(255, 225, 60), width=5)
    inch = lerp(62, 66, q); ft, ins = divmod(int(round(inch)), 12)
    txt(d, (900, 200), f"{ft}'{ins}\"", 110, fill=(255, 225, 60))
    if t > Wd('hundred') - 0.2: pill(im, 900, 330, '168 cm', 54, GREEN, k=popk(t, Wd('sixty')))
    return im

def sE(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    ppc = 3.6; foot = 840
    ruler(d, 200, foot, 190, ppc)
    k = popk(t, Wd('average', 2) - 0.1)
    if k > 0:
        hx = 165 * ppc
        d.line([(200, foot - hx), (1040, foot - hx)], fill=(200, 200, 210), width=3)
        person(d, 470, foot - 1.2 * hx / 2.0 + 0, hx / 2.0 * k, shirt=(120, 120, 135))
    napoleon(d, 790, foot, 168 * ppc)
    pill(im, 470, 140, "AVERAGE MAN  5'5\"", 42, BLACK, k=popk(t, Wd('average', 2)))
    pill(im, 790, 60, "NAPOLEON  5'6\"", 42, GREEN, k=popk(t, Wd('five', 4)))
    return im

def sF(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    k = popk(t, Wd('so') - 0.1)
    if k > 0: txt(d, (560, 420), '?', max(10, int(420 * k)), fill=(255, 225, 60), stroke=10, sfill=(0, 0, 0))
    pill(im, 560, 120, 'WHERE DID THE MYTH COME FROM?', 44, BLACK, k=popk(t, Wd('where')))
    return im

def sG(t, p):
    im = Image.new('RGBA', (W, PANEL_H), (236, 224, 196, 255)); d = ImageDraw.Draw(im)
    d.rectangle([60, 40, 1020, 860], outline=(90, 60, 40), width=10)
    txt(d, (540, 110), 'LITTLE BONEY', 64, fill=(120, 30, 30))
    hop = 30 * abs(math.sin(t * 9))
    napoleon(d, 600, 760 - hop, 260, angry=True, t=t)
    for j in range(3):
        a = t * 6 + j * 2.1; d.line([(600 + 150 * math.cos(a), 470 + 60 * math.sin(a)), (600 + 190 * math.cos(a), 470 + 80 * math.sin(a))], fill=(200, 40, 40), width=6)
    pill(im, 560, 210, 'BRITISH CARTOON, 1800s', 40, (90, 60, 40, 255), k=popk(t, Wd('british')))
    stamp(im, 820, 640, 'PROPAGANDA', 70, RED, t - Wd('fun'), rot=-10)
    return im

def sH(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    napoleon(d, 560, 800, 520)
    for j, x in enumerate((230, 900)):
        person(d, x, 560, 150, shirt=(35, 50, 110))
        d.line([(x + 30, 470), (x + 60, 430)], fill=(35, 50, 110), width=18)
    pill(im, 560, 90, '"LE PETIT CAPORAL"', 54, BLACK, k=popk(t, Wd('little', 2)))
    if t > Wd('affection'):
        for j in range(5):
            tt = t - Wd('affection') - j * 0.15
            if tt > 0:
                x = 260 + j * 140; y = 300 - tt * 120
                d.polygon([(x, y + 26), (x - 26, y), (x + 26, y)], fill=(235, 60, 90)); d.ellipse([x - 26, y - 16, x, y + 8], fill=(235, 60, 90)); d.ellipse([x, y - 16, x + 26, y + 8], fill=(235, 60, 90))
    pill(im, 700, 680, 'A NAME OF AFFECTION', 44, GREEN, k=popk(t, Wd('affection')))
    return im

def sI(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    ruler(d, 200, 820, 190, 3.8)
    napoleon(d, 440, 820, 168 * 3.8)
    pill(im, 820, 300, 'THOUGHT HE', 46, BLACK, k=popk(t, Wd('comment')))
    pill(im, 820, 390, 'WAS TINY?', 46, BLACK, k=popk(t, Wd('comment') + 0.1))
    pill(im, 820, 500, 'COMMENT', 54, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.3))
    return im

c = lambda w, n=1: Wd(w, n) - 0.15
SHOTS = [(0, sA, 'point'), (c('history'), sB, 'skeptic'), (c('but'), sC, 'thinking'), (c('convert'), sD, 'excited'),
         (c('the'), sE, 'thumbs'), (c('so'), sF, 'shrug'), (c('british'), sG, 'smug'), (c('and', 4), sH, 'thinking'), (c('comment'), sI, 'smug')]
E.run(["NAPOLEON", "WASN'T SHORT"], SHOTS, sys.argv, accent=(255, 200, 80), pose_cues=[(Wd('short'), 'shocked'), (Wd('taller'), 'point'), (Wd('tiny'), 'facepalm'), (Wd('affection'), 'thumbs')],
      thuds=[Wd('short'), Wd('five'), Wd('fun')], pops=[Wd('taller'), Wd('french'), Wd('longer'), Wd('sixty'), Wd('average', 2), Wd('where'), Wd('british'), Wd('little', 2), Wd('affection'), Wd('comment')], key=4)
