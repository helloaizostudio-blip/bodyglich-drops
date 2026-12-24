"""v3 engine: full-screen styles (AI photo story, kinetic text, listicle). No title band, big centre captions, fast cuts."""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'v2'))
import engine as E
from engine import F900, F800, ease, back, popk, lerp, mix, earth
W, H, FPS = 1080, 1920, 30
ROOT = os.path.dirname(os.path.abspath(__file__))
S = {}
YEL = (255, 222, 40); RED = (235, 40, 40); GRN = (40, 200, 100)

def init(name, tail=0.45):
    d = os.path.join(ROOT, name); S.update(dir=d, name=name)
    S['words'] = json.load(open(os.path.join(d, 'words.json')))['words']
    S['dur'] = S['words'][-1]['end'] + tail; S['n'] = int(S['dur'] * FPS)
    E.S['dir'] = d; E.S['dur'] = S['dur']

def _n(s): return s.lower().strip('.,!?')
def Wd(txt, n=1):
    k = 0
    for w in S['words']:
        if _n(w['text']) == txt.lower():
            k += 1
            if k == n: return w['start']
    raise KeyError((txt, n))

_img = {}
def load(path):
    if path not in _img:
        im = Image.open(path).convert('RGB'); s = max(W / im.width, H / im.height) * 1.18
        _img[path] = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    return _img[path]

def kb(path, u, t0=0, zoom=(1.0, 1.1), pan=(0, 0), punch=True, gray=0.0, dark=0.0):
    """Ken Burns frame; u = seconds since shot start"""
    big = load(path); z = lerp(zoom[0], zoom[1], min(1, u / 4.0))
    if punch: z *= 1 + 0.12 * (1 - ease(u / 0.25))
    cw, ch = W / z * (big.width / (W * 1.18)) , H / z * (big.height / (H * 1.18))
    cw, ch = min(big.width, big.width / 1.18 / z), min(big.height, big.height / 1.18 / z)
    cx = big.width / 2 + pan[0] * big.width * 0.06 * min(1, u / 4); cy = big.height / 2 + pan[1] * big.height * 0.06 * min(1, u / 4)
    box = (int(cx - cw / 2), int(cy - ch / 2), int(cx + cw / 2), int(cy + ch / 2))
    fr = big.crop(box).resize((W, H), Image.BILINEAR)
    if gray: fr = Image.blend(fr, ImageEnhance.Color(fr).enhance(0.0), gray)
    if dark: fr = ImageEnhance.Brightness(fr).enhance(1 - dark)
    return fr.convert('RGBA')

_grad = None
def vignette(fr):
    global _grad
    if _grad is None:
        a = np.zeros((H, W), np.float32); y = np.linspace(0, 1, H)[:, None]
        a += np.clip((y - 0.45) / 0.55, 0, 1) ** 1.5 * 170; a += np.clip((0.18 - y) / 0.18, 0, 1) * 120
        _grad = Image.fromarray(np.broadcast_to(a, (H, W)).astype(np.uint8))
    blk = Image.new('RGBA', (W, H), (0, 0, 0, 255)); fr.paste(blk, (0, 0), _grad); return fr

def text_w(s, f): return ImageDraw.Draw(Image.new('RGB', (1, 1))).textlength(s, font=f)

