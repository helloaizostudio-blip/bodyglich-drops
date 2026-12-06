"""Shared engine: presenter with poses + lip sync, captions, title, kit drawing helpers, audio mix, render."""
import json, math, subprocess, sys, os, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(ROOT, '..', 'goldfish', 'fonts')
W, H, FPS = 1080, 1920, 30
PANEL_Y, PANEL_H = 620, 900
_fc = {}
def font(name, size):
    k = (name, int(size))
    if k not in _fc: _fc[k] = ImageFont.truetype(os.path.join(FONTS, name), int(size))
    return _fc[k]
F900 = lambda s: font('Montserrat-900.ttf', s)
F800 = lambda s: font('Montserrat-800.ttf', s)

def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def back(x):
    x = max(0.0, min(1.0, x)); c = 1.70158
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def popk(t, t0, dur=0.28): return back((t - t0) / dur) if t >= t0 else 0.0
def lerp(a, b, k): return a + (b - a) * k
def mix(c1, c2, k): return tuple(int(lerp(a, b, k)) for a, b in zip(c1, c2))

RED = (235, 40, 40, 255); GREEN = (40, 180, 95, 255); BLACK = (20, 20, 20, 235); YEL = (255, 225, 60)
INK = (25, 22, 30)

# ---------------- state ----------------
S = {}
def init(name):
    d = os.path.join(ROOT, name); S['dir'] = d; S['name'] = name
    S['words'] = [w for w in json.load(open(os.path.join(d, 'words.json')))['words']]
    S['dur'] = S['words'][-1]['end'] + 1.1
    S['n'] = int(S['dur'] * FPS)
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(d, 'voice.mp3'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    sig = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    hop = 16000 // FPS; N = S['n']
    env = np.array([np.sqrt(np.mean(sig[i*hop:(i+1)*hop] ** 2)) if (i+1)*hop <= len(sig) else 0 for i in range(N)])
    env = env / (np.percentile(env[env > 0.005], 92) + 1e-6)
    o = np.clip((env - 0.12) / 0.75, 0, 1); sm = np.zeros_like(o)
    for i in range(N):
        p = sm[i-1] if i else 0
        sm[i] = p + (o[i] - p) * (0.75 if o[i] > p else 0.5)
    S['open'] = sm
    _load_poses()

def _n(s): return s.lower().strip('.,!?')
def Wd(txt, n=1):
    k = 0
    for w in S['words']:
        if _n(w['text']) == txt.lower():
            k += 1
            if k == n: return w['start']
    raise KeyError((txt, n))

# ---------------- presenter ----------------
POSE_DEF = {  # mouth centre (crop px), line angle deg, half width, scale
    'shocked': ((530, 441), 5.6, 51), 'skeptic': ((435, 421), 24.3, 60), 'shrug': ((523, 414), 13, 54),
    'excited': ((345, 370), 26, 64), 'thinking': ((499, 474), 20.3, 60), 'facepalm': ((502, 513), 6.6, 54),
    'thumbs': ((498, 430), 18.2, 64), 'smug': ((453, 473), 22.2, 58)}
ANCHOR = (235, 1565)
POSES = {}
def _load_poses():
    if POSES: return
    for k, (m, ang, hw) in POSE_DEF.items():
        im = Image.open(os.path.join(ROOT, 'poses', k + '.png')).convert('RGBA')
        POSES[k] = _mk(im, m, ang, hw, 0.78)
    ch = np.array(Image.open(os.path.join(ROOT, '..', 'goldfish', 'assets', 'char.png')).convert('RGB')).astype(np.float32)
    r, g, b = ch[..., 0], ch[..., 1], ch[..., 2]; sp = g - np.maximum(r, b)
    a = 1 - np.clip((sp - 50) / 70, 0, 1); g2 = np.where(sp > 0, np.minimum(g, np.maximum(r, b) + 10), g)
    im = Image.fromarray(np.dstack([r, g2, b, a * 255]).astype(np.uint8)).crop((300, 0, 1110, 720))
    POSES['point'] = _mk(im, (320, 327), 19.2, 46, 0.95)

def _mk(im, m, ang, hw, sc):
    a = im.split()[3].filter(ImageFilter.GaussianBlur(16))
    halo = Image.new('RGBA', im.size, (0, 0, 0, 0)); halo.putalpha(a.point(lambda v: int(v * 0.55)))
    reg = np.array(im.crop((m[0] - 40, m[1] - 30, m[0] + 40, m[1] + 30)).convert('RGB')).reshape(-1, 3)
    skin = tuple(int(v) for v in np.median(reg, axis=0))
    return dict(im=im, halo=halo, m=m, ang=ang, hw=hw, sc=sc, skin=skin)

def _mouth(o, hw, ang, skin):
    Sz = int(hw * 4.6); L = Image.new('RGBA', (Sz, Sz), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    c = Sz // 2; h = hw * 0.13 + o * hw * 0.66
    d.rounded_rectangle([c - hw - 12, c - 9, c + hw + 12, c + 9], 9, fill=skin + (255,))
    top, bot = [], []
    for i in range(25):
        x = -hw + 2 * hw * i / 24; u = max(0.0, 1 - (x / hw) ** 2)
        top.append((c + x, c + 3 * u)); bot.append((c + x, c + 3 * u + h * u ** 0.7))
    poly = top + bot[::-1]
    m = Image.new('L', (Sz, Sz), 0); ImageDraw.Draw(m).polygon(poly, fill=255)
    inner = Image.new('RGBA', (Sz, Sz), (70, 18, 22, 255)); di = ImageDraw.Draw(inner)
    di.ellipse([c - hw * 0.52, c + h * 0.55, c + hw * 0.52, c + h * 1.25], fill=(205, 92, 104, 255))
    di.rectangle([c - hw * 0.78, c - 4, c + hw * 0.78, c + 3 + min(h * 0.28, hw * 0.18)], fill=(250, 248, 240, 255))
    L.paste(inner, (0, 0), m)
    d.line(poly + [poly[0]], fill=(45, 25, 20, 255), width=max(3, int(hw / 14)), joint='curve')
    return L.rotate(ang, resample=Image.BICUBIC, center=(c, c))

def presenter(t, i, pose, since):
    P = POSES[pose]; o = S['open'][min(i, S['n'] - 1)]
    img = P['im'].copy()
    if o > 0.06:
        ml = _mouth(o, P['hw'], P['ang'], P['skin'])
        img.alpha_composite(ml, (P['m'][0] - ml.width // 2, P['m'][1] - ml.height // 2))
    out = Image.new('RGBA', img.size, (0, 0, 0, 0)); out.alpha_composite(P['halo']); out.alpha_composite(img)
    bob = 5 * math.sin(t * 2 * math.pi * 0.7) + 6 * o
    rot = 1.2 * math.sin(t * 2 * math.pi * 0.31); dx = 0
    pk = back(min(1, since / 0.24)); s = P['sc'] * (0.86 + 0.14 * pk) * (1 + 0.012 * o)
    if pose == 'shocked': dx = 14 * math.sin(since * 45) * math.exp(-since * 5); bob -= 22 * math.exp(-since * 4)
    elif pose == 'excited': bob += 12 * abs(math.sin(t * 2 * math.pi * 1.4)) - 6
    elif pose == 'facepalm': rot = 2.6 * math.sin(since * 5.5) * math.exp(-since * 0.8)
    elif pose == 'shrug': bob += -14 * math.sin(min(since, 0.6) / 0.6 * math.pi)
    elif pose == 'thumbs': bob += -16 * math.exp(-since * 3) * abs(math.sin(since * 9))
    elif pose == 'smug': rot += 2.0 * ease(since / 0.5)
    mx, my = P['m']
    big = out.resize((int(out.width * s), int(out.height * s)), Image.LANCZOS)
    if abs(rot) > 0.05: big = big.rotate(rot, Image.BICUBIC, center=(mx * s, my * s + 300))
    return big, (int(ANCHOR[0] - mx * s + dx), int(ANCHOR[1] - my * s + bob))

# ---------------- kit ----------------
_bg = {}
def bg(top=(16, 34, 60), bot=(6, 14, 28), grid=True):
    k = (top, bot, grid)
    if k not in _bg:
        y = np.linspace(0, 1, PANEL_H)[:, None, None]
        arr = (np.array(top) * (1 - y) + np.array(bot) * y) * np.ones((1, W, 1))
        if grid: arr[::60, :, :] += 9; arr[:, ::60, :] += 9
        _bg[k] = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert('RGBA')
    return _bg[k].copy()

def txt(d, xy, s, size, fill=(255, 255, 255), stroke=0, sfill=(0, 0, 0), anchor='mm', f=None):
    d.text(xy, s, font=(f or F900)(size), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)

def pill(img, cx, cy, s, size=50, bgc=BLACK, fg=(255, 255, 255), k=1.0, rot=0):
    if k <= 0.01: return
    f = F900(size); tmp = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    bb = tmp.textbbox((0, 0), s, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    pw, ph = tw + 70, th + 46
    L = Image.new('RGBA', (pw + 20, ph + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([10, 14, pw + 10, ph + 14], ph // 2, fill=(0, 0, 0, 110))
    d.rounded_rectangle([10, 10, pw + 10, ph + 10], ph // 2, fill=bgc)
    d.text((10 + pw / 2, 10 + ph / 2), s, font=f, fill=fg, anchor='mm')
    if rot: L = L.rotate(rot, Image.BICUBIC, expand=True)
    L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BICUBIC)
    img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def stamp(img, cx, cy, s, size, color, p, rot=-12):
    if p <= 0: return
    k = 1 + 0.9 * (1 - ease(p / 0.18)) if p < 0.18 else 1.0
    f = F900(size); tmp = ImageDraw.Draw(Image.new('RGB', (1, 1))); bb = tmp.textbbox((0, 0), s, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    L = Image.new('RGBA', (tw + 80, th + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([8, 8, tw + 72, th + 72], 18, fill=(255, 255, 255, 235), outline=color, width=12)
    d.text(((tw + 80) / 2, (th + 80) / 2), s, font=f, fill=color, anchor='mm')
    L = L.rotate(rot, Image.BICUBIC, expand=True)
    L = L.resize((int(L.width * k), int(L.height * k)), Image.BICUBIC)
    if p < 0.18: L.putalpha(L.split()[3].point(lambda v: int(v * min(1, p / 0.08))))
    img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def bubble(img, x, y, s, size=50, k=1.0, flip=False):
    if k <= 0.01: return
    f = F900(size); tmp = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    lines = s.split('\n'); bbs = [tmp.textbbox((0, 0), l, font=f) for l in lines]
    tw = max(b[2] - b[0] for b in bbs); lh = max(b[3] - b[1] for b in bbs) + 14
    bw, bh = tw + 70, lh * len(lines) + 50
    L = Image.new('RGBA', (bw + 20, bh + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.polygon([(bw * 0.3, bh), (bw * 0.22, bh + 60), (bw * 0.45, bh)], fill='white', outline=(0, 0, 0), width=5)
    d.rounded_rectangle([5, 5, bw, bh], 40, fill='white', outline=(0, 0, 0), width=5)
    d.polygon([(bw * 0.3 + 4, bh - 6), (bw * 0.22, bh + 52), (bw * 0.45 - 4, bh - 6)], fill='white')
    for j, l in enumerate(lines): d.text((bw / 2 + 2, 30 + lh * j + lh / 2), l, font=f, fill=(15, 15, 15), anchor='mm')
    if flip: L = L.transpose(Image.FLIP_LEFT_RIGHT); d = ImageDraw.Draw(L); d.rounded_rectangle([20 + 8, 10, bw + 12, bh - 5], 36, fill='white'); [d.text((20 + bw / 2, 30 + lh * j + lh / 2), l, font=f, fill=(15, 15, 15), anchor='mm') for j, l in enumerate(lines)]
    L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BICUBIC)
    img.alpha_composite(L, (int(x - L.width * (0.7 if flip else 0.3)), int(y - L.height)))

def arrow(d, p0, p1, col=(255, 255, 255), w=10, head=28, both=False):
    d.line([p0, p1], fill=col, width=w)
    def hd(a, b):
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        d.polygon([b, (b[0] - head * math.cos(ang - 0.5), b[1] - head * math.sin(ang - 0.5)),
                   (b[0] - head * math.cos(ang + 0.5), b[1] - head * math.sin(ang + 0.5))], fill=col)
    hd(p0, p1)
    if both: hd(p1, p0)

def xmark(d, cx, cy, r, k=1.0, col=(235, 40, 40), w=22):
    if k <= 0: return
    a = ease(min(1, k * 2)); b = ease(max(0, k * 2 - 1))
    d.line([(cx - r, cy - r), (cx - r + 2 * r * a, cy - r + 2 * r * a)], fill=col, width=w)
    if b > 0: d.line([(cx + r, cy - r), (cx + r - 2 * r * b, cy - r + 2 * r * b)], fill=col, width=w)

def check(d, cx, cy, r, k=1.0, col=(40, 200, 100), w=20):
    if k <= 0: return
    k = ease(k); pts = [(cx - r, cy), (cx - r * 0.3, cy + r * 0.7), (cx + r, cy - r * 0.7)]
    if k < 0.4:
        q = k / 0.4; d.line([pts[0], (lerp(pts[0][0], pts[1][0], q), lerp(pts[0][1], pts[1][1], q))], fill=col, width=w)
    else:
        q = (k - 0.4) / 0.6; d.line([pts[0], pts[1], (lerp(pts[1][0], pts[2][0], q), lerp(pts[1][1], pts[2][1], q))], fill=col, width=w, joint='curve')

def layer(): return Image.new('RGBA', (W, PANEL_H), (0, 0, 0, 0))
def scaled(img, L, cx, cy, k):
    """paste layer L (any size) scaled by k centred at cx,cy"""
    if k <= 0.01: return
    L2 = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BICUBIC)
    img.alpha_composite(L2, (int(cx - L2.width / 2), int(cy - L2.height / 2)))

# ---- objects ----
def bull(d, x, y, s, face=1, run=0.0, col=(58, 40, 36)):
    dk = (30, 20, 18)
    for j, lx in enumerate([-0.75, -0.5, 0.5, 0.75]):
        sw = math.sin(run + j * 1.7) * 0.35 * s
        d.line([(x + lx * s, y + 0.3 * s), (x + lx * s + sw, y + 1.05 * s)], fill=dk, width=int(0.16 * s))
    d.line([(x - face * 1.05 * s, y - 0.2 * s), (x - face * 1.45 * s, y + 0.3 * s + math.sin(run) * 8)], fill=dk, width=int(0.07 * s))
    d.ellipse([x - 1.15 * s, y - 0.55 * s, x + 1.15 * s, y + 0.55 * s], fill=col, outline=dk, width=4)
    d.ellipse([x + face * 0.2 * s - 0.6 * s, y - 0.8 * s, x + face * 0.2 * s + 0.6 * s, y + 0.1 * s], fill=col)
    hx, hy = x + face * 1.2 * s, y - 0.2 * s
    for sg in (-1, 1):
        bx = hx + sg * 0.22 * s
        d.polygon([(bx - 0.08 * s, hy - 0.3 * s), (bx + 0.08 * s, hy - 0.3 * s), (bx + sg * 0.3 * s + face * 0.1 * s, hy - 0.8 * s)], fill=(240, 235, 215), outline=dk, width=3)
    d.ellipse([hx - 0.42 * s, hy - 0.42 * s, hx + 0.42 * s, hy + 0.48 * s], fill=col, outline=dk, width=4)
    d.ellipse([hx + face * 0.1 * s - 0.24 * s, hy + 0.12 * s, hx + face * 0.1 * s + 0.24 * s, hy + 0.46 * s], fill=(120, 90, 85))
    ex = hx + face * 0.12 * s
    d.ellipse([ex - 0.09 * s, hy - 0.16 * s, ex + 0.09 * s, hy + 0.02 * s], fill='white')
    d.ellipse([ex - 0.04 * s + face * 3, hy - 0.11 * s, ex + 0.05 * s + face * 3, hy - 0.02 * s], fill=(10, 10, 10))
    d.line([(ex - 0.14 * s, hy - 0.24 * s), (ex + 0.12 * s, hy - 0.16 * s)] if face > 0 else [(ex + 0.14 * s, hy - 0.24 * s), (ex - 0.12 * s, hy - 0.16 * s)], fill=dk, width=6)

def cape(d, x, y, w, h, col, t=0.0, amp=18, outline=(30, 10, 10)):
    pts = [(x - w / 2, y), (x + w / 2, y)]
    n = 10
    for i in range(n + 1):
        u = i / n; pts.append((x + w / 2 - u * w + math.sin(t * 6 + u * 5) * amp * 0.6, y + h + math.sin(t * 6 + u * 7) * amp))
    d.polygon(pts, fill=col, outline=outline, width=4)
    d.line([(x - w / 2 - 14, y), (x + w / 2 + 14, y)], fill=(140, 100, 60), width=12)

def person(d, x, y, s, shirt=(60, 120, 220), run=None, skin=(240, 200, 160)):
    dk = (25, 25, 35)
    sw = math.sin(run) * 0.3 * s if run is not None else 0
    d.line([(x - 0.12 * s, y + 0.5 * s), (x - 0.12 * s - sw, y + 1.2 * s)], fill=(40, 45, 70), width=int(0.2 * s))
    d.line([(x + 0.12 * s, y + 0.5 * s), (x + 0.12 * s + sw, y + 1.2 * s)], fill=(40, 45, 70), width=int(0.2 * s))
    d.rounded_rectangle([x - 0.32 * s, y - 0.3 * s, x + 0.32 * s, y + 0.6 * s], int(0.12 * s), fill=shirt, outline=dk, width=3)
    d.ellipse([x - 0.24 * s, y - 0.8 * s, x + 0.24 * s, y - 0.32 * s], fill=skin, outline=dk, width=3)

def drop(d, cx, cy, r, col, outline=(30, 10, 10)):
    d.polygon([(cx, cy - r * 2.0), (cx - r * 0.92, cy - r * 0.35), (cx + r * 0.92, cy - r * 0.35)], fill=col)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    d.ellipse([cx - r * 0.55, cy - r * 0.35, cx - r * 0.15, cy + r * 0.25], fill=mix(col, (255, 255, 255), 0.55))

def tree(d, x, y, s, k=1.0):
    if k <= 0.01: return
    s = s * k
    d.rectangle([x - 0.14 * s, y - 0.9 * s, x + 0.14 * s, y], fill=(120, 80, 45), outline=(50, 30, 15), width=3)
    for ox, oy, r in [(-0.4, -1.1, 0.5), (0.4, -1.1, 0.5), (0, -1.5, 0.6), (0, -1.0, 0.45)]:
        d.ellipse([x + ox * s - r * s, y + oy * s - r * s, x + ox * s + r * s, y + oy * s + r * s], fill=(50, 160, 80), outline=(20, 80, 40), width=3)

def shark(d, x, y, s, face=1, wig=0.0, shades=False):
    f = face; g = (95, 115, 135); dk = (25, 35, 50)
    tx = x - f * 1.5 * s
    d.polygon([(tx, y), (tx - f * 0.6 * s, y - 0.65 * s + wig * 10), (tx - f * 0.3 * s, y), (tx - f * 0.55 * s, y + 0.5 * s + wig * 10)], fill=g, outline=dk, width=4)
    d.polygon([(x - f * 0.1 * s, y - 0.4 * s), (x - f * 0.5 * s, y - 1.05 * s), (x - f * 0.75 * s, y - 0.35 * s)], fill=g, outline=dk, width=4)
    body = [(x + f * 1.6 * s, y - 0.05 * s), (x + f * 1.0 * s, y - 0.42 * s), (x, y - 0.5 * s), (x - f * 1.0 * s, y - 0.3 * s), (tx, y - 0.05 * s),
            (tx, y + 0.08 * s), (x - f * 1.0 * s, y + 0.3 * s), (x, y + 0.45 * s), (x + f * 1.0 * s, y + 0.32 * s)]
    d.polygon(body, fill=g, outline=dk, width=4)
    d.polygon([(x + f * 1.5 * s, y + 0.05 * s), (x + f * 1.0 * s, y + 0.3 * s), (x, y + 0.42 * s), (x - f * 1.0 * s, y + 0.27 * s), (x - f * 0.9 * s, y + 0.12 * s), (x + f * 0.9 * s, y + 0.1 * s)], fill=(230, 235, 240))
    d.polygon([(x + f * 0.3 * s, y + 0.3 * s), (x - f * 0.1 * s, y + 0.85 * s), (x - f * 0.3 * s, y + 0.35 * s)], fill=g, outline=dk, width=4)
    for j in range(3): d.line([(x + f * (0.45 - j * 0.12) * s, y - 0.15 * s), (x + f * (0.4 - j * 0.12) * s, y + 0.1 * s)], fill=dk, width=3)
    ex, ey = x + f * 1.05 * s, y - 0.14 * s
    if shades:
        d.rounded_rectangle([ex - 0.2 * s, ey - 0.1 * s, ex + 0.2 * s, ey + 0.08 * s], 6, fill=(10, 10, 10)); d.line([(ex - 0.2 * s, ey - 0.05 * s), (ex - f * 0.5 * s, ey - 0.12 * s)], fill=(10, 10, 10), width=4)
    else: d.ellipse([ex - 0.06 * s, ey - 0.06 * s, ex + 0.06 * s, ey + 0.06 * s], fill=(10, 10, 10))
    d.line([(x + f * 1.45 * s, y + 0.1 * s), (x + f * 1.0 * s, y + 0.18 * s)], fill=dk, width=4)

_BR = {}
def brain(img, cx, cy, R, lit=0.0, t=0.0, dim=False):
    """side-view brain; lit 0..1 = share of regions glowing"""
    key = int(R)
    if key not in _BR:
        Sz = int(R * 2.6); m = Image.new('L', (Sz, Sz), 0); dm = ImageDraw.Draw(m); c = Sz / 2
        blobs = [(-0.45, -0.1, 0.55), (0.0, -0.25, 0.62), (0.45, -0.1, 0.52), (-0.2, 0.15, 0.5), (0.3, 0.18, 0.48), (0.7, 0.1, 0.3), (-0.75, 0.05, 0.3)]
        for ox, oy, r in blobs: dm.ellipse([c + ox * R - r * R, c + oy * R - r * R, c + ox * R + r * R, c + oy * R + r * R], fill=255)
        dm.ellipse([c + 0.35 * R, c + 0.4 * R, c + 0.85 * R, c + 0.78 * R], fill=255)
        dm.rounded_rectangle([c + 0.05 * R, c + 0.5 * R, c + 0.3 * R, c + 1.0 * R], int(0.1 * R), fill=255)
        edge = m.filter(ImageFilter.MaxFilter(13))
        _BR[key] = (m, edge, Sz)
    m, edge, Sz = _BR[key]; c = Sz / 2
    base = (150, 130, 140) if dim else (242, 170, 185)
    L = Image.new('RGBA', (Sz, Sz), (0, 0, 0, 0))
    L.paste(Image.new('RGBA', (Sz, Sz), (40, 20, 30, 255)), (0, 0), edge)
    L.paste(Image.new('RGBA', (Sz, Sz), base + (255,)), (0, 0), m)
    spots = [(-0.5, -0.2), (0.0, -0.45), (0.45, -0.25), (-0.2, 0.2), (0.3, 0.2), (0.7, 0.1), (-0.75, 0.05), (0.6, 0.6), (-0.25, -0.5), (0.2, -0.05)]
    nl = lit * len(spots)
    G = Image.new('RGBA', (Sz, Sz), (0, 0, 0, 0)); dg = ImageDraw.Draw(G)
    for j, (ox, oy) in enumerate(spots):
        a = max(0.0, min(1.0, nl - j))
        if a <= 0: continue
        pul = 0.75 + 0.25 * math.sin(t * 5 + j * 1.3)
        for rr, al in [(0.42, 70), (0.3, 120), (0.18, 200)]:
            dg.ellipse([c + ox * R - rr * R, c + oy * R - rr * R, c + ox * R + rr * R, c + oy * R + rr * R], fill=(255, 215, 60, int(al * a * pul)))
    G = G.filter(ImageFilter.GaussianBlur(R * 0.06))
    Gm = Image.new('RGBA', (Sz, Sz), (0, 0, 0, 0)); Gm.paste(G, (0, 0), m); L.alpha_composite(Gm)
    d = ImageDraw.Draw(L); fc = (150, 95, 110) if not dim else (100, 90, 95)
    for ox, oy, r, a0, a1 in [(-0.45, -0.1, 0.35, 200, 340), (0.0, -0.25, 0.4, 190, 330), (0.45, -0.1, 0.33, 210, 350), (-0.2, 0.15, 0.3, 20, 160), (0.3, 0.18, 0.28, 10, 150), (0.0, 0.0, 0.2, 100, 250), (-0.55, 0.15, 0.2, 60, 200), (0.6, 0.05, 0.18, 250, 60)]:
        d.arc([c + ox * R - r * R, c + oy * R - r * R, c + ox * R + r * R, c + oy * R + r * R], a0, a1, fill=fc, width=max(4, int(R * 0.035)))
    img.alpha_composite(L, (int(cx - c), int(cy - c)))

_EA = {}
def earth(img, cx, cy, R, night=False, rot=0.0):
    key = (int(R), night)
    if key not in _EA:
        Sz = int(R * 2 + 40); c = Sz / 2
        L = Image.new('RGBA', (Sz, Sz), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        d.ellipse([c - R - 14, c - R - 14, c + R + 14, c + R + 14], fill=(90, 170, 255, 70))
        sea = (16, 34, 78) if night else (35, 110, 200); land = (34, 66, 70) if night else (70, 165, 90)
        m = Image.new('L', (Sz, Sz), 0); ImageDraw.Draw(m).ellipse([c - R, c - R, c + R, c + R], fill=255)
        Ld = Image.new('RGBA', (Sz, Sz), sea + (255,)); dl = ImageDraw.Draw(Ld)
        rng = np.random.default_rng(7)
        for ox, oy, rw, rh in [(-0.45, -0.3, 0.42, 0.3), (-0.3, 0.25, 0.22, 0.4), (0.3, -0.35, 0.5, 0.3), (0.5, 0.1, 0.3, 0.25), (0.25, 0.45, 0.2, 0.18), (-0.1, -0.6, 0.3, 0.14)]:
            for q in range(7):
                jx, jy = rng.uniform(-0.12, 0.12, 2)
                dl.ellipse([c + (ox + jx) * R - rw * R * 0.6, c + (oy + jy) * R - rh * R * 0.6, c + (ox + jx) * R + rw * R * 0.6, c + (oy + jy) * R + rh * R * 0.6], fill=land + (255,))
        if not night:
            for q in range(9):
                ox, oy = rng.uniform(-0.8, 0.8, 2); dl.ellipse([c + ox * R - 0.2 * R, c + oy * R - 0.05 * R, c + ox * R + 0.2 * R, c + oy * R + 0.05 * R], fill=(255, 255, 255, 150))
        sh = Image.new('L', (Sz, Sz), 0); ImageDraw.Draw(sh).ellipse([c - R * 0.7, c - R * 1.1, c + R * 1.5, c + R * 1.1], fill=110)
        sh = sh.filter(ImageFilter.GaussianBlur(R * 0.2))
        Ld.paste(Image.new('RGBA', (Sz, Sz), (0, 0, 20, 255)), (0, 0), sh)
        L.paste(Ld, (0, 0), m); _EA[key] = L
    L = _EA[key]; img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def stars(d, n=70, seed=3, t=0.0):
    rng = np.random.default_rng(seed)
    for j in range(n):
        x, y = rng.uniform(0, W), rng.uniform(0, PANEL_H); r = rng.uniform(1, 3.2)
        a = 0.6 + 0.4 * math.sin(t * 2 + j)
        v = int(255 * a); d.ellipse([x - r, y - r, x + r, y + r], fill=(v, v, v))

# ---------------- captions / title ----------------
def _chunks():
    out = []; cur = []
    for w in S['words']:
        cur.append(w); tx = w['text']
        if len(cur) == 3 or tx[-1] in '.,?!' or len(' '.join(x['text'] for x in cur)) > 13: out.append(cur); cur = []
    if cur: out.append(cur)
    return out
def caption(img, t):
    if 'chunks' not in S: S['chunks'] = _chunks()
    ch = None
    for c in S['chunks']:
        if c[0]['start'] - 0.05 <= t: ch = c
    if ch is None or t > ch[-1]['end'] + 0.35: return
    d = ImageDraw.Draw(img); toks = [w['text'].upper().strip(',.') for w in ch]; sz = 66
    while True:
        f = F900(sz); widths = [d.textlength(s, font=f) for s in toks]; sp = int(sz * 0.3)
        total = sum(widths) + sp * (len(toks) - 1)
        if total <= 620 or sz <= 40: break
        sz -= 4
    k = popk(t, ch[0]['start'] - 0.05, 0.15)
    x = 745 - total / 2; y = 1432 - 10 * (1 - k)
    for s, wv, w in zip(toks, widths, ch):
        col = (255, 225, 53) if (w['start'] - 0.03 <= t <= w['end'] + 0.08) else (255, 255, 255)
        d.text((x, y), s, font=f, fill=col, anchor='lm', stroke_width=9, stroke_fill=(0, 0, 0)); x += wv + sp

def _title(lines, accent):
    T = Image.new('RGBA', (W, PANEL_Y), (0, 0, 0, 0)); d = ImageDraw.Draw(T); sz = 100
    while max(d.textlength(l, font=F900(sz)) for l in lines) > 980: sz -= 4
    for j, l in enumerate(lines):
        d.text((W / 2, 400 + j * (sz + 12)), l, font=F900(sz), fill=accent if j == len(lines) - 1 else (255, 255, 255), anchor='mm')
    return T

# ---------------- audio ----------------
def build_mix(cuts, thuds, pops, key=0):
    SR = 44100; DUR = S['dur']; n = int(SR * DUR); t = np.arange(n) / SR
    v = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(S['dir'], 'voice.mp3'), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    voice = np.frombuffer(v, np.int16).astype(np.float32) / 32768; vo = np.zeros(n); vo[:min(n, len(voice))] = voice[:n]
    nf = lambda m: 440 * 2 ** ((m - 69 + key) / 12)
    progs = [[[57, 60, 64], [53, 57, 60], [48, 55, 60], [55, 59, 62]], [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]], [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]]
    chords = progs[key % 3]; pad = np.zeros(n)
    for k in range(int(DUR / 2.8) + 1):
        s = int(k * 2.8 * SR); e = min(n, s + int(3.4 * SR))
        if s >= n: break
        tt = t[s:e] - t[s]; ev = np.minimum(1, tt / 0.8) * np.minimum(1, (3.4 - tt) / 0.8)
        for m in chords[k % 4]:
            f = nf(m); pad[s:e] += ev * (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.003 * tt) + 0.25 * np.sin(2 * np.pi * f * 2 * tt))
    pad /= np.abs(pad).max(); pulse = np.zeros(n); step = 0.35
    for k in range(int(DUR / step)):
        s = int(k * step * SR); L = int(0.12 * SR); tt = np.arange(L) / SR
        if s + L > n: break
        f = nf([45, 52][k % 2] + 12); pulse[s:s + L] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 30)
    music = 0.11 * pad + 0.05 * pulse
    rng = np.random.default_rng(1); sfx = np.zeros(n)
    def add(at, sig, g):
        s = max(0, int(at * SR)); e = min(n, s + len(sig)); sfx[s:e] += g * sig[:e - s]
    L = int(0.35 * SR); x = rng.standard_normal(L); y = np.zeros(L); a = 0
    for i in range(L):
        c = 0.02 + 0.25 * np.sin(np.pi * i / L); a += c * (x[i] - a); y[i] = a
    wh = y * np.sin(np.pi * np.arange(L) / L) ** 2; wh /= np.abs(wh).max()
    tt = np.arange(int(0.5 * SR)) / SR; thud = np.sin(2 * np.pi * (90 * tt - 40 * tt ** 2)) * np.exp(-tt * 8)
    tt = np.arange(int(0.12 * SR)) / SR; pop = np.sin(2 * np.pi * (600 + 2500 * tt) * tt) * np.exp(-tt * 35)
    for c in cuts: add(c - 0.15, wh, 0.18)
    for c in thuds: add(c, thud, 0.5)
    for c in pops: add(c, pop, 0.12)
    envv = np.convolve(np.abs(vo), np.ones(4410) / 4410, 'same'); duck = 1 - 0.45 * np.clip(envv / 0.05, 0, 1)
    out = np.tanh((vo + music * duck + sfx) * 1.1) / np.tanh(1.1) * 0.95
    with wave.open(os.path.join(S['dir'], 'mix.wav'), 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype(np.int16).tobytes())

# ---------------- render ----------------
def run(title, shots, argv, accent=YEL, pose_cues=(), thuds=(), pops=(), key=0):
    """shots: [(t0, fn, pose)], pose_cues: [(t, pose)] extra switches"""
    DUR, N = S['dur'], S['n']; T = _title(title, accent)
    pc = sorted([(s[0], s[2]) for s in shots] + list(pose_cues))
    def frame(i):
        t = i / FPS
        idx = max(k for k, s in enumerate(shots) if s[0] <= t)
        t0 = shots[idx][0]; t1 = shots[idx + 1][0] if idx + 1 < len(shots) else DUR
        panel = shots[idx][1](t, (t - t0) / (t1 - t0))
        canvas = Image.new('RGBA', (W, H), (0, 0, 0, 255)); canvas.alpha_composite(T)
        pk = ease((t - t0) / 0.18) if idx > 0 else 1
        if pk < 1:
            s = 1.06 - 0.06 * pk; pw, ph = int(W * s), int(PANEL_H * s)
            panel = panel.resize((pw, ph), Image.BILINEAR).crop(((pw - W) // 2, (ph - PANEL_H) // 2, (pw - W) // 2 + W, (ph - PANEL_H) // 2 + PANEL_H))
        canvas.alpha_composite(panel, (0, PANEL_Y))
        cur = [c for c in pc if c[0] <= t][-1]
        # ignore consecutive duplicates when computing "since"
        j = len([c for c in pc if c[0] <= t]) - 1
        while j > 0 and pc[j - 1][1] == cur[1]: j -= 1
        pr, pos = presenter(t, i, cur[1], t - pc[j][0] if j > 0 else 9)
        canvas.alpha_composite(pr, pos)
        caption(canvas, t)
        return canvas.convert('RGB')
    mode = argv[1] if len(argv) > 1 else 'video'
    rv = os.path.join(ROOT, 'review'); os.makedirs(rv, exist_ok=True)
    if mode == 'sheet':
        step = float(argv[2]) if len(argv) > 2 else 1.0
        ts = np.arange(0.3, DUR, step); cols = 8; tw, th = 270, 480; rows = math.ceil(len(ts) / cols)
        sheet = Image.new('RGB', (cols * tw, rows * (th + 30)), (40, 40, 40)); ds = ImageDraw.Draw(sheet)
        for n, tt in enumerate(ts):
            fr = frame(int(tt * FPS)).resize((tw, th)); x, y = (n % cols) * tw, (n // cols) * (th + 30)
            sheet.paste(fr, (x, y + 30)); ds.text((x + 6, y + 4), f'{tt:.1f}s', fill='white', font=F800(20))
        sheet.save(os.path.join(rv, S['name'] + '_sheet.jpg'), quality=85)
    elif mode == 'frames':
        for tt in argv[2].split(','): frame(int(float(tt) * FPS)).save(os.path.join(rv, f"{S['name']}_{tt}.jpg"), quality=90)
    else:
        cuts = [s[0] for s in shots[1:]]
        build_mix(cuts, thuds, pops, key)
        out = argv[2]
        p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-i', os.path.join(S['dir'], 'mix.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
                              '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        for i in range(N): p.stdin.write(frame(i).tobytes())
        p.stdin.close(); p.wait(); print('done', out)
