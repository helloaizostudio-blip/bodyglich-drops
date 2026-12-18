import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('ostrich')

SAND = (226, 196, 130); DSAND = (190, 155, 95)
def desert(ground=640):
    im = bg((120, 190, 240), (250, 225, 170), grid=False); d = ImageDraw.Draw(im)
    d.ellipse([860, 60, 980, 180], fill=(255, 230, 120))
    d.rectangle([0, ground, W, PANEL_H], fill=SAND)
    for j in range(8): d.arc([j * 160 - 80, ground - 30, j * 160 + 120, ground + 40], 200, 340, fill=DSAND, width=5)
    return im, d

def ostrich(d, x, foot, s, head=None, run=None, face=1):
    """feet at y=foot; head=(hx,hy) target for the head; run=phase for running legs"""
    bx, by = x, foot - 1.25 * s
    for j, sg in enumerate((-1, 1)):
        if run is None:
            d.line([(bx + sg * 0.15 * s, by + 0.2 * s), (bx + sg * 0.2 * s, foot - 0.55 * s), (bx + sg * 0.15 * s, foot)], fill=(230, 160, 150), width=int(0.08 * s), joint='curve')
        else:
            a = run + j * math.pi
            kx, ky = bx + sg * 0.1 * s + 0.25 * s * math.sin(a), foot - 0.6 * s
            fx, fy = bx + 0.45 * s * math.sin(a + 0.6), foot - max(0, 0.25 * s * math.cos(a))
            d.line([(bx, by + 0.2 * s), (kx, ky), (fx, fy)], fill=(230, 160, 150), width=int(0.08 * s), joint='curve')
        d.line([(bx + sg * 0.15 * s - 0.1 * s, foot), (bx + sg * 0.15 * s + 0.12 * s * face, foot)], fill=(200, 130, 120), width=int(0.06 * s))
    d.ellipse([bx - 0.65 * s, by - 0.42 * s, bx + 0.65 * s, by + 0.35 * s], fill=(35, 32, 36), outline=(10, 10, 12), width=3)
    d.ellipse([bx - face * 0.85 * s - 0.25 * s, by - 0.4 * s, bx - face * 0.85 * s + 0.2 * s, by + 0.05 * s], fill=(245, 245, 240))
    nx, ny = bx + face * 0.5 * s, by - 0.25 * s
    hx, hy = head if head else (bx + face * 0.7 * s, by - 1.05 * s)
    mx, my = (nx + hx) / 2 + face * 0.15 * s, (ny + hy) / 2
    d.line([(nx, ny), (mx, my), (hx, hy)], fill=(225, 175, 160), width=int(0.11 * s), joint='curve')
    d.ellipse([hx - 0.14 * s, hy - 0.12 * s, hx + 0.14 * s, hy + 0.12 * s], fill=(225, 175, 160), outline=(120, 80, 70), width=2)
    d.polygon([(hx + face * 0.1 * s, hy - 0.03 * s), (hx + face * 0.3 * s, hy + 0.02 * s), (hx + face * 0.1 * s, hy + 0.08 * s)], fill=(200, 140, 80))
    d.ellipse([hx + face * 0.02 * s - 0.04 * s, hy - 0.07 * s, hx + face * 0.02 * s + 0.04 * s, hy + 0.01 * s], fill=(10, 10, 10))

def sA(t, p):
    im, d = desert(640)
    d.ellipse([700, 625, 800, 655], fill=DSAND)
    ostrich(d, 600, 640, 200, head=(730, 650))
    d.rectangle([690, 646, 810, 700], fill=SAND)
    stamp(im, 720, 300, 'MYTH', 140, RED, t - Wd('sand') + 0.1, rot=-8)
    return im

def sB(t, p):
    im, d = desert(560)
    d.rectangle([0, 560, W, PANEL_H], fill=(170, 135, 80))
    ostrich(d, 620, 560, 200, head=(760, 640))
    d.rectangle([700, 562, 840, 700], fill=(170, 135, 80)); d.ellipse([735, 615, 790, 665], fill=(225, 175, 160))
    for j in range(3):
        yy = 640 - ((t * 80 + j * 40) % 120)
        d.ellipse([800 + j * 30, yy, 830 + j * 30, yy + 30], outline=(255, 255, 255), width=4)
    xmark(d, 840, 610, 60, (t - Wd('suffocate')) / 0.4, w=16)
    pill(im, 700, 200, 'NO AIR DOWN THERE', 50, RED, k=popk(t, Wd('suffocate')))
    return im

def sC(t, p):
    im, d = desert(640)
    ostrich(d, 760, 640, 200)
    k = popk(t, Wd('so') - 0.1)
    if k > 0: txt(d, (520, 300), '?', max(10, int(300 * k)), fill=(255, 225, 60), stroke=10, sfill=(0, 0, 0))
    pill(im, 640, 90, 'WHERE DID IT COME FROM?', 46, BLACK, k=popk(t, Wd('where')))
    return im

