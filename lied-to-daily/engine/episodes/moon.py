import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw, ImageFilter
E.init('moon')

def space(t):
    im = bg((10, 12, 30), (2, 3, 10), grid=False); stars(ImageDraw.Draw(im), 80, seed=4, t=t); return im

def sunb(img, x, y, r):
    L = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.ellipse([x - r * 1.5, y - r * 1.5, x + r * 1.5, y + r * 1.5], fill=(255, 190, 60, 90))
    img.alpha_composite(L.filter(ImageFilter.GaussianBlur(r * 0.3)))
    ImageDraw.Draw(img).ellipse([x - r, y - r, x + r, y + r], fill=(255, 210, 70), outline=(255, 150, 30), width=5)

def moon(img, x, y, r, lit_dir=None, face=None):
    """lit_dir: angle (radians) the light comes from; None = fully lit. face: angle of the near-side marker"""
    L = Image.new('RGBA', (int(2 * r + 4), int(2 * r + 4)), (0, 0, 0, 0)); d = ImageDraw.Draw(L); c = r + 2
    d.ellipse([c - r, c - r, c + r, c + r], fill=(205, 205, 210), outline=(140, 140, 150), width=3)
    for ox, oy, rr in [(-0.35, -0.3, 0.18), (0.3, 0.1, 0.22), (-0.1, 0.45, 0.13), (0.45, -0.4, 0.1), (-0.5, 0.2, 0.1)]:
        d.ellipse([c + ox * r - rr * r, c + oy * r - rr * r, c + ox * r + rr * r, c + oy * r + rr * r], fill=(170, 170, 178))
    if lit_dir is not None:
        M = Image.new('L', L.size, 0); dm = ImageDraw.Draw(M)
        deg = math.degrees(lit_dir); dm.pieslice([c - r, c - r, c + r, c + r], deg + 90, deg + 270, fill=200)
        L.paste(Image.new('RGBA', L.size, (15, 15, 30, 255)), (0, 0), Image.composite(M, Image.new('L', L.size, 0), L.split()[3]))
    if face is not None:
        fx, fy = c + 0.78 * r * math.cos(face), c + 0.78 * r * math.sin(face)
        d = ImageDraw.Draw(L); d.ellipse([fx - 0.14 * r, fy - 0.14 * r, fx + 0.14 * r, fy + 0.14 * r], fill=(255, 80, 80), outline=(120, 20, 20), width=2)
    img.alpha_composite(L, (int(x - c), int(y - c)))

def sA(t, p):
    im = space(t); moon(im, 700, 380, 230, lit_dir=0.0)
    d = ImageDraw.Draw(im); txt(d, (870, 120), '"DARK SIDE"', 56, fill=(200, 200, 220))
    stamp(im, 720, 680, 'MYTH', 130, RED, t - Wd('side') + 0.1, rot=-8)
    return im

def sB(t, p):
    im = space(t); sunb(im, 160, 300, 90)
    k1 = popk(t, Wd('far') - 0.1); k2 = popk(t, Wd('side', 3) - 0.1)
    if k1 > 0: moon(im, 560, 330, 140 * k1); pill(im, 560, 540, 'FAR SIDE', 44, BLACK, k=k1)
    if k2 > 0: moon(im, 880, 330, 140 * k2); pill(im, 880, 540, 'NEAR SIDE', 44, BLACK, k=k2)
    if t > Wd('sunlight'): pill(im, 720, 680, 'SAME SUNLIGHT', 54, (255, 190, 40, 255), fg=(15, 15, 15), k=popk(t, Wd('sunlight')))
    return im

def sC(t, p):
    im = space(t); d = ImageDraw.Draw(im)
    cx, cy, R = 730, 400, 270
    d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(90, 100, 140), width=3)
    earth(im, cx, cy, 80)
    ang = (t - Wd('spins')) * 1.1 - 0.6
    mx, my = cx + R * math.cos(ang), cy + R * math.sin(ang)
    moon(im, mx, my, 60, face=ang + math.pi)
    d = ImageDraw.Draw(im)
    if t > Wd('face'): d.line([(mx, my), (cx, cy)], fill=(255, 80, 80), width=4)
    pill(im, 560, 90, 'SAME FACE ALWAYS TOWARD US', 42, BLACK, k=popk(t, Wd('face') - 0.2))
    pill(im, 760, 660, 'WE NEVER SEE THE BACK', 42, RED, k=popk(t, Wd('back')))
    return im

def sD(t, p):
    im = space(t); sunb(im, 140, 330, 100)
    earth(im, 920, 330, 90)
    moon(im, 600, 330, 110, lit_dir=math.pi)
    d = ImageDraw.Draw(im)
    for j in range(5):
        y = 230 + j * 50; d.line([(260, 330 + (y - 330) * 0.3), (470, y)], fill=(255, 220, 90), width=6)
    pill(im, 600, 100, 'NEW MOON', 54, BLACK, k=popk(t, Wd('new') - 0.1))
    pill(im, 600, 560, 'FAR SIDE: FULL DAYLIGHT', 44, (255, 190, 40, 255), fg=(15, 15, 15), k=popk(t, Wd('daylight') - 0.2))
    return im

def sE(t, p):
    im = space(t); moon(im, 700, 360, 210)
    stamp(im, 680, 640, 'NOT DARK. HIDDEN.', 58, GREEN, t - Wd('hidden'), rot=-6)
    return im

def sF(t, p):
    im = space(t); moon(im, 760, 330, 170)
    pill(im, 740, 600, 'BELIEVED IT?', 54, BLACK, k=popk(t, Wd('comment')))
    pill(im, 740, 700, 'COMMENT', 54, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment') + 0.2))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'skeptic'), (c('the', 2), sB, 'excited'), (c('the', 4), sC, 'point'), (c('when'), sD, 'shocked'),
         (c('so', 2), sE, 'smug'), (c('comment'), sF, 'thumbs')]
E.run(['DOES THE MOON HAVE', 'A DARK SIDE?'], SHOTS, sys.argv, accent=(170, 190, 255), pose_cues=[(Wd('side') + 0.3, 'shocked'), (Wd('face'), 'thinking')],
      thuds=[Wd('side'), Wd('daylight'), Wd('hidden')], pops=[Wd('far'), Wd('sunlight'), Wd('face'), Wd('back'), Wd('new'), Wd('comment')], key=7)
