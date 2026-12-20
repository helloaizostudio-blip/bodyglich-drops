import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('camel')

SAND = (226, 196, 130); DSAND = (190, 155, 95); TAN = (200, 150, 90); DTAN = (110, 75, 40)
def desert(ground=660):
    im = bg((110, 180, 235), (250, 220, 160), grid=False); d = ImageDraw.Draw(im)
    d.ellipse([860, 50, 990, 180], fill=(255, 230, 120))
    d.rectangle([0, ground, W, PANEL_H], fill=SAND)
    for j in range(8): d.arc([j * 160 - 80, ground - 30, j * 160 + 120, ground + 40], 200, 340, fill=DSAND, width=5)
    return im, d

def camel(d, x, foot, s, hump=1.0, droop=0.0, head_down=0.0, fill=None, t=0.0):
    by = foot - 1.5 * s
    for j, lx in enumerate([-0.6, -0.4, 0.45, 0.65]):
        d.line([(x + lx * s, by + 0.2 * s), (x + lx * s, foot)], fill=DTAN, width=int(0.12 * s))
    d.ellipse([x - 0.85 * s, by - 0.35 * s, x + 0.85 * s, by + 0.4 * s], fill=TAN, outline=DTAN, width=4)
    # hump
    hw, hh = 0.55 * s * (0.6 + 0.4 * hump), 0.75 * s * hump
    if hh > 4:
        L = Image.new('RGBA', (int(hw * 2 + 20), int(hh * 2 + 20)), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.chord([10, 10, 10 + 2 * hw, 10 + 2 * hh], 180, 360, fill=fill or TAN, outline=DTAN, width=4)
        if fill:
            dl.chord([22, 24, 2 * hw - 2, 10 + 2 * hh - 10], 180, 360, outline=(255, 255, 255, 120), width=3)
        L = L.rotate(-35 * droop, Image.BICUBIC, expand=True, center=(L.width / 2, L.height / 2 + hh * 0.9))
        d._image.alpha_composite(L, (int(x - L.width / 2 - 0.05 * s + 0.25 * s * droop), int(by - 0.3 * s - L.height / 2)))
    nx, ny = x + 0.75 * s, by - 0.1 * s
    hx, hy = x + 1.25 * s, by - (0.9 - 1.4 * head_down) * s
    d.line([(nx, ny), (x + 1.1 * s, by - 0.4 * s + 0.6 * head_down * s), (hx, hy)], fill=TAN, width=int(0.24 * s), joint='curve')
    d.ellipse([hx - 0.12 * s, hy - 0.15 * s, hx + 0.38 * s, hy + 0.12 * s], fill=TAN, outline=DTAN, width=3)
    d.ellipse([hx + 0.05 * s, hy - 0.1 * s, hx + 0.12 * s, hy - 0.03 * s], fill=(10, 10, 10))

def sA(t, p):
    im, d = desert()
    camel(d, 640, 660, 200, t=t)
    drop(d, 600, 210 + 6 * math.sin(t * 4), 55, (50, 130, 230))
    xmark(d, 600, 195, 85, (t - Wd('water') + 0.1) / 0.35, w=20)
    return im

def sB(t, p):
    im, d = desert()
    camel(d, 640, 660, 200, fill=(250, 245, 235))
    pill(im, 650, 140, 'WATER INSIDE: 0 L', 54, RED, k=popk(t, Wd('drop')))
    return im

def sC(t, p):
    im, d = desert()
    camel(d, 640, 660, 200, fill=(250, 220, 90))
    stamp(im, 720, 160, "IT'S FAT", 100, (220, 160, 0, 255), t - Wd('fat'), rot=-8)
    return im

def sD(t, p):
    im, d = desert()
    q = ease((t - Wd('burn')) / (Wd('floppy') - Wd('burn')))
    camel(d, 600, 660, 200, hump=1.0 - 0.55 * q, droop=ease((t - Wd('floppy') + 0.2) / 0.6), fill=(250, 220, 90))
    if t > Wd('energy') - 0.3:
        for j in range(3):
            y = 260 - ((t * 90 + j * 60) % 180)
            d.polygon([(820 + j * 50, y), (840 + j * 50, y), (830 + j * 50, y + 25), (848 + j * 50, y + 25), (818 + j * 50, y + 60), (826 + j * 50, y + 32), (810 + j * 50, y + 32)], fill=(255, 225, 60), outline=(120, 90, 0))
    pill(im, 560, 90, 'NO FOOD? BURN THE FAT', 46, BLACK, k=popk(t, Wd('food')))
    pill(im, 760, 380, 'FLOPPY HUMP', 46, RED, k=popk(t, Wd('floppy')))
    return im

def sE(t, p):
    im, d = desert()
    camel(d, 760, 660, 190, hump=0.5, droop=1.0)
    k = popk(t, Wd('so') - 0.1)
    if k > 0: txt(d, (480, 300), '?', max(10, int(300 * k)), fill=(80, 160, 255), stroke=10, sfill=(0, 0, 0))
    pill(im, 640, 90, "SO WHERE'S THE WATER?", 46, BLACK, k=popk(t, Wd("where's")))
    return im

def sF(t, p):
    im, d = desert()
    d.rounded_rectangle([860, 560, 1060, 660], 14, fill=(120, 90, 60), outline=(60, 40, 20), width=4)
    lvl = 1 - ease((t - Wd('drink')) / 2.5)
    d.rectangle([872, 572 + 70 * (1 - lvl), 1048, 648], fill=(60, 140, 230))
    glow = ease((t - Wd('blood') + 0.2) / 0.5)
    camel(d, 620, 660, 190, hump=0.9, head_down=min(1.0, ease((t - Wd('thirsty')) / 0.6)) * (1 - glow), fill=(250, 220, 90))
    if glow > 0:
        L = Image.new('RGBA', (W, PANEL_H), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.ellipse([620 - 170, 660 - 1.5 * 190 - 70, 620 + 170, 660 - 1.5 * 190 + 80], fill=(40, 140, 255, int(150 * glow)))
        im.alpha_composite(L)
    n = int(100 * ease((t - Wd('hundred') + 0.6) / 1.0))
    if t > Wd('drink') - 0.2: txt(d, (360, 230), f'{n} L', 110, fill=(80, 170, 255), stroke=8, sfill=(0, 0, 0))
    pill(im, 360, 340, 'IN MINUTES', 46, BLACK, k=popk(t, Wd('minutes')))
    pill(im, 700, 120, 'STORED IN BLOOD + BODY', 44, (40, 120, 230, 255), k=popk(t, Wd('blood')))
    return im

def sG(t, p):
    im, d = desert()
    camel(d, 760, 660, 190)
    pill(im, 560, 120, 'BELIEVED IT?', 56, BLACK, k=popk(t, Wd('comment')))
    pill(im, 560, 220, 'COMMENT', 56, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.2))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('not'), sB, 'skeptic'), (c("it's"), sC, 'excited'), (c('when'), sD, 'thinking'),
         (c('so'), sE, 'shrug'), (c('a', 4), sF, 'excited'), (c('comment'), sG, 'thumbs')]
E.run(["WHAT'S IN A", "CAMEL'S HUMP?"], SHOTS, sys.argv, accent=(240, 180, 90), pose_cues=[(Wd('floppy'), 'facepalm')],
      thuds=[Wd('water'), Wd('fat'), Wd('floppy')], pops=[Wd('drop'), Wd('food'), Wd("where's"), Wd('minutes'), Wd('blood'), Wd('comment')], key=5)
