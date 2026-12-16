"""Lied To Daily render engine (rebuilt 6 Dec 2026). Free tools only: PIL + numpy + ffmpeg.

Layout (1080x1920, 30 fps):
  y 0-620     black title band, two-line title (line 2 in the accent colour)
  y 620-1520  1080x900 visual panel, drawn per shot by the episode's code
  bottom-left 2D presenter (poses/*.png), pops on every pose change, mouth driven by voice loudness
  captions    1-3 words, active word yellow, Montserrat 900 with a black stroke, right of the presenter

An episode folder holds script.json, data/narration.wav, data/words.json (from tools/voice.py + tools/words.py)
and shots.py, which builds an Episode and calls ep.cli(). See README.md.
"""
import json, math, os, subprocess, sys, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent
W, H, FPS = 1080, 1920, 30
PANEL_Y, PANEL_H = 620, 900
SR = 44100

# palette
BLACK = (0, 0, 0); WHITE = (255, 255, 255); YELLOW = (255, 225, 53)
RED = (235, 59, 59); GREEN = (46, 204, 113); BLUE = (64, 120, 255); PINK = (255, 140, 200)
NAVY = (14, 24, 44); NAVY2 = (22, 36, 62); GREY = (40, 44, 52); ORANGE = (255, 150, 40)

_fonts = {}
def font(size, kind='900'):
    key = (size, kind)
    if key not in _fonts:
        name = {'900': 'Montserrat-900.ttf', '800': 'Montserrat-800.ttf', 'anton': 'Anton.ttf'}[kind]
        _fonts[key] = ImageFont.truetype(str(ROOT / 'fonts' / name), size)
    return _fonts[key]


# ---------- easing ----------
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease_out(x): x = clamp(x); return 1 - (1 - x) ** 3
def ease_in_out(x): x = clamp(x); return 3 * x * x - 2 * x * x * x
def back(x, s=1.7):
    x = clamp(x); x -= 1; return x * x * ((s + 1) * x + s) + 1
def pop(t, at, dur=0.35):
    """0 before `at`, overshoots to ~1.1, settles at 1"""
    if t < at: return 0.0
    return back((t - at) / dur)
def lerp(a, b, x): return a + (b - a) * x


