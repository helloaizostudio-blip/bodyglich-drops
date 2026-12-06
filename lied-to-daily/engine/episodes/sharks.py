import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('sharks')
def ocean(): return bg((40, 130, 200), (8, 40, 95), grid=False)
def bubbles(d, t):
    for j in range(9):
        x = 120 + j * 110; y = 850 - ((t * 60 + j * 97) % 800); d.ellipse([x - 7, y - 7, x + 7, y + 7], outline=(200, 235, 255), width=3)
def island(d, x, y, w):
    d.ellipse([x - w, y - 50, x + w, y + 110], fill=(225, 195, 130), outline=(150, 120, 70), width=4)

def sA(t, p):
    im = ocean(); d = ImageDraw.Draw(im); bubbles(d, t)
    shark(d, 320 + 20 * math.sin(t * 2), 330, 140, wig=math.sin(t * 6))
    island(d, 850, 560, 190); tree(d, 850, 560, 190)
    pill(im, 590, 130, 'OLDER THAN', 60, RED, k=popk(t, Wd('older')))
    return im

def sB(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    k = popk(t, Wd('that') - 0.1)
    if k > 0.05: txt(d, (580, 300), 'WRONG?', max(8, 150 * k), fill=(255, 255, 255))
    xmark(d, 580, 300, 0, 0)
    if t >= Wd('true'): d.line([(260, 320), (900, 280)], fill=(235, 40, 40), width=24)
    stamp(im, 620, 560, 'TRUE', 150, GREEN, t - Wd('true'), rot=-8)
    return im

X = lambda m: 330 + (500 - m) / 200 * 680
def timeline(im, t, tree_k=0.0, gap_k=0.0):
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([300, 540, 1040, 570], 14, fill=(230, 235, 245))
    for m in (500, 450, 400, 350, 300):
        d.line([(X(m), 525), (X(m), 585)], fill=(230, 235, 245), width=6); txt(d, (X(m), 615), str(m), 34, fill=(180, 195, 220))
    txt(d, (840, 670), 'MILLION YEARS AGO', 30, fill=(180, 195, 220))
    shark(d, X(450), 420, 85, wig=math.sin(t * 6)); d.ellipse([X(450) - 22, 533, X(450) + 22, 577], fill=(235, 40, 40))
    if tree_k > 0: tree(d, X(380), 525, 115, tree_k); d.ellipse([X(380) - 22, 533, X(380) + 22, 577], fill=(40, 180, 95))
    if gap_k > 0:
        xa, xb = X(450), X(380); d.rectangle([xa, 540, lerp(xa, xb, gap_k), 570], fill=(255, 225, 60))
    return d

def sC(t, p):
    im = bg(); timeline(im, t)
    q = ease((t - Wd('four')) / (Wd('million') - Wd('four')))
    pill(im, 560, 100, f'SHARKS: {int(450 * q)} MILLION', 54, RED, k=popk(t, Wd('four') - 0.3))
    return im

def sD(t, p):
    im = bg(); timeline(im, t, tree_k=popk(t, Wd('trees', 2) - 0.2))
    pill(im, 560, 100, 'SHARKS: 450 MILLION', 54, RED)
    q = ease((t - Wd('three')) / (Wd('million', 2) - Wd('three')))
    pill(im, 560, 205, f'TREES: {int(380 * q)} MILLION', 54, GREEN, k=popk(t, Wd('three') - 0.2))
    return im

def sE(t, p):
    im = bg(); timeline(im, t, tree_k=1, gap_k=ease((t - Wd('seventy') + 0.2) / 0.8))
    stamp(im, 600, 150, '70 MILLION YEARS', 76, (220, 170, 0, 255), t - Wd('seventy'), rot=-4)
    return im

def sF(t, p):
    im = ocean(); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 150], fill=(230, 170, 120))
    d.polygon([(0, 260), (0, 150), (200, 90), (430, 170), (640, 80), (860, 160), (1080, 100), (1080, 260)], fill=(140, 110, 90))
    d.polygon([(0, 262), (1080, 262), (1080, 240), (0, 240)], fill=(110, 85, 70))
    bubbles(d, t)
    shark(d, lerp(250, 760, ease(p)), 500, 150, wig=math.sin(t * 6))
    pill(im, 600, 190, 'NO FORESTS. AT ALL.', 50, BLACK, k=popk(t, Wd('no')))
    return im

def sG(t, p):
    im = bg((10, 12, 30), (2, 3, 10), grid=False); d = ImageDraw.Draw(im); stars(d, t=t)
    earth(im, 760, 440, 230); d = ImageDraw.Draw(im)
    q = ease((t - Wd('wiped') + 0.5) / 0.9)
    if 0 < q < 1:
        mx, my = lerp(150, 660, q), lerp(40, 330, q)
        d.line([(mx - 150, my - 85), (mx, my)], fill=(255, 170, 60), width=22); d.ellipse([mx - 26, my - 26, mx + 26, my + 26], fill=(255, 240, 200))
    if q >= 1:
        r = 60 + 240 * ease((t - Wd('wiped') - 0.4) / 0.6); a = max(0, 1 - (t - Wd('wiped') - 0.4) / 1.2)
        L = layer(); ImageDraw.Draw(L).ellipse([660 - r, 330 - r, 660 + r, 330 + r], fill=(255, 150, 50, int(200 * a))); im.alpha_composite(L)
    pill(im, 560, 90, 'MASS EXTINCTIONS', 54, RED, k=popk(t, Wd('mass')))
    pill(im, 760, 560, 'DINOSAURS: GONE', 44, BLACK, k=popk(t, Wd('dinosaurs')))
    pill(im, 760, 670, 'SHARKS: STILL HERE', 44, GREEN, k=popk(t, Wd('dinosaurs') + 0.5))
    return im

def sH(t, p):
    im = ocean(); d = ImageDraw.Draw(im); bubbles(d, t)
    island(d, 840, 520, 200); tree(d, 840, 520, 200)
    shark(d, 360, 330, 140, wig=math.sin(t * 6), shades=True)
    bubble(im, 420, 230, "THAT'S THE\nNEW GUY.", 50, k=popk(t, Wd('new') - 0.3))
    return im

def sI(t, p):
    im = ocean(); d = ImageDraw.Draw(im); bubbles(d, t)
    shark(d, 600 + 30 * math.sin(t * 2), 360, 170, wig=math.sin(t * 6), shades=True)
    pill(im, 720, 610, 'FOLLOW FOR MORE', 52, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('follow')))
    return im

c = lambda w, n=1: Wd(w, n) - 0.15
SHOTS = [(0, sA, 'point'), (c('that'), sB, 'shocked'), (c('the'), sC, 'excited'), (c('the', 2), sD, 'point'), (c('so'), sE, 'thinking'),
         (c('sharks', 3), sF, 'shrug'), (c('they'), sG, 'skeptic'), (c('so', 2), sH, 'smug'), (c('follow'), sI, 'thumbs')]
E.run(['SHARKS ARE OLDER', 'THAN TREES'], SHOTS, sys.argv, accent=(90, 220, 140), pose_cues=[(Wd('true'), 'thumbs'), (Wd('including'), 'shocked')],
      thuds=[Wd('true'), Wd('seventy'), Wd('wiped') + 0.4], pops=[Wd('older'), Wd('four'), Wd('three'), Wd('no'), Wd('mass'), Wd('dinosaurs'), Wd('new'), Wd('follow')], key=5)
