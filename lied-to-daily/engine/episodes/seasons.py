import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw, ImageFilter
E.init('seasons')

def space(t):
    im = bg((10, 12, 30), (2, 3, 10), grid=False); stars(ImageDraw.Draw(im), t=t); return im

def sun(img, x, y, r, t=0.0):
    L = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.ellipse([x - r * 1.5, y - r * 1.5, x + r * 1.5, y + r * 1.5], fill=(255, 190, 60, 90))
    L = L.filter(ImageFilter.GaussianBlur(r * 0.3)); img.alpha_composite(L)
    d = ImageDraw.Draw(img); d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 210, 70), outline=(255, 150, 30), width=6)

def tilted_earth(img, cx, cy, R, tilt_deg, lit_north=0.0):
    earth(img, cx, cy, R)
    d = ImageDraw.Draw(img); a = math.radians(tilt_deg)
    dx, dy = math.sin(a) * R * 1.35, -math.cos(a) * R * 1.35
    d.line([(cx - dx, cy - dy), (cx + dx, cy + dy)], fill=(255, 255, 255), width=6)
    ex, ey = math.cos(a) * R, math.sin(a) * R
    d.line([(cx - ex, cy - ey), (cx + ex, cy + ey)], fill=(255, 225, 60), width=4)
    if lit_north > 0:
        L = Image.new('RGBA', img.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.pieslice([cx - R, cy - R, cx + R, cy + R], 180 + tilt_deg, 360 + tilt_deg, fill=(255, 220, 90, int(110 * lit_north)))
        img.alpha_composite(L)

def sA(t, p):
    im = space(t); sun(im, 300, 350, 130, t)
    x = lerp(900, 640, ease((t - Wd('closer') + 0.3) / 0.8)); earth(im, x, 350, 70)
    d = ImageDraw.Draw(im)
    pill(im, 700, 120, 'CLOSER = HOTTER?', 54, BLACK, k=popk(t, 0.1))
    stamp(im, 720, 620, 'WRONG', 120, RED, t - Wd('sun') + 0.1, rot=-8)
    return im

def sB(t, p):
    im = space(t); d = ImageDraw.Draw(im)
    cx, cy, a, b = 720, 360, 300, 220
    d.ellipse([cx - a, cy - b, cx + a, cy + b], outline=(120, 130, 170), width=4)
    sun(im, cx - 70, cy, 80, t)
    u = ease((t - Wd('closest') + 0.2) / 0.8); ang = math.pi * (0.5 + 0.5 * u)
    ex, ey = cx + a * math.cos(ang), cy + b * math.sin(ang)
    earth(im, ex, ey, 44); d = ImageDraw.Draw(im)
    if u > 0.95:
        d.line([(cx - 70, cy), (ex, ey)], fill=(255, 225, 60), width=4)
        pill(im, 640, 100, 'EARLY JANUARY: CLOSEST', 46, BLACK, k=popk(t, Wd('january') - 0.1))
    if t > Wd('winter') - 0.1:
        for j in range(6):
            sx = 540 + j * 90; sy = 610 + 20 * math.sin(t * 3 + j)
            for k in range(3):
                aa = math.radians(k * 60); d.line([(sx - 18 * math.cos(aa), sy - 18 * math.sin(aa)), (sx + 18 * math.cos(aa), sy + 18 * math.sin(aa))], fill=(220, 240, 255), width=4)
        pill(im, 760, 700, 'WINTER UP NORTH', 48, (60, 120, 220, 255), k=popk(t, Wd('winter')))
    return im

def sC(t, p):
    im = space(t)
    tilt = 23 * ease((t - Wd('leans') + 0.2) / 0.6)
    tilted_earth(im, 740, 380, 210, tilt)
    d = ImageDraw.Draw(im)
    if t > Wd('leans'):
        d.line([(740, 380 - 300), (740, 380 + 300)], fill=(150, 160, 200), width=3)
        d.arc([740 - 120, 380 - 120, 740 + 120, 380 + 120], 270, 270 + tilt, fill=(255, 225, 60), width=8)
        txt(d, (840, 150), f'{int(round(tilt))}°', 80, fill=(255, 225, 60), stroke=6, sfill=(0, 0, 0))
    pill(im, 600, 90, "IT'S THE TILT", 56, BLACK, k=popk(t, Wd('tilt')))
    return im

def sD(t, p):
    im = space(t); sun(im, 160, 360, 120, t)
    lit = ease((t - Wd('points') + 0.2) / 0.6)
    d = ImageDraw.Draw(im)
    for j in range(5):
        y = 220 + j * 50; k = ease((t - Wd('direct') + 0.3 - j * 0.05) / 0.5)
        if k > 0: d.line([(300, 360 + (y - 360) * 0.4), (300 + (560 - 300) * k, y)], fill=(255, 220, 90), width=8)
    tilted_earth(im, 760, 380, 200, -23, lit_north=lit)
    pill(im, 760, 90, 'YOUR HALF FACES THE SUN', 44, BLACK, k=popk(t, Wd('half', 2)))
    pill(im, 760, 690, 'DIRECT LIGHT + LONGER DAYS', 40, (255, 190, 40, 255), fg=(15, 15, 15), k=popk(t, Wd('longer')))
    return im

def sE(t, p):
    im = space(t); sun(im, 160, 360, 120, t)
    tilted_earth(im, 760, 380, 200, -23, lit_north=1.0)
    stamp(im, 740, 640, 'SUMMER', 120, (240, 150, 0, 255), t - Wd('summer', 2), rot=-6)
    return im

def sF(t, p):
    im = space(t); sun(im, 160, 360, 110, t); tilted_earth(im, 780, 360, 170, -23, lit_north=0.6)
    pill(im, 740, 620, 'BELIEVED IT?', 54, BLACK, k=popk(t, Wd('comment')))
    pill(im, 740, 720, 'COMMENT', 54, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.2))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'skeptic'), (c('earth', 2), sB, 'shocked'), (c('seasons'), sC, 'point'), (c('so'), sD, 'thinking'),
         (c("that's"), sE, 'thumbs'), (c('comment'), sF, 'smug')]
E.run(['WHY IS SUMMER', 'HOT?'], SHOTS, sys.argv, accent=(255, 180, 60), pose_cues=[(Wd('sun') + 0.2, 'shocked'), (Wd('direct'), 'excited')],
      thuds=[Wd('sun'), Wd('january'), Wd('summer', 2)], pops=[Wd('winter'), Wd('tilt'), Wd('leans'), Wd('half', 2), Wd('longer'), Wd('comment')], key=6)
