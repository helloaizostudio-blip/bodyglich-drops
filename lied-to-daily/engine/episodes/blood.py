import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('blood')
BLUE = (50, 90, 220); BR = (225, 30, 40); DR = (130, 18, 28); SKIN = (236, 196, 160)
def arm(d, vein=(96, 128, 178)):
    d.polygon([(-20, 300), (700, 330), (830, 345), (830, 500), (700, 512), (-20, 560)], fill=SKIN, outline=(120, 80, 60), width=5)
    d.ellipse([790, 318, 1020, 528], fill=SKIN, outline=(120, 80, 60), width=5)
    d.polygon([(800, 340), (700, 332), (700, 510), (800, 505)], fill=SKIN)
    for x in (890, 930, 970): d.line([(x, 360), (x + 30, 480)], fill=(205, 160, 125), width=5)
    for pts in ([(0, 432), (300, 420), (560, 400), (780, 412)], [(300, 420), (480, 470), (760, 468)], [(560, 400), (700, 362)], [(120, 428), (260, 480), (380, 500)]):
        d.line(pts, fill=vein, width=13, joint='curve')

def sA(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    drop(d, 560, 450 + 8 * math.sin(t * 3), 150, BLUE)
    stamp(im, 600, 600, 'NEVER', 130, RED, t - Wd('never'))
    return im

def sB(t, p):
    im = bg((60, 50, 40), (30, 24, 20), grid=False); d = ImageDraw.Draw(im)
    d.rounded_rectangle([250, 50, 990, 760], 16, fill=(250, 246, 235), outline=(90, 70, 50), width=6)
    txt(d, (620, 110), 'BIOLOGY  ·  PAGE 42', 34, fill=(90, 70, 50))
    cx = 620
    d.ellipse([cx - 55, 160, cx + 55, 270], outline=INK, width=6)
    d.rounded_rectangle([cx - 90, 280, cx + 90, 560], 40, outline=INK, width=6)
    for sg in (-1, 1):
        d.line([(cx + sg * 90, 300), (cx + sg * 170, 500)], fill=INK, width=6); d.line([(cx + sg * 40, 560), (cx + sg * 60, 740)], fill=INK, width=6)
    k = ease((t - Wd('paint') + 0.3) / 1.0)
    for sg, col in ((-1, BLUE), (1, BR)):
        pts = [(cx + sg * 14, 250), (cx + sg * 14, 330), (cx + sg * 30, 540), (cx + sg * 48, 720)]
        n = max(2, int(1 + k * 3.99)); d.line(pts[:n], fill=col, width=12, joint='curve')
        if k > 0.4: d.line([(cx + sg * 14, 330), (cx + sg * 80, 330), (cx + sg * 150, 480)], fill=col, width=10, joint='curve')
    d.polygon([(cx - 30, 345), (cx + 30, 345), (cx, 400)], fill=BR); d.ellipse([cx - 32, 325, cx, 362], fill=BR); d.ellipse([cx, 325, cx + 32, 362], fill=BR)
    pill(im, 840, 200, 'VEINS = BLUE?', 40, (50, 90, 220, 255), k=popk(t, Wd('veins')), rot=-6)
    return im

def sC(t, p):
    im = bg(); d = ImageDraw.Draw(im); arm(d)
    pill(im, 560, 130, 'YOUR WRIST', 50, BLACK, k=popk(t, Wd('wrist') - 0.2))
    pill(im, 700, 650, 'LOOKS BLUE...', 54, (50, 90, 220, 255), k=popk(t, Wd('look')))
    return im

def sD(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    pill(im, 560, 90, 'WHAT PEOPLE THINK', 48, BLACK, k=popk(t, Wd('people') - 0.2))
    d.line([(300, 430), (1000, 430)], fill=(200, 230, 255), width=6)
    for x in range(310, 1000, 40): d.line([(x, 430), (x + 20, 430)], fill=(20, 30, 50), width=6)
    txt(d, (930, 395), 'AIR', 44, fill=(200, 230, 255))
    q = ease((t - Wd('turns') + 0.5) / 1.3); y = lerp(230, 640, q)
    drop(d, 620, y, 80, BLUE if y < 430 else BR)
    if y >= 430: txt(d, (780, 600), 'RED?!', 70, fill=(255, 120, 120))
    return im

def sE(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    stamp(im, 560, 110, 'ALWAYS RED', 80, RED, t - Wd('but'), rot=-3)
    k1 = popk(t, Wd('oxygen') - 0.3); k2 = popk(t, Wd('without') - 0.2)
    if k1 > 0: drop(d, 360, 460, 110 * k1, BR); pill(im, 360, 640, 'WITH OXYGEN', 40, RED, k=k1)
    if k2 > 0: drop(d, 800, 460, 110 * k2, DR); pill(im, 800, 640, 'WITHOUT OXYGEN', 40, (130, 18, 28, 255), k=k2)
    return im

def sF(t, p):
    im = bg(); d = ImageDraw.Draw(im); arm(d)
    pill(im, 560, 130, 'SO WHY BLUE?', 54, BLACK, k=popk(t, Wd('your', 3)))
    stamp(im, 680, 640, 'YOUR SKIN', 90, (200, 120, 40, 255), t - Wd('skin'), rot=-6)
    return im

def sG(t, p):
    im = Image.new('RGBA', (W, PANEL_H), (190, 220, 245, 255)); d = ImageDraw.Draw(im)
    d.rectangle([0, 250, W, 420], fill=SKIN); d.rectangle([0, 420, W, PANEL_H], fill=(226, 150, 140))
    d.line([(0, 250), (W, 250)], fill=(150, 100, 80), width=6)
    d.rounded_rectangle([420, 520, 1100, 610], 40, fill=DR, outline=(70, 8, 12), width=6)
    txt(d, (980, 565), 'VEIN', 40); txt(d, (990, 335), 'SKIN', 40, fill=(150, 100, 80))
    d.ellipse([930, 90, 1050, 170], fill='white', outline=INK, width=6); d.ellipse([965, 105, 1015, 155], fill=(70, 50, 30)); d.ellipse([980, 120, 1000, 140], fill=(0, 0, 0))
    a = ease((t - Wd('red', 4)) / 1.2)
    if a > 0:
        pts = [(520, 20), (580, 250), (660, 560)]
        if a < 0.4: d.line([pts[0], (lerp(520, 580, a / 0.4), lerp(20, 250, a / 0.4))], fill=BR, width=16)
        else:
            q = (a - 0.4) / 0.6; d.line([pts[0], pts[1]], fill=BR, width=16)
            for j in range(10):
                if j / 10 < q: d.line([(lerp(580, 660, j / 10), lerp(250, 560, j / 10)), (lerp(580, 660, (j + 0.7) / 10), lerp(250, 560, (j + 0.7) / 10))], fill=mix(BR, (226, 150, 140), j / 12), width=int(16 - j))
    pill(im, 740, 670, 'RED: ABSORBED', 44, RED, k=popk(t, Wd('absorbed') - 0.2))
    b = ease((t - Wd('blue', 5)) / 1.3)
    if b > 0:
        pts = [(740, 20), (800, 250), (830, 340), (960, 175)]
        seg = b * 3; n = int(seg); fr = seg - n; dr = pts[:n + 1]
        if n < 3: dr.append((lerp(pts[n][0], pts[n + 1][0], fr), lerp(pts[n][1], pts[n + 1][1], fr)))
        if len(dr) > 1: d.line(dr, fill=BLUE, width=16, joint='curve')
    pill(im, 500, 150, 'BLUE: BOUNCES BACK', 44, (50, 90, 220, 255), k=popk(t, Wd('bounces')))
    return im

def sH(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    q = ease((t - Wd('drawn') + 0.6) / 1.6)
    d.rounded_rectangle([500, 120, 660, 660], 70, fill=(210, 230, 245), outline=(240, 250, 255), width=8)
    top = lerp(640, 230, q)
    d.rounded_rectangle([512, top, 648, 648], 60, fill=DR)
    if top < 590: d.rectangle([512, top, 648, top + 50], fill=DR)
    d.rounded_rectangle([480, 90, 680, 140], 12, fill=(120, 60, 160))
    d.line([(530, 170), (530, 600)], fill=(255, 255, 255), width=8)
    pill(im, 840, 330, 'FROM A VEIN', 44, BLACK, k=popk(t, Wd('vein')))
    stamp(im, 800, 520, 'DARK RED', 84, RED, t - Wd('dark'), rot=-6)
    return im

def sI(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    drop(d, 560, 420, 120, BLUE); xmark(d, 560, 380, 150, (t - Wd('comment')) / 0.35, w=30)
    pill(im, 560, 100, 'TEACHER SAID BLUE?', 54, BLACK, k=popk(t, Wd('teacher') - 0.2))
    pill(im, 720, 690, 'COMMENT BELOW', 54, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.3))
    return im

c = lambda w, n=1: Wd(w, n) - 0.15
SHOTS = [(0, sA, 'point'), (c('school'), sB, 'skeptic'), (c('and'), sC, 'thinking'), (c('so'), sD, 'shrug'), (c('but'), sE, 'excited'),
         (c('your', 3), sF, 'point'), (c('red', 4), sG, 'thinking'), (c("that's"), sH, 'thumbs'), (c('comment'), sI, 'smug')]
E.run(['YOUR BLOOD IS', 'NEVER BLUE'], SHOTS, sys.argv, accent=(90, 150, 255), pose_cues=[(Wd('not'), 'facepalm'), (Wd('while'), 'excited'), (Wd('skin'), 'shocked')],
      thuds=[Wd('never'), Wd('but'), Wd('skin'), Wd('dark')], pops=[Wd('veins'), Wd('look'), Wd('oxygen'), Wd('without'), Wd('absorbed'), Wd('bounces'), Wd('vein'), Wd('comment')], key=2)