def sD(t, p):
    im, d = desert(480)
    d.rectangle([0, 480, W, PANEL_H], fill=SAND)
    k = ease((t - Wd('dig') + 0.1) / 0.6)
    d.chord([560, 480 - 10, 1000, 480 + 170 * k], 0, 180, fill=(150, 115, 65))
    for j in range(5):
        ex = 640 + j * 70; ey = 520 + 30 * (j % 2)
        if t > Wd('eggs') - 0.2 + j * 0.06:
            a = (t - Wd('turn')) * 3 if t > Wd('turn') else 0
            L = Image.new('RGBA', (80, 100), (0, 0, 0, 0)); ImageDraw.Draw(L).ellipse([8, 4, 72, 96], fill=(250, 245, 230), outline=(150, 140, 120), width=3)
            L = L.rotate(math.degrees(a) % 360, Image.BICUBIC, expand=True); im.alpha_composite(L, (int(ex - L.width / 2), int(ey - L.height / 2)))
    d = ImageDraw.Draw(im)
    dip = ease((t - Wd('lower') + 0.1) / 0.6) * (0.85 + 0.15 * math.sin(t * 4))
    hx, hy = lerp(720, 790, dip), lerp(230, 520, dip)
    ostrich(d, 560, 480, 170, head=(hx, hy))
    pill(im, 700, 90, 'NEST = HOLE IN THE GROUND', 42, BLACK, k=popk(t, Wd('hole')))
    pill(im, 780, 700, 'HEAD DOWN TO TURN EGGS', 42, GREEN, k=popk(t, Wd('turn')))
    return im

def sE(t, p):
    im, d = desert(560)
    ostrich(d, 760, 560, 90, head=(790, 565))
    d.rectangle([770, 562, 820, 590], fill=SAND)
    M = Image.new('L', (W, PANEL_H), 0); ImageDraw.Draw(M).ellipse([480, 200, 1060, 780], fill=255)
    dark = Image.new('RGBA', (W, PANEL_H), (0, 0, 0, 230)); dark.putalpha(M.point(lambda v: 230 - int(v * 0.9)))
    im.alpha_composite(dark)
    d = ImageDraw.Draw(im); d.ellipse([480, 200, 1060, 780], outline=(20, 20, 20), width=14)
    pill(im, 770, 120, 'FROM FAR AWAY...', 50, BLACK, k=popk(t, Wd('far')))
    pill(im, 770, 700, 'LOOKS LIKE HEAD IN SAND', 40, RED, k=popk(t, Wd('looks')))
    return im

def sF(t, p):
    im, d = desert(640)
    for j in range(6):
        yy = 300 + j * 50; x0 = (t * 900 + j * 170) % 600
        d.line([(x0, yy), (x0 + 120, yy)], fill=(255, 255, 255), width=6)
    ostrich(d, 720, 640, 200, run=t * 16)
    cx, cy, R = 380, 220, 120
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(250, 250, 245), outline=INK, width=8)
    v = 70 * ease((t - Wd('seventy') + 0.4) / 0.8)
    a = math.radians(-220 + 260 * v / 100)
    d.line([(cx, cy), (cx + (R - 20) * math.cos(a), cy + (R - 20) * math.sin(a))], fill=(235, 40, 40), width=10)
    txt(d, (cx, cy + 55), f'{int(v)} km/h', 40, fill=INK)
    pill(im, 640, 90, 'DANGER? SPRINT.', 50, RED, k=popk(t, Wd('danger')))
    return im

def sG(t, p):
    im, d = desert(640)
    ostrich(d, 760, 640, 200)
    pill(im, 560, 120, 'BELIEVED IT?', 56, BLACK, k=popk(t, Wd('comment')))
    pill(im, 560, 220, 'COMMENT', 56, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.2))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('if'), sB, 'facepalm'), (c('so'), sC, 'thinking'), (c('ostriches', 2), sD, 'point'),
         (c('from', 2), sE, 'skeptic'), (c('and', 2), sF, 'excited'), (c('comment'), sG, 'thumbs')]
E.run(['DO OSTRICHES', 'HIDE IN SAND?'], SHOTS, sys.argv, accent=(255, 200, 90), pose_cues=[(Wd('sand') + 0.4, 'skeptic'), (Wd('turn'), 'thumbs')],
      thuds=[Wd('sand'), Wd('suffocate'), Wd('seventy')], pops=[Wd('where'), Wd('hole'), Wd('turn'), Wd('far'), Wd('looks'), Wd('danger'), Wd('comment')], key=3)
