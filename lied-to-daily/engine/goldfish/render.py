#!/usr/bin/env python3
"""Goldfish memory myth short: talking 2D presenter bottom-left over shots, captions, music."""
import json, math, subprocess, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
A = lambda p: os.path.join(ROOT, 'assets', p)
F = lambda p: os.path.join(ROOT, 'fonts', p)
W, H, FPS = 1080, 1920, 30
PANEL_Y, PANEL_H = 620, 900
DUR = 45.2
N = int(DUR * FPS)

def font(name, size): return ImageFont.truetype(F(name), size)
F900 = lambda s: font('Montserrat-900.ttf', s)
F800 = lambda s: font('Montserrat-800.ttf', s)

def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def back(x):
    x = max(0.0, min(1.0, x)); c = 1.70158
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

# ---------------- timing ----------------
words = json.load(open(A('words.json')))['words']
words = [w for w in words if w.get('type') == 'word']
def Wd(txt, n=1):
    k = 0
    for w in words:
        if w['text'].lower().strip('.,!?') == txt.lower():
            k += 1
            if k == n: return w['start']
    raise KeyError(txt)

# ---------------- audio envelope for mouth ----------------
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', A('voice.mp3'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                     capture_output=True).stdout
sig = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
hop = 16000 // FPS
env = np.array([np.sqrt(np.mean(sig[i*hop:(i+1)*hop] ** 2)) if i*hop < len(sig) else 0 for i in range(N)])
env = env / (np.percentile(env[env > 0.005], 92) + 1e-6)
openv = np.clip((env - 0.12) / 0.75, 0, 1)
sm = np.zeros_like(openv)
for i in range(N):
    p = sm[i-1] if i else 0
    sm[i] = p + (openv[i] - p) * (0.75 if openv[i] > p else 0.5)
openv = sm

# ---------------- presenter ----------------
ch = np.array(Image.open(A('char.png')).convert('RGB')).astype(np.float32)
r, g, b = ch[..., 0], ch[..., 1], ch[..., 2]
spill = g - np.maximum(r, b)
alpha = 1 - np.clip((spill - 50) / 70, 0, 1)
g2 = np.where(spill > 0, np.minimum(g, np.maximum(r, b) + 10), g)
rgba = np.dstack([r, g2, b, alpha * 255]).astype(np.uint8)
CX0 = 300
char = Image.fromarray(rgba).crop((CX0, 0, 1110, 720))
# soft dark halo so he separates from busy photos
a = char.split()[3].filter(ImageFilter.GaussianBlur(14))
halo = Image.new('RGBA', char.size, (0, 0, 0, 0)); halo.putalpha(a.point(lambda v: int(v * 0.55)))
SC = 0.95
MOUTH = (320, 327)          # line midpoint in crop coords
MANG = 19.2                 # degrees, line rises to the right

def mouth_layer(o):
    S = 220; L = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    c = S // 2; hw = 46; h = 6 + o * 30
    top, bot = [], []
    for i in range(25):
        x = -hw + 2 * hw * i / 24; u = 1 - (x / hw) ** 2
        top.append((c + x, c + 3 * u)); bot.append((c + x, c + 3 * u + h * max(u, 0) ** 0.7))
    poly = top + bot[::-1]
    m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).polygon(poly, fill=255)
    inner = Image.new('RGBA', (S, S), (70, 18, 22, 255)); di = ImageDraw.Draw(inner)
    di.ellipse([c - 24, c + h * 0.55, c + 24, c + h * 1.25], fill=(205, 92, 104, 255))
    di.rectangle([c - 36, c - 4, c + 36, c + 3 + min(h * 0.28, 8)], fill=(250, 248, 240, 255))
    L.paste(inner, (0, 0), m)
    d.line(poly + [poly[0]], fill=(45, 25, 20, 255), width=3, joint='curve')
    return L.rotate(MANG, resample=Image.BICUBIC, center=(c, c))

