import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
from cta import share_panel, tighten
E.init('tongue'); tighten()

PINK = (238, 120, 140); DPINK = (170, 60, 80)
ZONES = [('BITTER', (120, 90, 200)), ('SOUR', (240, 200, 40)), ('SALTY', (60, 150, 230)), ('SWEET', (240, 90, 160))]

def tongue(im, cx, cy, s=1.0, zones=0.0, labels=True, glow=None):
    w, h = int(420 * s), int(560 * s)
    m = Image.new('L', (w, h), 0); dm = ImageDraw.Draw(m)
    dm.rounded_rectangle([0, 0, w, h * 0.7], int(w * 0.35), fill=255); dm.ellipse([0, h * 0.35, w, h], fill=255)
    base = Image.new('RGBA', (w, h), PINK + (255,))
    if zones > 0:
        Z = Image.new('RGBA', (w, h), (0, 0, 0, 0)); dz = ImageDraw.Draw(Z); a = int(230 * zones)
        dz.rectangle([0, 0, w, h * 0.28], fill=ZONES[0][1] + (a,))
        for sg in (0, 1):
            x0, x1 = (0, w * 0.3) if sg == 0 else (w * 0.7, w)
            dz.rectangle([x0, h * 0.28, x1, h * 0.55], fill=ZONES[1][1] + (a,))
            dz.rectangle([x0, h * 0.55, x1, h * 0.8], fill=ZONES[2][1] + (a,))
        dz.rectangle([0, h * 0.8, w, h], fill=ZONES[3][1] + (a,))
        base.alpha_composite(Z)
    if glow: base.alpha_composite(Image.new('RGBA', (w, h), glow))
    L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); L.paste(base, (0, 0), m)
    dl = ImageDraw.Draw(L); dl.line([(w / 2, h * 0.08), (w / 2, h * 0.75)], fill=DPINK, width=max(3, int(6 * s)))
    im.alpha_composite(L, (int(cx - w / 2), int(cy - h / 2)))
    if zones > 0.5 and labels:
        d = ImageDraw.Draw(im); top = cy - h / 2
        for name, y in [('BITTER', 0.14), ('SOUR', 0.42), ('SALTY', 0.67), ('SWEET', 0.9)]:
            txt(d, (cx, top + h * y), name, int(40 * s), fill=(255, 255, 255), stroke=6)

def sA(t, p):
    im = bg((50, 25, 45), (20, 8, 18)); d = ImageDraw.Draw(im)
    tongue(im, 540, 360, 1.05, zones=1.0)
    stamp(im, 560, 360, 'WRONG', 130, (230, 40, 40, 255), t - Wd('wrong'), rot=-14)
    return im

def sB(t, p):
    im = bg((50, 25, 45), (20, 8, 18)); d = ImageDraw.Draw(im)
    tongue(im, 540, 380, 1.05, zones=1 - ease((t - Wd('every')) / 0.6))
    spots = [(430, 180), (650, 180), (420, 300), (660, 300), (430, 420), (650, 420), (470, 560), (610, 560)]
    for j, (w_, col) in enumerate([('sweet', ZONES[3][1]), ('salty', ZONES[2][1]), ('sour', ZONES[1][1]), ('bitter', ZONES[0][1])]):
        k = popk(t, Wd(w_))
        if k > 0:
            for q, (x, y) in enumerate(spots):
                ox, oy = [(-22, -22), (22, -22), (-22, 22), (22, 22)][j]
                r = 24 * k; d.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=col + (255,), outline=(255, 255, 255), width=3)
            pill(im, [160, 920, 160, 920][j], [250, 250, 450, 450][j], w_.upper(), 44, col + (255,), k=k)
    pill(im, 540, 90, 'ALL OF IT TASTES ALL OF THEM', 44, BLACK, k=popk(t, Wd('taste')))
    return im

