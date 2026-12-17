import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
E.init('berry')

RED = (220, 30, 45); DRED = (120, 10, 20)

def strawberry(img, x, y, s, glow=0.0, t=0.0, tag=0.0):
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(41):
        a = math.pi * i / 40
        r = s * (1.0 - 0.15 * math.sin(a * 2))
        pts.append((x + r * math.cos(a + math.pi) * 0.95, y - 0.15 * s + r * math.sin(a + math.pi) * 0.35))
    body = [(x - 0.95 * s, y - 0.15 * s), (x - 0.85 * s, y + 0.35 * s), (x - 0.45 * s, y + 0.9 * s), (x, y + 1.2 * s), (x + 0.45 * s, y + 0.9 * s), (x + 0.85 * s, y + 0.35 * s), (x + 0.95 * s, y - 0.15 * s)]
    d.polygon(pts[::-1] + body[1:-1], fill=RED, outline=DRED)
    d.line(pts[::-1] + body[1:-1] + [pts[-1]], fill=DRED, width=6, joint='curve')
    for k in range(5):
        a = math.pi * (0.1 + 0.2 * k)
        d.polygon([(x, y - 0.4 * s), (x + math.cos(a + math.pi) * 0.75 * s, y - 0.25 * s + math.sin(a) * 0.15 * s), (x + math.cos(a + math.pi) * 0.4 * s, y - 0.55 * s)], fill=(60, 160, 60), outline=(20, 80, 30))
    d.rectangle([x - 0.06 * s, y - 0.85 * s, x + 0.06 * s, y - 0.45 * s], fill=(40, 120, 40))
    seeds = []
    for r in range(5):
        for c in range(-3, 4):
            sx = x + c * 0.22 * s + (0.11 * s if r % 2 else 0); sy = y - 0.05 * s + r * 0.22 * s
            w = 0.9 * s * (1 - r / 6.5)
            if abs(sx - x) < w: seeds.append((sx, sy))
    for j, (sx, sy) in enumerate(seeds):
        if glow > 0:
            g = glow * (0.7 + 0.3 * math.sin(t * 8 + j))
            rr = 0.05 * s * (1 + 0.6 * g)
            d.ellipse([sx - rr, sy - rr, sx + rr, sy + rr], fill=(255, 240, 120))
        d.ellipse([sx - 0.035 * s, sy - 0.05 * s, sx + 0.035 * s, sy + 0.05 * s], fill=(250, 215, 70), outline=(140, 100, 20))
    return seeds

def banana(d, x, y, s, rot=0.0):
    outer, inner = [], []
    for i in range(31):
        a = math.radians(200 + i * 140 / 30 + rot)
        outer.append((x + s * math.cos(a), y + s * 0.8 * math.sin(a) + s * 0.6))
        inner.append((x + s * 0.62 * math.cos(a), y + s * 0.38 * math.sin(a) + s * 0.6))
    d.polygon(outer + inner[::-1], fill=(250, 215, 50), outline=(120, 90, 10))
    d.line(outer, fill=(120, 90, 10), width=6); d.line(inner, fill=(120, 90, 10), width=6)
    d.ellipse([outer[0][0] - 12, outer[0][1] - 12, outer[0][0] + 12, outer[0][1] + 12], fill=(80, 60, 20))
    d.rectangle([outer[-1][0] - 10, outer[-1][1] - 22, outer[-1][0] + 14, outer[-1][1] + 6], fill=(110, 140, 40))

def grapes(d, x, y, s):
    for r, row in enumerate([4, 3, 2, 1]):
        for c in range(row):
            gx = x + (c - (row - 1) / 2) * 0.42 * s; gy = y + r * 0.36 * s
            d.ellipse([gx - 0.24 * s, gy - 0.24 * s, gx + 0.24 * s, gy + 0.24 * s], fill=(120, 60, 160), outline=(50, 20, 70), width=4)
    d.line([(x, y - 0.25 * s), (x + 0.15 * s, y - 0.6 * s)], fill=(90, 60, 30), width=8)

