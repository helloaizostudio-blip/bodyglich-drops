import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('brain')
def sA(t, p):
    im = bg(); brain(im, 520, 420, 220, lit=0.1, t=t, dim=True); d = ImageDraw.Draw(im)
    txt(d, (900, 170), '10%', 120, fill=(255, 225, 60))
    stamp(im, 620, 620, 'MYTH', 130, RED, t - Wd('brain'))
    return im

def sB(t, p):
    im = bg((74, 58, 40), (36, 26, 18), grid=False); d = ImageDraw.Draw(im)
    x0, y0 = 360, 300
    d.rounded_rectangle([x0, y0, x0 + 460, y0 + 300], 14, fill=(25, 25, 28), outline=(240, 240, 240), width=6)
    ang = -18 * (1 - ease((t - Wd('movies') + 0.1) / 0.2)) if t > Wd('movies') - 0.4 else -18
    L = Image.new('RGBA', (520, 520), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([30, 230, 490, 290], fill=(25, 25, 28), outline=(240, 240, 240), width=5)
    for j in range(6): dl.polygon([(40 + j * 78, 288), (80 + j * 78, 288), (110 + j * 78, 232), (70 + j * 78, 232)], fill=(240, 240, 240))
    L = L.rotate(-ang, Image.BICUBIC, center=(30, 290)); im.alpha_composite(L, (x0 - 30, y0 - 290))
    d = ImageDraw.Draw(im)
    txt(d, (x0 + 230, y0 + 110), 'SCENE: 10% BRAIN', 36); txt(d, (x0 + 230, y0 + 200), 'TAKE 100', 36, fill=(255, 225, 60))
    pill(im, 560, 110, '100+ YEARS OLD', 56, BLACK, k=popk(t, Wd('hundred') - 0.2))
    pill(im, 760, 690, 'MOVIES LOVE IT', 46, RED, k=popk(t, Wd('movies')))
    return im

def sC(t, p):
    im = bg(); q = ease((t - Wd('scans')) / (Wd('all') + 0.3 - Wd('scans')))
    brain(im, 500, 420, 220, lit=0.1 + 0.9 * q, t=t); d = ImageDraw.Draw(im)
    pill(im, 560, 90, 'BRAIN SCANS', 54, BLACK, k=popk(t, Wd('scans') - 0.3))
    txt(d, (890, 300), f'{int(10 + 88 * q)}%', 110, fill=(255, 225, 60))
    pill(im, 800, 690, 'EVERY SINGLE DAY', 44, GREEN, k=popk(t, Wd('every')))
    return im

def sD(t, p):
    im = bg((12, 14, 40), (4, 5, 16), grid=False); d = ImageDraw.Draw(im); stars(d, 50, t=t)
    d.ellipse([850, 60, 990, 200], fill=(245, 240, 200)); d.ellipse([820, 40, 940, 170], fill=(12, 14, 40))
    brain(im, 520, 440, 210, lit=0.8, t=t); d = ImageDraw.Draw(im)
    for j, s in enumerate((50, 70, 95)):
        if t > Wd('asleep') - 0.2 + j * 0.25: txt(d, (760 + j * 60, 300 - j * 75), 'Z', s)
    pill(im, 700, 690, 'STILL ACTIVE', 50, GREEN, k=popk(t, Wd('active') - 0.2))
    return im

def sE(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    stamp(im, 580, 380, 'THE PROOF', 130, (255, 190, 0, 255), t - Wd('and', 2) + 0.1, rot=-5)
    return im

def sF(t, p):
    im = bg(); d = ImageDraw.Draw(im); base = 640
    d.line([(400, base), (1000, base)], fill=(230, 235, 245), width=6)
    a = ease((t - Wd('two') + 0.2) / 0.6); b = ease((t - Wd('twenty') + 0.2) / 0.8)
    d.rectangle([520, base - 44 * a, 660, base], fill=(90, 150, 255)); d.rectangle([790, base - 440 * b, 930, base], fill=(255, 120, 50))
    if a > 0: txt(d, (590, base - 44 * a - 50), f'{int(2 * a)}%', 70); 
    if b > 0: txt(d, (860, base - 440 * b - 50), f'{int(20 * b)}%', 76, fill=(255, 225, 60))
    txt(d, (590, base + 50), 'WEIGHT', 40); txt(d, (860, base + 50), 'ENERGY', 40)
    pill(im, 560, 80, 'YOUR BRAIN', 50, BLACK)
    return im

def sG(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    txt(d, (580, 250), '90% OFF?', 150)
    xmark(d, 580, 250, 170, (t - Wd('ninety')) / 0.4, w=34)
    pill(im, 650, 480, "YOUR BODY WOULDN'T PAY", 42, RED, k=popk(t, Wd('never') - 0.2))
    pill(im, 650, 570, 'FOR A SWITCHED-OFF BRAIN', 42, RED, k=popk(t, Wd('switched') - 0.2))
    return im

def sH(t, p):
    im = bg(); brain(im, 500, 420, 220, lit=1.0, t=t)
    stamp(im, 860, 250, '100%', 120, GREEN, t - Wd('no', 2), rot=-8)
    pill(im, 740, 650, 'BELIEVED IT? COMMENT', 42, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment')))
    return im

c = lambda w, n=1: Wd(w, n) - 0.15
SHOTS = [(0, sA, 'point'), (c('that'), sB, 'skeptic'), (c('but'), sC, 'excited'), (c('even'), sD, 'thinking'), (c('and', 2), sE, 'smug'),
         (c('your', 3), sF, 'point'), (c('your', 6), sG, 'facepalm'), (c('so'), sH, 'thumbs')]
E.run(['THE 10% BRAIN', 'MYTH'], SHOTS, sys.argv, accent=(255, 150, 190), pose_cues=[(Wd('twenty'), 'shocked'), (Wd('comment'), 'smug')],
      thuds=[Wd('brain'), Wd("here's"), Wd('ninety'), Wd('no', 2)], pops=[Wd('hundred'), Wd('movies'), Wd('scans'), Wd('every'), Wd('active'), Wd('two'), Wd('twenty'), Wd('comment')], key=3)
