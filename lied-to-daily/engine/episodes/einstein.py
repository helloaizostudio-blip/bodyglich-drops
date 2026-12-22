import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
from cta import share_panel, tighten
E.init('einstein'); tighten()

SKIN = (240, 205, 170); SUIT = (110, 80, 60); HAIR = (245, 245, 245)
def albert(d, x, y, s, laugh=0.0, t=0.0):
    """cartoon physicist: wild white hair, moustache, brown jacket. y = chin"""
    d.rounded_rectangle([x - 0.9 * s, y + 0.15 * s, x + 0.9 * s, y + 1.9 * s], int(0.4 * s), fill=SUIT, outline=(50, 35, 25), width=5)
    d.polygon([(x - 0.25 * s, y + 0.15 * s), (x + 0.25 * s, y + 0.15 * s), (x, y + 0.7 * s)], fill=(250, 250, 250))
    for a in range(0, 360, 30):  # hair puffs
        r = 0.75 * s + 0.08 * s * math.sin(a * 3 + t * 5)
        hx, hy = x + r * math.cos(math.radians(a)), y - 0.75 * s + 0.8 * r * math.sin(math.radians(a))
        if hy < y - 0.35 * s: d.ellipse([hx - 0.28 * s, hy - 0.28 * s, hx + 0.28 * s, hy + 0.28 * s], fill=HAIR, outline=(180, 180, 180), width=3)
    d.ellipse([x - 0.6 * s, y - 1.45 * s, x + 0.6 * s, y + 0.05 * s], fill=SKIN, outline=(90, 60, 40), width=4)
    for sg in (-1, 1):
        d.ellipse([x + sg * 0.85 * s - 0.25 * s, y - 1.0 * s, x + sg * 0.85 * s + 0.25 * s, y - 0.45 * s], fill=HAIR, outline=(180, 180, 180), width=3)
        ex = x + sg * 0.24 * s
        if laugh > 0.5: d.arc([ex - 0.1 * s, y - 0.92 * s, ex + 0.1 * s, y - 0.72 * s], 200, 340, fill=(20, 20, 20), width=6)
        else: d.ellipse([ex - 0.06 * s, y - 0.9 * s, ex + 0.06 * s, y - 0.76 * s], fill=(20, 20, 20))
        d.line([(ex - 0.13 * s, y - 1.02 * s), (ex + 0.13 * s, y - 1.02 * s)], fill=HAIR, width=int(0.06 * s))
    d.ellipse([x - 0.08 * s, y - 0.75 * s, x + 0.08 * s, y - 0.5 * s], fill=mix(SKIN, (200, 120, 100), 0.4))
    d.chord([x - 0.32 * s, y - 0.55 * s, x + 0.32 * s, y - 0.25 * s], 180, 360, fill=HAIR, outline=(180, 180, 180), width=3)
    if laugh > 0: d.chord([x - 0.2 * s, y - 0.42 * s, x + 0.2 * s, y - 0.42 * s + 0.3 * s * laugh], 0, 180, fill=(120, 30, 40))

def board(d, x0, y0, x1, y1):
    d.rectangle([x0 - 18, y0 - 18, x1 + 18, y1 + 18], fill=(150, 100, 60))
    d.rectangle([x0, y0, x1, y1], fill=(30, 70, 50))