def tomato(d, x, y, s):
    d.ellipse([x - s, y - 0.85 * s, x + s, y + 0.85 * s], fill=(230, 50, 40), outline=(120, 20, 10), width=5)
    for k in range(5):
        a = math.radians(-90 + k * 72)
        d.polygon([(x, y - 0.75 * s), (x + 0.45 * s * math.cos(a), y - 0.75 * s + 0.3 * s * math.sin(a) + 0.1 * s), (x + 0.1 * s * math.cos(a + 1), y - 0.7 * s)], fill=(60, 150, 60))

def avocado(d, x, y, s):
    d.ellipse([x - 0.7 * s, y - 0.5 * s, x + 0.7 * s, y + 0.95 * s], fill=(60, 110, 40))
    d.ellipse([x - 0.45 * s, y - 0.95 * s, x + 0.45 * s, y + 0.2 * s], fill=(60, 110, 40))
    d.ellipse([x - 0.58 * s, y - 0.38 * s, x + 0.58 * s, y + 0.83 * s], fill=(210, 230, 140))
    d.ellipse([x - 0.35 * s, y - 0.82 * s, x + 0.35 * s, y + 0.1 * s], fill=(210, 230, 140))
    d.ellipse([x - 0.3 * s, y + 0.02 * s, x + 0.3 * s, y + 0.62 * s], fill=(130, 80, 40), outline=(70, 40, 20), width=4)