def paper(im, cx, cy, year, head, sub, k, rot=-5, chart=None):
    L = Image.new('RGBA', (560, 520), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([0, 0, 559, 519], fill=(240, 234, 215), outline=(90, 80, 60), width=6)
    dl.text((280, 60), head, font=F900(46), fill=(30, 30, 30), anchor='mm')
    dl.text((280, 115), sub, font=F800(30), fill=(90, 80, 70), anchor='mm')
    if chart: chart(dl)
    dl.text((280, 470), year, font=F900(60), fill=(180, 30, 30), anchor='mm')
    L = L.rotate(rot, Image.BICUBIC, expand=True)
    scaled(im, L, cx, cy, k)

def sC(t, p):
    im = bg((45, 40, 30), (18, 15, 10)); d = ImageDraw.Draw(im)
    def ch(dl):
        dl.line([(60, 380), (500, 380)], fill=(40, 40, 40), width=4); dl.line([(60, 160), (60, 380)], fill=(40, 40, 40), width=4)
        pts = [(60 + i * 44, 270 + 10 * math.sin(i * 1.3)) for i in range(11)]
        dl.line(pts, fill=(30, 90, 200), width=6)
        dl.text((280, 410), 'TIP          SIDES          BACK', font=F800(24), fill=(60, 60, 60), anchor='mm')
    paper(im, 540, 400, '1901', 'GERMAN STUDY', 'taste sensitivity', ease((t - Wd('the', 2) + 0.1) / 0.4), chart=ch)
    pill(im, 540, 80, 'TINY DIFFERENCES', 56, BLACK, k=popk(t, Wd('tiny')))
    return im

def sD(t, p):
    im = bg((30, 30, 55), (10, 10, 25)); d = ImageDraw.Draw(im)
    tb = Wd('textbooks')
    if t < tb - 0.1:
        k = ease((t - Wd('nineteen', 2) + 0.2) / 0.4)
        if k > 0: txt(d, (230, 120), '1942', max(10, int(110 * k)), fill=YEL, stroke=8)
        pill(im, 300, 240, 'HARVARD PROFESSOR', 44, (160, 30, 40, 255), k=popk(t, Wd('harvard')))
        tongue(im, 780, 400, 0.8, zones=ease((t - Wd('redrew')) / 0.5))
        pill(im, 780, 90, 'STRICT ZONES', 46, BLACK, k=popk(t, Wd('strict')))
    else:
        for j in range(4):
            k = popk(t, tb + 0.25 * j)
            if k > 0:
                x = 200 + j * 230; L = Image.new('RGBA', (220, 300), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
                dl.rounded_rectangle([0, 0, 219, 299], 12, fill=[(200, 60, 60), (60, 120, 200), (60, 160, 90), (200, 150, 40)][j] + (255,), outline=(20, 20, 20), width=5)
                dl.text((110, 40), 'SCIENCE', font=F900(30), fill='white', anchor='mm')
                tmp = Image.new('RGBA', (220, 300), (0, 0, 0, 0)); tongue(tmp, 110, 175, 0.32, zones=1, labels=False)
                L.alpha_composite(tmp); scaled(im, L.rotate(6 - 4 * j, Image.BICUBIC, expand=True), x, 350, k)
        pill(im, 540, 620, 'COPIED FOR DECADES', 54, RED, k=popk(t, Wd('decades')))
    return im

def sE(t, p):
    im = bg((50, 25, 45), (20, 8, 18)); d = ImageDraw.Draw(im)
    st = Wd('still')
    tongue(im, 420, 380, 1.05, glow=(255, 230, 120, int(90 * ease((t - st) / 0.4))))
    q = ease((t - Wd('sugar') + 0.1) / 0.7); y = lerp(-80, 230, q)
    d.rounded_rectangle([360, y - 60, 480, y + 60], 14, fill=(255, 255, 255), outline=(180, 180, 180), width=4)
    for a, b in [(385, 20), (420, -15), (455, 25)]: d.ellipse([a - 6, y + b - 6, a + 6, y + b + 6], fill=(220, 220, 230))
    pill(im, 790, 100, 'BACK = BITTER ONLY?', 38, BLACK, k=popk(t, Wd('back')))
    if t > st - 0.1:
        check(d, 850, 330, 80, (t - st) / 0.4, w=22); pill(im, 850, 470, 'STILL SWEET', 52, GREEN, k=popk(t, st))
    return im

def sF(t, p):
    return share_panel(t, Wd('send'), bottom='WHO BELIEVED IT')

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('every'), sB, 'point'), (c('the', 2), sC, 'thinking'), (c('then'), sD, 'skeptic'),
         (c('try'), sE, 'excited'), (c('send'), sF, 'thumbs')]
E.run(['YOUR TONGUE MAP', 'WAS A LIE'], SHOTS, sys.argv, accent=(255, 120, 150), pose_cues=[(Wd('wrong'), 'facepalm'), (Wd('textbooks'), 'shrug'), (Wd('still'), 'smug')],
      thuds=[Wd('wrong'), Wd('strict'), Wd('still')], pops=[Wd('sweet'), Wd('salty'), Wd('sour'), Wd('bitter'), Wd('tiny'), Wd('harvard'), Wd('decades'), Wd('send')], key=9)