def presenter(t, i):
    o = openv[min(i, N - 1)]
    img = char.copy()
    if o > 0.06:
        ml = mouth_layer(o)
        img.alpha_composite(ml, (MOUTH[0] - ml.width // 2, MOUTH[1] - ml.height // 2))
    out = Image.new('RGBA', char.size, (0, 0, 0, 0)); out.alpha_composite(halo); out.alpha_composite(img)
    bob = 5 * math.sin(t * 2 * math.pi * 0.7) + 6 * o
    rot = 1.2 * math.sin(t * 2 * math.pi * 0.31)
    s = SC * (1 + 0.012 * o)
    out = out.resize((int(out.width * s), int(out.height * s)), Image.LANCZOS).rotate(rot, Image.BICUBIC, expand=False)
    return out, (-90, int(H - out.height + 18 + bob))

# ---------------- drawing helpers ----------------
def cover(path, focus_x):
    im = Image.open(A(path)).convert('RGB'); s = PANEL_H / im.height
    im = im.resize((int(im.width * s), PANEL_H), Image.LANCZOS)
    return im, int(focus_x * s)
PHOTOS = {k: cover(*v) for k, v in {'eye': ('eye.png', 560), 'bowl': ('bowl.png', 800)}.items()}

def photo(key, z0, z1, p, fx=0, fy=0):
    im, cx = PHOTOS[key]; z = z0 + (z1 - z0) * ease(p)
    cw, chh = W / z, PANEL_H / z
    cx = cx + fx; cy = PANEL_H / 2 + fy
    x0 = max(0, min(im.width - cw, cx - cw / 2)); y0 = max(0, min(PANEL_H - chh, cy - chh / 2))
    return im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + chh))).resize((W, PANEL_H), Image.BICUBIC).convert('RGBA')

def bg_dark():
    y = np.linspace(0, 1, PANEL_H)[:, None, None]
    top = np.array([16, 34, 60]); bot = np.array([6, 14, 28])
    arr = (top * (1 - y) + bot * y) * np.ones((1, W, 1))
    # faint grid
    arr[::60, :, :] += 10; arr[:, ::60, :] += 10
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert('RGBA')
DARK = bg_dark()

def text_c(d, xy, s, f, fill=(255, 255, 255), stroke=0, sfill=(0, 0, 0), anchor='mm'):
    d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)