def card(img, cx, cy, k, draw_fn, label, good=True, t=0.0, t0=0.0):
    if k <= 0.01: return
    L = Image.new('RGBA', (300, 360), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rounded_rectangle([6, 6, 294, 354], 30, fill=(250, 250, 245), outline=(40, 180, 95) if good else (220, 40, 40), width=10)
    draw_fn(dl)
    dl.text((150, 310), label, font=F900(40), fill=(30, 30, 40), anchor='mm')
    check(dl, 245, 60, 30, (t - t0) / 0.3, w=14) if good else xmark(dl, 245, 60, 26, (t - t0) / 0.3, w=14)
    L = L.resize((max(1, int(300 * k)), max(1, int(360 * k))), Image.BICUBIC)
    img.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

def sA(t, p):
    im = bg((70, 20, 30), (25, 6, 10), grid=False)
    strawberry(im, 640, 330 + 10 * math.sin(t * 3), 230)
    stamp(im, 700, 690, 'NOT A BERRY', 84, RED, t - Wd('berry') + 0.1, rot=-8)
    return im

def sB(t, p):
    im = bg((70, 60, 10), (30, 25, 5), grid=False); d = ImageDraw.Draw(im)
    banana(d, 640, 200, 260, rot=8 * math.sin(t * 4))
    stamp(im, 700, 690, 'BERRY ✓'.replace(' ✓', ''), 100, GREEN, t - Wd('banana') - 0.2, rot=-6)
    return im

def sC(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    pill(im, 560, 80, 'WHAT A BOTANIST CALLS A BERRY', 42, BLACK, k=popk(t, Wd('botanist') - 0.2))
    k1 = popk(t, Wd('flower') - 0.1); k2 = popk(t, Wd('ovary') - 0.1); k3 = popk(t, Wd('seeds') - 0.1)
    if k1 > 0:
        fx, fy, r = 300, 330, 70 * k1
        for a in range(0, 360, 60):
            d.ellipse([fx + 1.1 * r * math.cos(math.radians(a)) - r, fy + 1.1 * r * math.sin(math.radians(a)) - r, fx + 1.1 * r * math.cos(math.radians(a)) + r, fy + 1.1 * r * math.sin(math.radians(a)) + r], fill=(250, 250, 250), outline=(150, 150, 170), width=3)
        d.ellipse([fx - r * 0.7, fy - r * 0.7, fx + r * 0.7, fy + r * 0.7], fill=(250, 210, 60))
        txt(d, (fx, fy + 210), '1 FLOWER', 44)
    if k2 > 0:
        arrow(d, (420, 330), (500, 330), w=10, head=26)
        d.ellipse([560 - 60 * k2, 330 - 80 * k2, 560 + 60 * k2, 330 + 80 * k2], fill=(130, 200, 120), outline=(40, 100, 40), width=6)
        txt(d, (560, 540), '1 OVARY', 44)
    if k3 > 0:
        arrow(d, (640, 330), (720, 330), w=10, head=26)
        cx, cy, R = 870, 330, 140 * k3
        d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(120, 60, 160), outline=(50, 20, 70), width=6)
        for j in range(5):
            a = math.radians(j * 72 + t * 30)
            d.ellipse([cx + 0.45 * R * math.cos(a) - 14, cy + 0.45 * R * math.sin(a) - 20, cx + 0.45 * R * math.cos(a) + 14, cy + 0.45 * R * math.sin(a) + 20], fill=(240, 230, 190))
        pill(im, 870, 540, 'SEEDS INSIDE', 42, GREEN, k=k3)
    return im

def sD(t, p):
    im = bg()
    items = [('bananas', 'BANANA', lambda dl: banana(dl, 150, 60, 140)), ('grapes', 'GRAPE', lambda dl: grapes(dl, 150, 90, 150)),
             ('tomatoes', 'TOMATO', lambda dl: tomato(dl, 150, 160, 100)), ('avocados', 'AVOCADO', lambda dl: avocado(dl, 150, 150, 110))]
    pos = [(590, 215), (890, 215), (590, 625), (890, 625)]
    for (w, lab, fn), (cx, cy) in zip(items, pos):
        card(im, cx, cy, 0.85 * popk(t, Wd(w) - 0.1), fn, lab, t=t, t0=Wd(w) + 0.1)
    if t >= Wd('berries'): pill(im, 740, 420, 'ALL BERRIES', 56, GREEN, k=popk(t, Wd('berries')))
    return im

def sE(t, p):
    im = bg((70, 20, 30), (25, 6, 10), grid=False)
    strawberry(im, 640, 300, 210)
    stamp(im, 700, 660, 'FAILS', 130, RED, t - Wd('fails'), rot=-10)
    return im

def sF(t, p):
    im = bg((70, 20, 30), (25, 6, 10), grid=False); d = ImageDraw.Draw(im)
    z = 1 + 0.25 * ease(p)
    g = ease((t - Wd('seed') + 0.2) / 0.6)
    seeds = strawberry(im, 640, 240, 230 * z, glow=g, t=t)
    d = ImageDraw.Draw(im)
    pill(im, 620, 80, "RED PART: NOT FROM THE OVARY", 40, BLACK, k=popk(t, Wd('ovary', 2) - 0.2))
    if t >= Wd('actually') - 0.1:
        sx, sy = seeds[len(seeds) // 2]
        arrow(d, (900, 600), (sx + 20, sy + 20), col=(255, 225, 60), w=10, head=30)
        pill(im, 760, 650, 'EACH ONE = A TINY FRUIT', 40, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('actually')))
    return im

def sG(t, p):
    im = bg(); d = ImageDraw.Draw(im)
    strawberry(im, 460, 300, 150); banana(d, 860, 170, 170)
    txt(d, (460, 560), 'NOT A BERRY', 46, fill=(255, 120, 120)); txt(d, (860, 560), 'BERRY', 46, fill=(110, 230, 150))
    pill(im, 700, 650, 'DISAGREE? COMMENT', 48, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, Wd('comment')))
    return im

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('but'), sB, 'excited'), (c('to'), sC, 'thinking'), (c('bananas'), sD, 'thumbs'),
         (c('the'), sE, 'skeptic'), (c('its', 2), sF, 'point'), (c('comment'), sG, 'smug')]
E.run(['IS A STRAWBERRY', 'A BERRY?'], SHOTS, sys.argv, accent=(255, 90, 110), pose_cues=[(Wd('berry') + 0.3, 'facepalm'), (Wd('actually'), 'shocked')],
      thuds=[Wd('berry'), Wd('fails'), Wd('actually')], pops=[Wd('banana'), Wd('flower'), Wd('ovary'), Wd('seeds'), Wd('bananas'), Wd('grapes'), Wd('tomatoes'), Wd('avocados'), Wd('berries'), Wd('ovary', 2), Wd('comment')], key=1)