def sA(t, p):  # report card F
    im = bg((40, 40, 70), (15, 15, 30)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([300, 80, 780, 600], 20, fill=(250, 245, 230), outline=(60, 60, 60), width=6)
    txt(d, (540, 140), 'REPORT CARD', 50, fill=(40, 40, 60))
    for j, (sub, g) in enumerate([('PHYSICS', 'A'), ('MATH', 'F'), ('LATIN', 'B')]):
        y = 250 + j * 110; txt(d, (360, y), sub, 52, fill=(40, 40, 40), anchor='lm')
        txt(d, (700, y), g, 80, fill=RED[:3] if g == 'F' else (40, 40, 40))
    xmark(d, 700, 360, 70, (t - Wd('never') + 0.05) / 0.35, w=18)
    stamp(im, 560, 470, 'FAKE', 120, (230, 40, 40, 255), t - Wd('fake'), rot=-14)
    return im

def sB(t, p):  # calculus by 15
    im = bg((30, 50, 40), (10, 20, 15), grid=False); d = ImageDraw.Draw(im)
    board(d, 120, 70, 960, 470)
    eqs = ['d/dx (x²) = 2x', 'f(x) = x³ + 2x', "f'(x) = 3x² + 2"]
    for j, e in enumerate(eqs):
        k = ease((t - Wd('before') - 0.2 - 0.9 * j) / 0.7)
        if k > 0:
            s = e[:max(1, int(len(e) * k))]; txt(d, (170, 140 + j * 110), s, 62, fill=(240, 240, 230), anchor='lm', f=F800)
    k = popk(t, Wd('fifteen'))
    if k > 0: txt(d, (790, 600), 'AGE 15', max(10, int(110 * k)), fill=YEL, stroke=8)
    pill(im, 290, 610, 'SELF-TAUGHT', 54, (40, 140, 90, 255), k=popk(t, Wd('taught')))
    return im

def sC(t, p):  # 1935 newspaper
    im = bg((60, 50, 40), (25, 20, 15)); d = ImageDraw.Draw(im)
    k = ease((t - Wd('newspaper') + 0.3) / 0.5)
    L = Image.new('RGBA', (640, 560), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([0, 0, 640, 560], fill=(235, 228, 205), outline=(80, 70, 50), width=6)
    dl.text((320, 50), 'THE DAILY NEWS', font=F900(52), fill=(30, 30, 30), anchor='mm')
    dl.line([(30, 90), (610, 90)], fill=(30, 30, 30), width=4)
    dl.text((320, 170), 'GREATEST GENIUS', font=F900(50), fill=(30, 30, 30), anchor='mm')
    dl.text((320, 240), 'FAILED MATH!', font=F900(66), fill=(180, 20, 20), anchor='mm')
    for j in range(6): dl.line([(40, 310 + j * 38), (600 if j % 3 else 420, 310 + j * 38)], fill=(150, 140, 120), width=12)
    L = L.rotate(-6 + 10 * (1 - k), Image.BICUBIC, expand=True)
    if k > 0: scaled(im, L, 560, 360, 0.4 + 0.6 * k)
    k2 = popk(t, Wd('thirty'))
    if k2 > 0: txt(d, (190, 110), '1935', max(10, int(110 * k2)), fill=YEL, stroke=8)
    return im

def sD(t, p):  # his reply
    im = bg((50, 35, 80), (18, 12, 35)); d = ImageDraw.Draw(im)
    lg = 1.0 if Wd('laughed') - 0.1 < t < Wd('i') else 0.0
    albert(d, 850, 450, 175, laugh=lg * (0.6 + 0.4 * abs(math.sin(t * 12))), t=t)
    if lg: txt(d, (430, 140), 'HA HA', 80, fill=YEL, stroke=6)
    bubble(im, 300, 300, '"I NEVER FAILED\nIN MATHEMATICS."', 46, k=popk(t, Wd('i')))
    if t > Wd('before', 2) - 0.1:
        bubble(im, 300, 600, '"BEFORE 15, I HAD\nMASTERED CALCULUS."', 42, k=popk(t, Wd('before', 2) - 0.1))
    pill(im, 820, 90, '— EINSTEIN, 1935', 40, BLACK, k=popk(t, Wd('said')))
    return im

def sE(t, p):
    im = bg((60, 30, 30), (25, 10, 10)); d = ImageDraw.Draw(im)
    person(d, 820, 330, 260, shirt=(200, 80, 60))
    bubble(im, 300, 360, 'A GENIUS\nFAILED MATH!', 72, k=popk(t, Wd('genius') - 0.1))
    stamp(im, 470, 330, 'WRONG', 110, (230, 40, 40, 255), t - Wd('math', 3) - 0.1, rot=-12)
    return im

def sF(t, p):
    return share_panel(t, Wd('send'))

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('before'), sB, 'point'), (c('in'), sC, 'skeptic'), (c('einstein', 2), sD, 'excited'), (c('so'), sE, 'skeptic'), (c('send'), sF, 'thumbs')]
E.run(['EINSTEIN NEVER', 'FAILED MATH'], SHOTS, sys.argv, accent=(255, 200, 60), pose_cues=[(Wd('fake'), 'facepalm'), (Wd('newspaper'), 'thinking'), (Wd('i'), 'smug'), (Wd('send'), 'point')],
      thuds=[Wd('never'), Wd('fake'), Wd('i')], pops=[Wd('fifteen'), Wd('taught'), Wd('thirty'), Wd('newspaper'), Wd('before', 2), Wd('send')], key=7)