def pill(img, cx, cy, s, size=56, bgc=(15, 15, 15, 235), fg=(255, 255, 255), k=1.0, rot=0):
    if k <= 0.01: return
    f = F900(size); bb = ImageDraw.Draw(Image.new('RGB', (1, 1))).textbbox((0, 0), s, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]; pw, ph = tw + 70, th + 46
    L = Image.new('RGBA', (pw + 20, ph + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([10, 10, pw + 10, ph + 10], 22, fill=bgc)
    d.text((10 + pw / 2, 10 + ph / 2), s, font=f, fill=fg, anchor='mm')
    if rot: L = L.rotate(rot, Image.BICUBIC, expand=True)
    L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BICUBIC)
    img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def stamp(img, cx, cy, s, size, color, p, rot=-10):
    if p <= 0: return
    k = 1 + 1.2 * (1 - ease(p / 0.16)) if p < 0.16 else 1.0
    f = F900(size); bb = ImageDraw.Draw(Image.new('RGB', (1, 1))).textbbox((0, 0), s, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    L = Image.new('RGBA', (tw + 90, th + 90), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([10, 10, tw + 80, th + 80], 20, outline=color, width=14)
    d.text(((tw + 90) / 2, (th + 90) / 2), s, font=f, fill=color, anchor='mm')
    L = L.rotate(rot, Image.BICUBIC, expand=True); L = L.resize((int(L.width * k), int(L.height * k)), Image.BICUBIC)
    img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def chunks(maxw=2):
    out, cur = [], []
    for w in S['words']:
        cur.append(w)
        if len(cur) == maxw or w['text'][-1] in '.,?!': out.append(cur); cur = []
    if cur: out.append(cur)
    return out

def caption(img, t, y=1300, size=118, hot=(), maxw=2):
    if 'ch' not in S: S['ch'] = chunks(maxw)
    ch = None
    for c in S['ch']:
        if c[0]['start'] - 0.04 <= t: ch = c
    if ch is None or t > ch[-1]['end'] + 0.3: return
    toks = [w['text'].upper().strip(',.?!') for w in ch]; sz = size
    while text_w(' '.join(toks), F900(sz)) > 980: sz -= 6
    f = F900(sz); k = popk(t, ch[0]['start'] - 0.04, 0.12); s = 0.75 + 0.25 * k
    tw = text_w(' '.join(toks), f); L = Image.new('RGBA', (int(tw + 60), int(sz * 1.6)), (0, 0, 0, 0)); d = ImageDraw.Draw(L); x = 30
    for tok, w in zip(toks, ch):
        on = w['start'] - 0.03 <= t
        col = YEL if (_n(w['text']) in hot or (on and t <= w['end'] + 0.05)) else (255, 255, 255)
        d.text((x, sz * 0.8), tok, font=f, fill=col, anchor='lm', stroke_width=max(8, sz // 9), stroke_fill=(0, 0, 0))
        x += text_w(tok + ' ', f)
    L = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.BICUBIC)
    img.alpha_composite(L, (int(W / 2 - L.width / 2), int(y - L.height / 2)))

def brand(img, t):
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, int(W * min(1, t / S['dur'])), 10], fill=YEL + (255,))
    d.text((W / 2, 70), '@liedtodaily', font=F800(34), fill=(255, 255, 255, 200), anchor='mm', stroke_width=3, stroke_fill=(0, 0, 0))

def shake(img, t, hits, amp=22):
    dx = dy = 0
    for h in hits:
        u = t - h
        if 0 <= u < 0.3: a = amp * (1 - u / 0.3); dx += a * math.sin(u * 90); dy += a * math.cos(u * 70)
    if dx or dy:
        out = Image.new('RGBA', (W, H), (0, 0, 0, 255)); out.alpha_composite(img.resize((W + 60, H + 106)), (int(-30 + dx), int(-53 + dy))); return out
    return img

_FR = None
def _fb(i): return _FR(i).tobytes()
def _fs(i): return _FR(i).resize((225, 400))

def run(shots, argv, thuds=(), pops=(), flashes=(), key=0, cap=True, cap_kw=None, overlay=None):
    """shots: [(t0, fn)] fn(t, u) -> RGBA full frame"""
    N = S['n']; cap_kw = cap_kw or {}
    def frame(i):
        t = i / FPS; idx = max(k for k, s in enumerate(shots) if s[0] <= t)
        fr = shots[idx][1](t, t - shots[idx][0])
        if cap: caption(fr, t, **cap_kw)
        if overlay: overlay(fr, t)
        brand(fr, t); fr = shake(fr, t, thuds)
        for f0 in flashes:
            u = t - f0
            if 0 <= u < 0.12: fr = Image.blend(fr, Image.new('RGBA', (W, H), (255, 255, 255, 255)), 0.8 * (1 - u / 0.12))
        return fr.convert('RGB')
    global _FR; _FR = frame
    from multiprocessing import get_context
    mode = argv[1] if len(argv) > 1 else 'video'; rv = os.path.join(ROOT, 'review'); os.makedirs(rv, exist_ok=True)
    if mode == 'sheet':
        step = float(argv[2]) if len(argv) > 2 else 1.0; ts = np.arange(0.3, S['dur'], step); cols = 8; tw, th = 225, 400
        rows = math.ceil(len(ts) / cols); sh = Image.new('RGB', (cols * tw, rows * (th + 26)), (40, 40, 40)); ds = ImageDraw.Draw(sh)
        with get_context('fork').Pool() as pool: ims = pool.map(_fs, [int(tt * FPS) for tt in ts])
        for n, tt in enumerate(ts):
            x, y = (n % cols) * tw, (n // cols) * (th + 26); sh.paste(ims[n], (x, y + 26)); ds.text((x + 4, y + 2), f'{tt:.1f}s', fill='white', font=F800(18))
        sh.save(os.path.join(rv, S['name'] + '_sheet.jpg'), quality=82)
    elif mode == 'frames':
        for tt in argv[2].split(','): frame(int(float(tt) * FPS)).save(os.path.join(rv, f"{S['name']}_{tt}.jpg"), quality=88)
    else:
        E.build_mix([s[0] for s in shots[1:]], thuds, pops, key)
        out = argv[2]
        p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-i', os.path.join(S['dir'], 'mix.wav'), '-c:v', 'libx264', '-preset', 'fast', '-crf', '19', '-pix_fmt', 'yuv420p',
                              '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        with get_context('fork').Pool() as pool:
            for b in pool.imap(_fb, range(N), chunksize=4): p.stdin.write(b)
        p.stdin.close(); p.wait(); print('done', out)

def share(t, u, bgpath=None, bottom='WHO STILL BELIEVES IT'):
    fr = kb(bgpath, u + 3, punch=False, dark=0.55).filter(ImageFilter.GaussianBlur(8)) if bgpath else Image.new('RGBA', (W, H), (20, 14, 40, 255))
    pill(fr, W / 2, 760, 'SEND THIS TO', 72, k=popk(u, 0))
    pill(fr, W / 2, 900, bottom, 72, bgc=YEL + (255,), fg=(15, 15, 15), k=popk(u, 0.2))
    return fr