def pill(img, cx, cy, s, f, bg, fg=(255, 255, 255), k=1.0, rot=0):
    if k <= 0.01: return
    tmp = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    bb = tmp.textbbox((0, 0), s, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    pw, ph = tw + 70, th + 46
    L = Image.new('RGBA', (pw + 20, ph + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([10, 14, pw + 10, ph + 14], ph // 2, fill=(0, 0, 0, 110))
    d.rounded_rectangle([10, 10, pw + 10, ph + 10], ph // 2, fill=bg)
    d.text((10 + pw / 2, 10 + ph / 2), s, font=f, fill=fg, anchor='mm')
    if rot: L = L.rotate(rot, Image.BICUBIC, expand=True)
    L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BICUBIC)
    img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def stamp(img, cx, cy, s, size, color, p, rot=-12):
    if p <= 0: return
    k = 1 + 0.9 * (1 - ease(p / 0.18)) if p < 0.18 else 1.0
    f = F900(size)
    tmp = ImageDraw.Draw(Image.new('RGB', (1, 1))); bb = tmp.textbbox((0, 0), s, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    L = Image.new('RGBA', (tw + 80, th + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([8, 8, tw + 72, th + 72], 18, outline=color, width=12)
    d.text(((tw + 80) / 2, (th + 80) / 2), s, font=f, fill=color, anchor='mm')
    L = L.rotate(rot, Image.BICUBIC, expand=True)
    L = L.resize((int(L.width * k), int(L.height * k)), Image.BICUBIC)
    if p < 0.18: L.putalpha(L.split()[3].point(lambda v: int(v * min(1, p / 0.08))))
    img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def fish(d, x, y, s, facing=1, color=(255, 140, 30), wig=0.0):
    t = wig
    bx, by = s * 1.0, s * 0.6
    tail_x = x - facing * bx * 0.95
    d.polygon([(tail_x, y), (tail_x - facing * s * 0.75, y - s * 0.55 + t * s * 0.2),
               (tail_x - facing * s * 0.75, y + s * 0.55 + t * s * 0.2)], fill=(240, 110, 20), outline=(60, 25, 5), width=3)
    d.ellipse([x - bx, y - by, x + bx, y + by], fill=color, outline=(60, 25, 5), width=3)
    d.polygon([(x - facing * s * 0.2, y - by * 0.9), (x + facing * s * 0.25, y - by * 1.5), (x + facing * s * 0.45, y - by * 0.8)],
              fill=(240, 110, 20), outline=(60, 25, 5), width=3)
    ex = x + facing * bx * 0.55
    d.ellipse([ex - s * 0.16, y - s * 0.28, ex + s * 0.16, y + s * 0.04], fill='white', outline=(30, 15, 5), width=2)
    d.ellipse([ex - s * 0.07 + facing * s * 0.04, y - s * 0.2, ex + s * 0.09 + facing * s * 0.04, y - s * 0.04], fill=(20, 10, 5))

def tank(d, x0, y0, x1, y1):
    d.rounded_rectangle([x0, y0, x1, y1], 24, fill=(40, 120, 170), outline=(200, 235, 255), width=8)
    d.rectangle([x0 + 8, y0 + 8, x1 - 8, y0 + 40], fill=(70, 150, 200))
    for k in range(int((x1 - x0) / 34)):
        gx = x0 + 22 + k * 34; d.ellipse([gx, y1 - 52 + (k * 7) % 14, gx + 30, y1 - 22 + (k * 7) % 14], fill=[(170, 140, 100), (120, 110, 90), (200, 170, 120)][k % 3])

def lever(d, x, y, ang):
    d.rectangle([x - 14, y - 10, x + 30, y + 10], fill=(90, 90, 100))
    ex = x - 110 * math.cos(math.radians(ang)); ey = y - 110 * math.sin(math.radians(ang))
    d.line([(x, y), (ex, ey)], fill=(230, 60, 60), width=14)
    d.ellipse([ex - 20, ey - 20, ex + 20, ey + 20], fill=(255, 210, 60), outline=(60, 40, 0), width=3)

def clock(d, cx, cy, R, hand_deg, wedge_k=0.0, wedge_from=90):
    d.ellipse([cx - R - 14, cy - R - 14, cx + R + 14, cy + R + 14], fill=(30, 40, 60))
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(245, 245, 240), outline=(20, 20, 30), width=10)
    if wedge_k > 0:
        d.pieslice([cx - R + 14, cy - R + 14, cx + R - 14, cy + R - 14], wedge_from - 90, wedge_from - 90 + 360, fill=(235, 200, 200))
        d.pieslice([cx - R + 14, cy - R + 14, cx + R - 14, cy + R - 14], wedge_from - 90, wedge_from - 90 + 30 * wedge_k, fill=(60, 200, 110))
    for k in range(12):
        a = math.radians(k * 30); r0 = R - 34 if k % 3 == 0 else R - 22
        d.line([(cx + r0 * math.sin(a), cy - r0 * math.cos(a)), (cx + (R - 8) * math.sin(a), cy - (R - 8) * math.cos(a))], fill=(20, 20, 30), width=8 if k % 3 == 0 else 4)
    a = math.radians(hand_deg)
    d.line([(cx, cy), (cx + (R - 50) * math.sin(a), cy - (R - 50) * math.cos(a))], fill=(20, 20, 30), width=12)
    d.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], fill=(230, 60, 60))

def bubble(img, x, y, s, f, k=1.0, tail=(0, 0)):
    if k <= 0.01: return
    tmp = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    lines = s.split('\n'); bbs = [tmp.textbbox((0, 0), l, font=f) for l in lines]
    tw = max(b[2] - b[0] for b in bbs); lh = max(b[3] - b[1] for b in bbs) + 14
    bw, bh = tw + 70, lh * len(lines) + 50
    L = Image.new('RGBA', (bw + 20, bh + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.polygon([(bw * 0.3, bh), (bw * 0.22 + tail[0], bh + 60), (bw * 0.45, bh)], fill='white', outline=(0, 0, 0), width=5)
    d.rounded_rectangle([5, 5, bw, bh], 40, fill='white', outline=(0, 0, 0), width=5)
    d.polygon([(bw * 0.3 + 4, bh - 6), (bw * 0.22 + tail[0], bh + 52), (bw * 0.45 - 4, bh - 6)], fill='white')
    for j, l in enumerate(lines): d.text((bw / 2 + 2, 30 + lh * j + lh / 2), l, font=f, fill=(15, 15, 15), anchor='mm')
    L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BICUBIC)
    img.alpha_composite(L, (int(x - L.width * 0.3), int(y - L.height)))

def popk(t, t0, dur=0.28): return back((t - t0) / dur) if t >= t0 else 0.0

# ---------------- shots ----------------
def sA(t, p):  # hook: eye + LIE stamp
    im = photo('eye', 1.05, 1.25, p, fx=0, fy=-60)
    stamp(im, 790, 600, 'LIE', 170, (235, 40, 40, 255), t - Wd('lie'))
    return im

def sB(t, p):  # bowl + 3 second pill
    im = photo('bowl', 1.0, 1.12, p, fx=40)
    pill(im, W / 2, 150, '3 SECOND MEMORY?', F900(64), (235, 40, 40, 255), k=popk(t, Wd('remembers')))
    if t >= Wd('three'):
        n = max(1, 3 - int((t - Wd('three')) / 0.33))
        pill(im, 300, 380, f'{n}...', F900(90), (20, 20, 20, 230), k=popk(t, Wd('three'), 0.2))
    return im

def sC(t, p):  # top-down bowl laps
    im = DARK.copy(); d = ImageDraw.Draw(im)
    cx, cy, R = W / 2, 470, 330
    d.ellipse([cx - R - 18, cy - R - 18, cx + R + 18, cy + R + 18], fill=(190, 230, 250))
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(50, 140, 190))
    # castle
    d.rectangle([cx - 60, cy - 60, cx + 60, cy + 60], fill=(150, 150, 170), outline=(40, 40, 60), width=5)
    for k in range(3): d.rectangle([cx - 60 + k * 45, cy - 90, cx - 30 + k * 45, cy - 60], fill=(150, 150, 170), outline=(40, 40, 60), width=5)
    d.rectangle([cx - 18, cy + 10, cx + 18, cy + 60], fill=(60, 40, 30))
    t0 = 7.4; ang = (t - t0) * 2.3 - 1.2
    fx, fy = cx + 230 * math.cos(ang), cy + 230 * math.sin(ang)
    face = 1 if -math.sin(ang) > 0 else -1
    fish(d, fx, fy, 50, facing=face, wig=math.sin(t * 14))
    lap = int(((t - t0) * 2.3) / (2 * math.pi) + 0.3)
    txt = ['WOW, A CASTLE!', 'WOW, A CASTLE!!', 'WOW... A CASTLE?!'][min(lap, 2)]
    bubble(im, fx - 40, fy - 70, txt, F900(44), k=1.0)
    text_c(d, (W / 2, 860), 'LAP ' + str(lap + 1), F900(46), fill=(255, 225, 60))
    return im

def sD(t, p):  # clipboard myth + BUSTED
    im = DARK.copy(); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = 230, 110, 850, 860
    d.rounded_rectangle([x0 - 20, y0 - 20, x1 + 20, y1 + 20], 30, fill=(150, 100, 60))
    d.rectangle([x0, y0 + 30, x1, y1], fill=(250, 250, 245))
    d.rounded_rectangle([W / 2 - 110, y0 - 40, W / 2 + 110, y0 + 40], 16, fill=(160, 160, 170))
    text_c(d, (W / 2, y0 + 120), 'THE CLAIM', F900(58), fill=(30, 30, 40))
    for j, l in enumerate(['Goldfish forget', 'everything after', '3 seconds']):
        text_c(d, (W / 2, y0 + 230 + j * 70), l, F800(50), fill=(60, 60, 70))
    k = ease((t - Wd('tested')) / 0.4)
    for j, l in enumerate(['TEST 1  ......', 'TEST 2  ......', 'TEST 3  ......']):
        if k > j / 3: text_c(d, (x0 + 60, y0 + 500 + j * 62), l, F800(40), fill=(40, 90, 200), anchor='lm')
    stamp(im, W / 2, 560, 'BUSTED', 140, (235, 40, 40, 255), t - Wd('wrong'), rot=-14)
    return im

def lab_tank(t, im, nfish, gather_t, press_t, food_t, label=None, label_t=0):
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = 80, 160, 1000, 820
    tank(d, x0, y0, x1, y1)
    d.rectangle([780, 60, 820, 230], fill=(200, 200, 210), outline=(60, 60, 70), width=4)   # feeder tube
    press = ease((t - press_t) / 0.15) * (1 - ease((t - press_t - 0.6) / 0.3)) if t >= press_t else 0
    lever(d, 975, 420, 20 + 25 * press)
    for k in range(nfish):
        home = (220 + (k * 137) % 520, 300 + (k * 89) % 380)
        target = (800 - k * 70, 410 + (k % 3 - 1) * 90)
        g = ease((t - gather_t - k * 0.15) / 1.4)
        x = home[0] + (target[0] - home[0]) * g + 18 * math.sin(t * 2 + k)
        y = home[1] + (target[1] - home[1]) * g + 12 * math.sin(t * 3 + k * 2)
        fish(d, x, y, 46 if k == 0 else 40, facing=1, wig=math.sin(t * 12 + k))
    if t >= food_t:
        for j in range(10):
            tt = t - food_t - j * 0.12
            if tt > 0: d.ellipse([790 + (j * 23) % 30 - 10, 230 + tt * 260 - 10, 790 + (j * 23) % 30 + 10, 230 + tt * 260 + 10], fill=(150, 90, 40))
    if label: pill(im, W / 2, 90, label, F900(46), (20, 20, 20, 235), k=popk(t, label_t))
    return d

def sE(t, p):  # Plymouth lever
    im = DARK.copy()
    lab_tank(t, im, 1, Wd('trained'), Wd('push') + 0.35, Wd('get'), 'UNIVERSITY OF PLYMOUTH', Wd('university'))
    return im

def sF(t, p):  # clock with one-hour wedge
    im = DARK.copy(); d = ImageDraw.Draw(im)
    wk = ease((t - Wd('one')) / 0.5)
    clock(d, W / 2, 470, 300, (t - 19.75) * 140, wedge_k=wk, wedge_from=270)
    if wk > 0.5:
        pill(im, W / 2, 90, 'LEVER WORKS 1 HOUR ONLY', F900(44), (40, 170, 90, 255), k=popk(t, Wd('one') + 0.3))
    return im

def sG(t, p):  # many fish gather on time
    im = DARK.copy()
    d = lab_tank(t, im, 5, Wd('show') - 0.6, Wd('exactly'), Wd('exactly') + 0.3)
    # mini clock top-left
    clock(d, 200, 120, 85, 255 + 20 * ease((t - 23.05) / 1.6) + 6, wedge_k=1, wedge_from=270)
    pill(im, 640, 110, 'RIGHT ON TIME', F900(50), (40, 170, 90, 255), k=popk(t, Wd('exactly')))
    return im

def sH(t, p):  # sounds, colours, mazes
    im = DARK.copy(); d = ImageDraw.Draw(im)
    pill(im, W / 2, 110, 'GOLDFISH CAN REMEMBER...', F900(50), (20, 20, 20, 235), k=popk(t, 26.5))
    cards = [('SOUNDS', Wd('sounds')), ('COLOURS', Wd('colors')), ('MAZES', Wd('mazes'))]
    for j, (lab, t0) in enumerate(cards):
        k = popk(t, t0 - 0.05)
        if k <= 0.01: continue
        cx, cy = 190 + j * 350, 380
        L = Image.new('RGBA', (320, 420), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.rounded_rectangle([6, 6, 314, 414], 34, fill=(250, 250, 245), outline=(255, 210, 60), width=8)
        c = 160
        if j == 0:
            dl.polygon([(95, 130), (135, 130), (185, 85), (185, 245), (135, 200), (95, 200)], fill=(30, 30, 40))
            for r in (40, 75): dl.arc([185 - r, 165 - r, 185 + r, 165 + r], -50, 50, fill=(40, 90, 200), width=10)
        elif j == 1:
            for q, col in enumerate([(235, 50, 50), (50, 170, 80), (40, 90, 220)]):
                dl.ellipse([60 + q * 70, 120 + (q % 2) * 50, 140 + q * 70, 200 + (q % 2) * 50], fill=col, outline=(20, 20, 20), width=4)
        else:
            dl.rectangle([70, 80, 250, 260], outline=(30, 30, 40), width=10)
            for seg in [((70, 140), (190, 140)), ((130, 200), (250, 200)), ((190, 80), (190, 140)), ((130, 200), (130, 260))]:
                dl.line(seg, fill=(30, 30, 40), width=10)
            dl.ellipse([215, 225, 240, 250], fill=(255, 140, 30))
        dl.text((c, 340), lab, font=F900(48), fill=(30, 30, 40), anchor='mm')
        L = L.resize((max(1, int(320 * k)), max(1, int(420 * k))), Image.BICUBIC)
        im.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))
    if t >= Wd('months'): pill(im, 640, 640, 'REMEMBERED FOR MONTHS', F900(52), (235, 40, 40, 255), k=popk(t, Wd('months')))
    return im

def sI(t, p):  # 3 seconds -> 3 months
    im = DARK.copy(); d = ImageDraw.Draw(im)
    t_sec = Wd('seconds', 2); t_m = Wd('months', 2)
    k1 = popk(t, 31.75)
    if k1 > 0:
        L = Image.new('RGBA', (900, 220), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.text((450, 110), '3 SECONDS', font=F900(150), fill=(255, 255, 255), anchor='mm')
        L = L.resize((max(1, int(900 * k1)), max(1, int(220 * k1)))); im.alpha_composite(L, (int(W / 2 - L.width / 2), int(260 - L.height / 2)))
    if t >= t_sec:
        s = ease((t - t_sec) / 0.25)
        d.line([(110, 280), (110 + 860 * s, 240)], fill=(235, 40, 40), width=26)
    if t >= Wd('least'): text_c(d, (W / 2, 470), 'AT LEAST', F900(70), fill=(255, 225, 60))
    stamp(im, 600, 640, '3 MONTHS', 125, (60, 210, 110, 255), t - t_m, rot=-6)
    return im

def sJ(t, p):  # judgy goldfish
    im = photo('bowl', 1.6, 2.1, p, fx=170, fy=-15)
    if t >= 38.4:
        txt = 'I REMEMBER\nEVERYTHING.' if t < Wd('forgot') else 'YOU FORGOT\nTO FEED ME.'
        t0 = 38.4 if t < Wd('forgot') else Wd('forgot')
        bubble(im, 560, 300, txt, F900(54), k=popk(t, t0, 0.22))
    return im

def sK(t, p):  # CTA
    im = photo('eye', 1.3, 1.05, p, fy=-60)
    pill(im, W / 2, 470, 'BELIEVED IT? COMMENT', F900(56), (255, 255, 255, 255), fg=(10, 10, 10), k=popk(t, Wd('comment')))
    if t >= Wd('comment') + 0.3:
        d = ImageDraw.Draw(im); yb = 560 + 18 * abs(math.sin((t - Wd('comment')) * 5))
        d.polygon([(W / 2 - 40, yb), (W / 2 + 40, yb), (W / 2, yb + 50)], fill=(255, 225, 60), outline=(0, 0, 0), width=4)
    return im

SHOTS = [(0.0, sA), (3.30, sB), (7.40, sC), (10.30, sD), (14.55, sE), (19.75, sF), (23.05, sG),
         (26.45, sH), (31.70, sI), (36.10, sJ), (41.75, sK)]
CUTS = [s[0] for s in SHOTS[1:]]

# ---------------- captions ----------------
chunks = []; cur = []
for w in words:
    cur.append(w); txt = w['text']
    if len(cur) == 3 or txt[-1] in '.,?!' or len(' '.join(x['text'] for x in cur)) > 13:
        chunks.append(cur); cur = []
if cur: chunks.append(cur)
CF = F900(66)
def clean(s): return s.upper().strip(',.')
def caption(img, t):
    ch = None
    for c in chunks:
        if c[0]['start'] - 0.05 <= t: ch = c
    if ch is None or t > ch[-1]['end'] + 0.35: return
    d = ImageDraw.Draw(img)
    toks = [clean(w['text']) for w in ch]
    f = CF; sz = 66
    while True:
        widths = [d.textlength(s, font=f) for s in toks]; sp = int(sz * 0.3)
        total = sum(widths) + sp * (len(toks) - 1)
        if total <= 640 or sz <= 40: break
        sz -= 4; f = F900(sz)
    k = popk(t, ch[0]['start'] - 0.05, 0.15)
    x = 730 - total / 2; y = 1430 - 10 * (1 - k)
    for s, wv, w in zip(toks, widths, ch):
        active = w['start'] - 0.03 <= t
        col = (255, 225, 53) if (w['start'] - 0.03 <= t <= w['end'] + 0.08) else (255, 255, 255)
        d.text((x, y), s, font=f, fill=col, anchor='lm', stroke_width=9, stroke_fill=(0, 0, 0))
        x += wv + sp

# ---------------- title ----------------
TITLE = Image.new('RGBA', (W, PANEL_Y), (0, 0, 0, 0))
dT = ImageDraw.Draw(TITLE)
for j, l in enumerate(['THE GOLDFISH', 'MEMORY LIE']):
    dT.text((W / 2, 395 + j * 105), l, font=F900(96), fill=(255, 255, 255), anchor='mm')

def frame(i):
    t = i / FPS
    idx = max(k for k, s in enumerate(SHOTS) if s[0] <= t)
    t0 = SHOTS[idx][0]; t1 = SHOTS[idx + 1][0] if idx + 1 < len(SHOTS) else DUR
    panel = SHOTS[idx][1](t, (t - t0) / (t1 - t0))
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 255))
    canvas.alpha_composite(TITLE)
    # cut punch: quick scale-in on new shot
    pk = ease((t - t0) / 0.18) if idx > 0 else 1
    if pk < 1:
        s = 1.06 - 0.06 * pk
        pw, ph = int(W * s), int(PANEL_H * s)
        pp = panel.resize((pw, ph), Image.BILINEAR).crop(((pw - W) // 2, (ph - PANEL_H) // 2, (pw - W) // 2 + W, (ph - PANEL_H) // 2 + PANEL_H))
        panel = pp
    canvas.alpha_composite(panel, (0, PANEL_Y))
    pr, pos = presenter(t, i)
    canvas.alpha_composite(pr, pos)
    caption(canvas, t)
    return canvas.convert('RGB')

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'video'
    os.makedirs(os.path.join(ROOT, 'review'), exist_ok=True)
    if mode == 'sheet':
        step = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
        ts = np.arange(0.2, DUR, step); cols = 8; tw, th = 270, 480
        rows = math.ceil(len(ts) / cols)
        sheet = Image.new('RGB', (cols * tw, rows * (th + 30)), (40, 40, 40)); ds = ImageDraw.Draw(sheet)
        for n, tt in enumerate(ts):
            fr = frame(int(tt * FPS)).resize((tw, th))
            x, y = (n % cols) * tw, (n // cols) * (th + 30)
            sheet.paste(fr, (x, y + 30)); ds.text((x + 6, y + 4), f'{tt:.1f}s', fill='white', font=F800(20))
        sheet.save(os.path.join(ROOT, 'review', 'sheet.jpg'), quality=85)
    elif mode == 'frames':
        for tt in sys.argv[2].split(','):
            frame(int(float(tt) * FPS)).save(os.path.join(ROOT, 'review', f'f_{tt}.jpg'), quality=90)
    else:
        out = sys.argv[2]
        p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-i', os.path.join(ROOT, 'assets', 'mix.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
                              '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        for i in range(N):
            p.stdin.write(frame(i).tobytes())
            if i % 150 == 0: print(f'{i}/{N}', flush=True)
        p.stdin.close(); p.wait(); print('done', out)