# ---------- drawing kit (all draw onto the 1080x900 panel, RGBA) ----------
class Kit:
    @staticmethod
    def bg(img, top=NAVY, bottom=(8, 14, 28), grid=True):
        a = np.linspace(0, 1, img.height)[:, None, None]
        g = (np.array(top)[None, None] * (1 - a) + np.array(bottom)[None, None] * a)
        arr = np.repeat(g, img.width, axis=1).astype(np.uint8)
        base = Image.fromarray(arr, 'RGB').convert('RGBA')
        if grid:
            d = ImageDraw.Draw(base)
            for x in range(0, img.width, 60): d.line([(x, 0), (x, img.height)], fill=(255, 255, 255, 14), width=2)
            for y in range(0, img.height, 60): d.line([(0, y), (img.width, y)], fill=(255, 255, 255, 14), width=2)
        img.paste(base, (0, 0))

    @staticmethod
    def stars(img, n=80, seed=1):
        rng = np.random.default_rng(seed); d = ImageDraw.Draw(img)
        for _ in range(n):
            x, y, r = rng.integers(0, img.width), rng.integers(0, img.height), rng.choice([1, 1, 2])
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, int(rng.integers(90, 220))))

    @staticmethod
    def text(img, s, xy, size=60, fill=WHITE, kind='900', anchor='mm', stroke=0, stroke_fill=BLACK, scale=1.0, alpha=1.0):
        if scale <= 0.01 or alpha <= 0.01: return
        f = font(max(4, int(size * scale)), kind)
        layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
        d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=int(stroke * scale), stroke_fill=stroke_fill)
        if alpha < 1: layer.putalpha(layer.getchannel('A').point(lambda v: int(v * alpha)))
        img.alpha_composite(layer)

    @staticmethod
    def pill(img, s, xy, bg=(20, 20, 24), fg=WHITE, size=46, scale=1.0, pad=(34, 16)):
        """rounded label, pops with `scale` (use pop())"""
        if scale <= 0.01: return
        f = font(max(4, int(size * scale)), '900'); d0 = ImageDraw.Draw(img)
        l, t, r, b = d0.textbbox((0, 0), s, font=f)
        w, h = r - l + pad[0] * 2 * scale, b - t + pad[1] * 2 * scale
        x, y = xy
        layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
        d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], radius=h / 2, fill=bg)
        d.text((x, y), s, font=f, fill=fg, anchor='mm')
        img.alpha_composite(layer)

    @staticmethod
    def stamp(img, s, xy, color=RED, size=110, angle=-8, scale=1.0):
        """rubber stamp: thick border box + word, rotated (thud sound pairs well)"""
        if scale <= 0.01: return
        f = font(int(size), 'anton'); tmp = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
        l, t, r, b = tmp.textbbox((0, 0), s, font=f)
        w, h = r - l + 70, b - t + 50
        layer = Image.new('RGBA', (w + 20, h + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
        d.rounded_rectangle([10, 10, w + 10, h + 10], radius=14, fill=(255, 255, 255, 235), outline=color, width=12)
        d.text(((w + 20) / 2, (h + 20) / 2), s, font=f, fill=color, anchor='mm')
        layer = layer.rotate(angle, expand=True, resample=Image.BICUBIC)
        if scale != 1: layer = layer.resize((max(1, int(layer.width * scale)), max(1, int(layer.height * scale))), Image.BICUBIC)
        img.alpha_composite(layer, (int(xy[0] - layer.width / 2), int(xy[1] - layer.height / 2)))

    @staticmethod
    def strike(img, a, b, progress, color=RED, width=14):
        """a line drawn from a to b as progress goes 0->1"""
        if progress <= 0: return
        p = ease_out(progress); d = ImageDraw.Draw(img)
        d.line([a, (lerp(a[0], b[0], p), lerp(a[1], b[1], p))], fill=color, width=width)

    @staticmethod
    def big_number(img, value, xy, size=150, fill=YELLOW, suffix='', scale=1.0):
        Kit.text(img, f'{value}{suffix}', xy, size=size, fill=fill, kind='900', stroke=8, scale=scale)

    @staticmethod
    def timeline(img, y, x0, x1, ticks, progress=1.0, color=WHITE, labels=None, marks=()):
        """ticks: list of numbers shown left->right; marks: [(value, color)] dots that pop in"""
        d = ImageDraw.Draw(img); p = ease_out(progress)
        d.rounded_rectangle([x0, y - 6, lerp(x0, x1, p), y + 6], radius=6, fill=color)
        lo, hi = ticks[0], ticks[-1]
        pos = lambda v: x0 + (v - lo) / (hi - lo) * (x1 - x0)
        for v in ticks:
            if pos(v) > lerp(x0, x1, p): break
            d.line([(pos(v), y - 18), (pos(v), y + 18)], fill=color, width=4)
            Kit.text(img, str(v), (pos(v), y + 46), size=30, fill=color, kind='800')
        for v, c in marks:
            d.ellipse([pos(v) - 16, y - 16, pos(v) + 16, y + 16], fill=c, outline=WHITE, width=4)
        if labels: Kit.text(img, labels, ((x0 + x1) / 2, y + 96), size=26, fill=(200, 200, 210), kind='800')

    @staticmethod
    def bar(img, xy, w, h, frac, color=YELLOW, bg=(255, 255, 255, 40)):
        d = ImageDraw.Draw(img); x, y = xy
        d.rounded_rectangle([x, y, x + w, y + h], radius=h / 2, fill=bg)
        if frac > 0: d.rounded_rectangle([x, y, x + max(h, w * clamp(frac)), y + h], radius=h / 2, fill=color)

    @staticmethod
    def image(img, path, xy, height, scale=1.0, alpha=1.0):
        """paste a PNG (e.g. an icon you drew) centred at xy"""
        if scale <= 0.01: return
        im = _load_rgba(path); hh = max(1, int(height * scale)); ww = max(1, int(im.width * hh / im.height))
        im = im.resize((ww, hh), Image.LANCZOS)
        if alpha < 1: im.putalpha(im.getchannel('A').point(lambda v: int(v * alpha)))
        img.alpha_composite(im, (int(xy[0] - ww / 2), int(xy[1] - hh / 2)))

    @staticmethod
    def earth(img, xy, r, rot=0.0):
        """flat cartoon earth"""
        x, y = xy; layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
        d.ellipse([x - r - 10, y - r - 10, x + r + 10, y + r + 10], fill=(80, 140, 255, 60))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(40, 100, 200))
        mask = Image.new('L', img.size, 0); ImageDraw.Draw(mask).ellipse([x - r, y - r, x + r, y + r], fill=255)
        land = Image.new('RGBA', img.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(land)
        rng = np.random.default_rng(3)
        for _ in range(9):
            cx = x + ((rng.uniform(-1.5, 1.5) + rot) % 3 - 1.5) * r; cy = y + rng.uniform(-0.8, 0.8) * r
            rr = rng.uniform(0.15, 0.35) * r
            dl.ellipse([cx - rr * 1.4, cy - rr, cx + rr * 1.4, cy + rr], fill=(70, 170, 90))
        layer.paste(land, (0, 0), Image.composite(land.getchannel('A'), Image.new('L', img.size, 0), mask))
        img.alpha_composite(layer)


_img_cache = {}
def _load_rgba(path):
    p = str(path)
    if p not in _img_cache: _img_cache[p] = Image.open(p).convert('RGBA')
    return _img_cache[p]


# ---------- presenter ----------
POSES = ['point', 'shocked', 'skeptic', 'shrug', 'excited', 'thinking', 'facepalm', 'thumbs', 'smug']

def placeholder_pose(name):
    """stand-in drawn in code when poses/<name>.png is missing (teal hoodie, orange glasses, brown hair)"""
    im = Image.new('RGBA', (700, 760), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    teal, skin, hair = (24, 120, 130), (245, 200, 165), (110, 60, 30)
    d.rounded_rectangle([90, 470, 610, 900], radius=170, fill=teal)          # body
    d.polygon([(270, 470), (430, 470), (350, 560)], fill=WHITE)               # t-shirt V
    d.ellipse([200, 140, 500, 470], fill=skin)                                # head
    for cx, cy, r in [(250, 170, 70), (320, 130, 80), (400, 140, 75), (460, 190, 60), (210, 230, 45), (350, 110, 60)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hair)
    for cx in (290, 410):                                                      # glasses
        d.ellipse([cx - 52, 280, cx + 52, 370], fill=(255, 160, 60, 170), outline=(90, 50, 20), width=8)
    d.line([(342, 320), (358, 320)], fill=(90, 50, 20), width=8)
    arm = {'point': [(560, 620), (600, 420)], 'excited': [(560, 620), (620, 300)], 'thumbs': [(560, 640), (600, 520)],
           'shrug': [(560, 600), (660, 520)], 'thinking': [(500, 640), (400, 470)], 'facepalm': [(500, 640), (350, 330)],
           'skeptic': [(200, 640), (500, 640)], 'shocked': [(560, 620), (560, 420)], 'smug': [(560, 640), (600, 560)]}[name]
    d.line(arm, fill=teal, width=90); x, y = arm[1]; d.ellipse([x - 42, y - 42, x + 42, y + 42], fill=skin)
    return im, {'mouth': [350, 420], 'mouth_w': 70}


class Presenter:
    def __init__(self, folder=ROOT / 'poses', height=740, lipsync=True):
        self.folder = Path(folder); self.height = height; self.cache = {}; self.lipsync = lipsync
        meta = self.folder / 'poses.json'
        self.meta = json.loads(meta.read_text()) if meta.exists() else {}
        self.placeholder = False

    def get(self, name):
        if name not in self.cache:
            p = self.folder / f'{name}.png'
            if p.exists():
                im = Image.open(p).convert('RGBA'); m = self.meta.get(name, {})
            else:
                im, m = placeholder_pose(name); self.placeholder = True
            s = self.height / im.height
            im = im.resize((int(im.width * s), self.height), Image.LANCZOS)
            c = m.get('corners')
            corners = [(c[0][0] * s, c[0][1] * s), (c[1][0] * s, c[1][1] * s)] if c else None
            skin = None
            if corners:                                   # skin colour sampled just below the mouth middle
                mx, my = (corners[0][0] + corners[1][0]) / 2, (corners[0][1] + corners[1][1]) / 2
                a = np.asarray(im.crop((int(mx - 60 * s), int(my - 10 * s), int(mx + 60 * s), int(my + 50 * s))).convert('RGBA')).reshape(-1, 4).astype(int)
                ok = (a[:, 3] > 250) & (a[:, 0] > 215) & (a[:, 1] > 160) & (a[:, 2] > 120) & (a[:, 0] - a[:, 2] > 40)
                skin = tuple(int(v) for v in np.median(a[ok][:, :3], axis=0)) if ok.sum() > 50 else (245, 190, 150)
            self.cache[name] = (im, corners, skin, m.get('open_art', False))
        return self.cache[name]

    def draw(self, frame, name, since_change, loud, x=0):
        im, corners, skin, open_art = self.get(name)
        k = 1.0 if since_change > 0.4 else 0.86 + 0.14 * back(since_change / 0.3, 2.4)
        bounce = 0 if since_change > 0.5 else -26 * math.sin(math.pi * clamp(since_change / 0.5))
        if k != 1.0:
            im2 = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.BILINEAR)
        else:
            im2 = im
        px, py = int(x + (im.width - im2.width) / 2), int(H - im2.height + bounce + 12)
        if px < 0: im2 = im2.crop((-px, 0, im2.width, im2.height)); ox = -px; px = 0
        else: ox = 0
        frame.alpha_composite(im2, (px, max(py, 0)))
        px -= ox
        if self.lipsync and corners:
            open_amt = loud                               # already a 0..1 mouth-open amount from Episode.mouth
            if open_amt > 0 or open_art:
                draw_mouth(frame, [(px + x0 * k, py + y0 * k) for x0, y0 in corners], skin, open_amt, k, cover=open_art)


def draw_mouth(frame, corners, skin, open_amt, k=1.0, ss=3, cover=False):
    """open mouth in the show's style, laid along the mouth line: dark inside, white top teeth, pink tongue.
    open_amt 0 = closed (a plain line over a skin patch, used to close mouths that are open in the artwork)"""
    (ax, ay), (bx, by) = corners
    L = math.hypot(bx - ax, by - ay); ang = math.atan2(by - ay, bx - ax)
    depth = (6 + 30 * open_amt) * k
    pad = 26 * k
    W, Hh = int(L + 2 * pad), int(depth + 2 * pad + 20 * k)
    layer = Image.new('RGBA', (W * ss, Hh * ss), tuple(skin) + (0,)); d = ImageDraw.Draw(layer)
    S = lambda x, y: (x * ss, y * ss)
    x0, y0, x1 = pad, pad, pad + L                      # mouth line runs along y0 in the local frame
    # skin patch hides the closed line or the artwork's open mouth
    if cover:   # the artwork has an open mouth here: hide all of it
        d.ellipse([*S(x0 - 14 * k, y0 - 16 * k), *S(x1 + 14 * k, y0 + max(depth, 30 * k) + 14 * k)], fill=tuple(skin) + (255,))
    else:
        d.ellipse([*S(x0 - 16 * k, y0 - 10 * k), *S(x1 + 12 * k, y0 + max(depth, 22 * k) + 10 * k)], fill=tuple(skin) + (255,))
    if open_amt <= 0:
        pts = [S(x0 + (x1 - x0) * t, y0 + 3 * k * math.sin(math.pi * t)) for t in np.linspace(0, 1, 16)]
        d.line(pts, fill=(45, 18, 14), width=int(4 * k * ss), joint='curve')
    else:
        bottom = [S(x0 + (x1 - x0) * t, y0 + depth * math.sin(math.pi * t) ** 0.8) for t in np.linspace(1, 0, 24)]
        top = [S(x0 + (x1 - x0) * t, y0 + 2 * k * math.sin(math.pi * t)) for t in np.linspace(0, 1, 24)]
        d.polygon(top + bottom, fill=(105, 28, 32))
        # tongue
        tw = (x1 - x0) * 0.42; cx = (x0 + x1) / 2 + (x1 - x0) * 0.05
        d.ellipse([*S(cx - tw / 2, y0 + depth * 0.45), *S(cx + tw / 2, y0 + depth * 1.25)], fill=(226, 112, 128))
        # trim tongue to the mouth by redrawing outside-bottom with skin
        # teeth strip
        th = max(3 * k, depth * 0.22)
        teeth = [S(x0 + (x1 - x0) * t, y0 + 2 * k * math.sin(math.pi * t) + 1 * k) for t in np.linspace(0.08, 0.92, 16)]
        teeth2 = [S(x0 + (x1 - x0) * t, y0 + 2 * k * math.sin(math.pi * t) + th) for t in np.linspace(0.92, 0.08, 16)]
        d.polygon(teeth + teeth2, fill=(250, 250, 250))
        d.line(top + bottom + [top[0]], fill=(40, 14, 12), width=int(4 * k * ss), joint='curve')
    # clip the tongue spill: keep only skin patch + mouth (tongue never pokes below the outline because depth*1.25 sits inside the patch)
    layer = layer.resize((W, Hh), Image.BOX).rotate(-math.degrees(ang), expand=True, resample=Image.BILINEAR, fillcolor=tuple(skin) + (0,),
                                                         center=(pad, pad))
    r_, g_, b_, a_ = layer.split(); layer = Image.merge('RGBA', (r_, g_, b_, a_.point(lambda v: 0 if v < 60 else v)))
    # after rotation around (pad, pad) the mouth's left corner sits at the rotated position of (pad, pad)
    # expand=True shifts content; compute that shift
    c, s_ = math.cos(ang), math.sin(ang)
    corners_local = [(0, 0), (W, 0), (W, Hh), (0, Hh)]
    rot = [((x - pad) * c - (y - pad) * s_, (x - pad) * s_ + (y - pad) * c) for x, y in corners_local]
    minx, miny = min(r[0] for r in rot), min(r[1] for r in rot)
    frame.alpha_composite(layer, (int(round(ax + minx)), int(round(ay + miny))))


# ---------- audio ----------
def read_wav(path):
    with wave.open(str(path)) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if ch > 1: x = x.reshape(-1, ch).mean(axis=1)
    if sr != SR: x = np.interp(np.linspace(0, len(x) - 1, int(len(x) * SR / sr)), np.arange(len(x)), x).astype(np.float32)
    return x

def sfx(kind):
    rng = np.random.default_rng(7)
    if kind == 'whoosh':
        n = int(0.38 * SR); t = np.linspace(0, 1, n); noise = rng.standard_normal(n)
        k = np.exp(-((t - 0.45) ** 2) / 0.04)
        sm = np.convolve(noise, np.ones(18) / 18, mode='same')
        return (sm * k * 0.5).astype(np.float32)
    if kind == 'thud':
        n = int(0.4 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (70 - 30 * t) * t) * np.exp(-t * 11) * 0.9).astype(np.float32)
    if kind == 'pop':
        n = int(0.12 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (950 - 2500 * t) * t) * np.exp(-t * 40) * 0.35).astype(np.float32)
    if kind == 'ding':
        n = int(0.7 * SR); t = np.arange(n) / SR
        return ((np.sin(2 * np.pi * 1320 * t) + 0.4 * np.sin(2 * np.pi * 2640 * t)) * np.exp(-t * 6) * 0.18).astype(np.float32)
    raise ValueError(kind)

def music(dur, bpm=100):
    n = int(dur * SR); t = np.arange(n) / SR; out = np.zeros(n, np.float32)
    chords = [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (196.0, 246.94, 293.66), (164.81, 207.65, 246.94)]
    bar = 4 * 60 / bpm
    for i, ch in enumerate(chords * int(dur / bar / 4 + 2)):
        a, b = int(i * bar * SR), int((i + 1) * bar * SR)
        if a >= n: break
        b = min(b, n); tt = t[a:b] - t[a]
        env = np.minimum(1, tt / 0.6) * np.minimum(1, (bar - tt) / 0.5)
        for f in ch: out[a:b] += (np.sin(2 * np.pi * f / 2 * tt) * 0.05 + np.sin(2 * np.pi * f * tt) * 0.025) * env
    beat = 60 / bpm; k = int(0.12 * SR); kt = np.arange(k) / SR
    kick = (np.sin(2 * np.pi * (90 - 200 * kt) * kt) * np.exp(-kt * 30) * 0.12).astype(np.float32)
    for i in range(int(dur / beat)):
        a = int(i * beat * SR)
        if a + k < n: out[a:a + k] += kick
    return out


# ---------- the episode ----------
class Episode:
    def __init__(self, folder, title, accent=YELLOW, poses=None):
        self.P = Path(folder).resolve(); self.title = title; self.accent = accent
        self.words = json.loads((self.P / 'data/words.json').read_text())
        self.voice = read_wav(self.P / 'data/narration.wav')
        self.duration = len(self.voice) / SR
        self.shots = []; self.sounds = []
        self.presenter = Presenter(poses or ROOT / 'poses')
        hop = SR // FPS; nfr = len(self.voice) // hop + 1
        rms = np.array([np.sqrt(np.mean(self.voice[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(nfr)])
        self.loud = np.clip(rms / (np.percentile(rms, 95) + 1e-9), 0, 1)
        # mouth: open on syllable peaks (loudness above its local average), closed in between, like the posted episodes
        ma = np.convolve(self.loud, np.ones(7) / 7, mode='same')
        m = np.where((self.loud > 0.2) & (self.loud >= ma * 0.98), np.clip(0.35 + self.loud, 0, 1), 0.0)
        for i in range(1, len(m)):                       # hold an open mouth for at least 2 frames so it doesn't flicker
            if m[i] == 0 and m[i - 1] > 0 and (i < 2 or m[i - 2] == 0): m[i] = m[i - 1] * 0.8
        self.mouth = m
        self._title_img = None; self._caps = self._chunks()

    # timing helpers
    def w(self, word, line=None, nth=0):
        """start time of `word` (as written in the script, case/punctuation ignored); line= limits to one script line"""
        norm = lambda s: ''.join(c for c in s.lower() if c.isalnum())
        hits = [x for x in self.words if norm(x['w']) == norm(word) and (line is None or x['line'] == line)]
        if len(hits) <= nth: raise KeyError(f'word {word!r} (line {line}, nth {nth}) not in words.json')
        return hits[nth]['s']

    def line(self, i):
        return min(x['s'] for x in self.words if x['line'] == i)

    def shot(self, at, pose, draw, bg=None, whoosh=True):
        """draw(panel, t, T): panel = RGBA 1080x900, t = seconds since this shot started, T = episode time"""
        self.shots.append({'at': at, 'pose': pose, 'draw': draw, 'bg': bg})
        if whoosh and at > 0.2: self.sounds.append((max(0, at - 0.15), 'whoosh'))

    def sound(self, at, kind): self.sounds.append((at, kind))

    # captions: 1-3 words, break at punctuation
    def _chunks(self):
        out, cur = [], []
        for x in self.words:
            cur.append(x)
            if len(cur) == 3 or x['w'][-1:] in ',.?!;:' or (len(cur) == 2 and len(x['w']) > 8):
                out.append(cur); cur = []
        if cur: out.append(cur)
        return out

    def _title(self):
        if self._title_img is None:
            im = Image.new('RGBA', (W, PANEL_Y), (0, 0, 0, 255)); l1, l2 = self.title
            size = 96
            while font(size).getlength(max(l1, l2, key=len)) > W - 80: size -= 4
            Kit.text(im, l1, (W / 2, 395), size=size, fill=WHITE)
            Kit.text(im, l2, (W / 2, 395 + size * 1.08), size=size, fill=self.accent)
            self._title_img = im
        return self._title_img

    def _caption(self, frame, T):
        for ch in self._caps:
            if ch[0]['s'] - 0.05 <= T < (ch[-1]['e'] + 0.25):
                nxt = self._caps.index(ch) + 1
                if nxt < len(self._caps) and T >= self._caps[nxt][0]['s'] - 0.05: continue
                words = [x['w'].upper().strip(',.?!;:"') for x in ch]
                active = max([i for i, x in enumerate(ch) if x['s'] - 0.05 <= T] or [0])
                size = 62
                while font(size).getlength(' '.join(words)) > 600 and size > 36: size -= 2
                f = font(size); total = f.getlength(' '.join(words)); x = 760 - total / 2; y = 1430
                d = ImageDraw.Draw(frame)
                for i, wd in enumerate(words):
                    d.text((x, y), wd, font=f, fill=YELLOW if i == active else WHITE, anchor='lm',
                           stroke_width=8, stroke_fill=BLACK)
                    x += f.getlength(wd + ' ')
                return

    def frame(self, T):
        fr = Image.new('RGBA', (W, H), (0, 0, 0, 255))
        fr.alpha_composite(self._title(), (0, 0))
        idx = max([i for i, s in enumerate(self.shots) if s['at'] <= T] or [0]); s = self.shots[idx]
        panel = Image.new('RGBA', (W, PANEL_H), (0, 0, 0, 255))
        if s['bg'] != 'none': Kit.bg(panel)
        s['draw'](panel, max(0, T - s['at']), T)
        fr.alpha_composite(panel, (0, PANEL_Y))
        # presenter: pose of the current shot, pop since the last pose CHANGE
        since = T - s['at']
        if idx > 0 and self.shots[idx - 1]['pose'] == s['pose']:
            j = idx
            while j > 0 and self.shots[j - 1]['pose'] == s['pose']: j -= 1
            since = T - self.shots[j]['at']
        mouth = self.mouth[min(int(T * FPS), len(self.mouth) - 1)]
        self.presenter.draw(fr, s['pose'], since, mouth)
        self._caption(fr, T)
        return fr.convert('RGB')

    def mix(self, path):
        n = len(self.voice); m = music(self.duration)[:n]
        env = np.convolve(self.loud.repeat(SR // FPS)[:n], np.ones(SR // 5) / (SR // 5), mode='same')[:n]
        if len(env) < n: env = np.pad(env, (0, n - len(env)))
        m = m * (1 - 0.6 * np.clip(env * 2, 0, 1))
        out = self.voice * 1.0 + m
        for at, kind in self.sounds:
            s = sfx(kind); a = int(at * SR); b = min(n, a + len(s))
            if a < n: out[a:b] += s[:b - a] * 0.6
        out = out / (np.abs(out).max() + 1e-9) * 0.92
        with wave.open(str(path), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())

    # ---------- outputs ----------
    def sheet(self, out, every=1.0, cols=8, scale=0.25):
        self.shots.sort(key=lambda s: s['at'])
        ts = list(np.arange(0.2, self.duration, every)); w, h = int(W * scale), int(H * scale)
        rows = math.ceil(len(ts) / cols); sh = Image.new('RGB', (cols * w, rows * (h + 30)), (30, 30, 30))
        d = ImageDraw.Draw(sh)
        for i, T in enumerate(ts):
            x, y = (i % cols) * w, (i // cols) * (h + 30)
            sh.paste(self.frame(T).resize((w, h), Image.BILINEAR), (x, y + 30))
            d.text((x + 6, y + 4), f'{T:.1f}s', font=font(20, '800'), fill=YELLOW)
        sh.save(out, quality=88); print(f'sheet: {out} ({len(ts)} frames)')

    def video(self, out, scale=1.0):
        self.shots.sort(key=lambda s: s['at'])
        out = Path(out); out.parent.mkdir(parents=True, exist_ok=True)
        wav = self.P / 'data/mix.wav'; self.mix(wav)
        w, h = int(W * scale) // 2 * 2, int(H * scale) // 2 * 2
        cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(FPS),
               '-i', '-', '-i', str(wav), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
               '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', str(out)]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        nf = int(self.duration * FPS)
        for i in range(nf):
            f = self.frame(i / FPS)
            if scale != 1.0: f = f.resize((w, h), Image.BILINEAR)
            p.stdin.write(f.tobytes())
            if i % 90 == 0: print(f'  {i}/{nf} frames', flush=True)
        p.stdin.close(); p.wait()
        if self.presenter.placeholder: print('NOTE: placeholder presenter used (poses/*.png missing)')
        print(f'video: {out} ({self.duration:.1f} s)')

    def cli(self):
        a = sys.argv[1:] or ['sheet']
        (self.P / 'review').mkdir(exist_ok=True)
        if a[0] == 'sheet': self.sheet(a[1] if len(a) > 1 else self.P / 'review/sheet.jpg', float(a[2]) if len(a) > 2 else 1.0)
        elif a[0] == 'frame':
            for T in a[1].split(','): self.frame(float(T)).save(self.P / f'review/f_{T}.png'); print(f'review/f_{T}.png')
        elif a[0] == 'video': self.video(a[1] if len(a) > 1 else self.P / 'renders/out.mp4', float(a[2]) if len(a) > 2 else 1.0)
        else: print('usage: python3 shots.py sheet [out.jpg] [every_s] | frame 1.2,3.4 | video [out.mp4] [scale]')



# ---------- v2 look (16 Dec): shock hook, punch-in cuts, moving backdrops, shake, progress bar ----------
V2_COLORS = [((120, 20, 40), (20, 4, 12)), ((20, 60, 140), (4, 10, 30)), ((90, 30, 140), (14, 4, 26)),
             ((10, 110, 90), (2, 20, 18)), ((160, 70, 10), (26, 10, 2))]
_burst_cache = {}
def burst(panel, n, t, accent=YELLOW):
    """vivid gradient + slowly rotating light rays, colour picked by shot index n"""
    top, bot = V2_COLORS[n % len(V2_COLORS)]
    key = (n % len(V2_COLORS), panel.size)
    if key not in _burst_cache:
        w, h = panel.size; yy, xx = np.mgrid[0:h, 0:w]
        r = np.sqrt((xx - w / 2) ** 2 + (yy - h * 0.42) ** 2) / (0.75 * max(w, h))
        a = np.clip(r, 0, 1)[..., None]
        base = (np.array(top) * (1 - a) + np.array(bot) * a).astype(np.uint8)
        _burst_cache[key] = (Image.fromarray(base, 'RGB').convert('RGBA'), np.arctan2(yy - h * 0.42, xx - w / 2))
    base, ang = _burst_cache[key]
    panel.paste(base, (0, 0))
    rays = ((np.sin(ang * 12 + t * 0.6) > 0.55) * 22).astype(np.uint8)
    lay = Image.fromarray(rays, 'L'); col = Image.new('RGBA', panel.size, (255, 255, 255, 0)); col.putalpha(lay)
    panel.alpha_composite(col)


def v2_hook(fr, T, lines, sub, dur):
    """full-screen shock card for the first `dur` seconds: red flash, slam-in words, shake"""
    k = clamp(T / dur)
    bg = Image.new('RGBA', (W, H), (12, 0, 4, 255)); d = ImageDraw.Draw(bg)
    flash = max(0, 1 - T / 0.18)
    if flash: bg.alpha_composite(Image.new('RGBA', (W, H), (255, 40, 40, int(255 * flash))))
    for i in range(0, W + H, 90):                                   # moving warning stripes top and bottom
        o = int(T * 400) % 180
        d.polygon([(i - o, 0), (i - o + 45, 0), (i - o - 255, 300), (i - o - 300, 300)], fill=(200, 20, 30, 120))
        d.polygon([(i - o, H - 300), (i - o + 45, H - 300), (i - o - 255, H), (i - o - 300, H)], fill=(200, 20, 30, 120))
    y = 760
    for j, ln in enumerate(lines):
        s = pop(T, 0.05 + j * 0.28, 0.3)
        if s <= 0: continue
        size = 150
        while font(size, 'anton').getlength(ln) > W - 90: size -= 6
        Kit.text(bg, ln, (W / 2, y), size=int(size * (2.2 - 1.2 * min(s, 1)) if s < 1 else size), kind='anton',
                 fill=YELLOW if j == len(lines) - 1 else WHITE, stroke=10)
        y += size * 1.05
    if sub and T > 0.75:
        Kit.pill(bg, sub, (W / 2, y + 60), bg=(235, 59, 59), size=50, scale=pop(T, 0.75))
    sx = int(math.sin(T * 90) * 14 * max(0, 1 - T / 0.5)); sy = int(math.cos(T * 70) * 10 * max(0, 1 - T / 0.5))
    fr.alpha_composite(bg, (sx, sy))


def punch(img, t, at_end=1.07, dur=4.0):
    """slow push-in over the shot, with a quick 1.15 -> 1.0 punch on the cut"""
    z = 1 + (at_end - 1) * clamp(t / dur)
    if t < 0.2: z *= 1 + 0.15 * (1 - ease_out(t / 0.2))
    if abs(z - 1) < 0.003: return img
    w, h = img.size; cw, ch = int(w / z), int(h / z)
    return img.crop(((w - cw) // 2, (h - ch) // 2, (w - cw) // 2 + cw, (h - ch) // 2 + ch)).resize((w, h), Image.BILINEAR)


def _frame_v2(self, T):
    cfg = self.v2
    if T < cfg['hook_dur']:
        fr = Image.new('RGBA', (W, H), (0, 0, 0, 255)); v2_hook(fr, T, cfg['hook'], cfg.get('hook_sub'), cfg['hook_dur'])
        self._caption(fr, T); return fr.convert('RGB')
    fr = Image.new('RGBA', (W, H), (0, 0, 0, 255))
    fr.alpha_composite(self._title(), (0, 0))
    idx = max([i for i, s in enumerate(self.shots) if s['at'] <= T] or [0]); s = self.shots[idx]
    t = max(0, T - max(s['at'], cfg['hook_dur']))
    panel = Image.new('RGBA', (W, PANEL_H), (0, 0, 0, 255))
    burst(panel, idx, T, self.accent)
    s['draw'](panel, max(0, T - s['at']), T)
    panel = punch(panel, t)
    # shake on stamps
    sh = 0
    for at, kind in self.sounds:
        if kind == 'thud' and 0 <= T - at < 0.3: sh = 16 * (1 - (T - at) / 0.3)
    fr.alpha_composite(panel, (int(math.sin(T * 80) * sh), PANEL_Y + int(math.cos(T * 60) * sh)))
    if t < 0.08: fr.alpha_composite(Image.new('RGBA', (W, PANEL_H), (255, 255, 255, int(160 * (1 - t / 0.08)))), (0, PANEL_Y))
    # progress bar under the title
    d = ImageDraw.Draw(fr); d.rectangle([0, PANEL_Y - 10, int(W * T / self.duration), PANEL_Y], fill=self.accent)
    since = T - s['at']
    if idx > 0 and self.shots[idx - 1]['pose'] == s['pose']:
        j = idx
        while j > 0 and self.shots[j - 1]['pose'] == s['pose']: j -= 1
        since = T - self.shots[j]['at']
    mouth = self.mouth[min(int(T * FPS), len(self.mouth) - 1)]
    # idle sway so the presenter is never frozen
    self.presenter.draw(fr, s['pose'], since, mouth, x=int(math.sin(T * 1.7) * 8))
    self._caption(fr, T)
    return fr.convert('RGB')

_frame_v1 = Episode.frame
def _frame(self, T):
    return _frame_v2(self, T) if getattr(self, 'v2', None) else _frame_v1(self, T)
Episode.frame = _frame
