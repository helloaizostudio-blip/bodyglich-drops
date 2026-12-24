"""Reusable code-drawn props and list helpers for the free top-3 list format."""
from engine3 import *
def scene(bg, t, stripe=0.12):
    fr = Image.new('RGBA', (W, H), bg + (255,)); d = ImageDraw.Draw(fr)
    for j in range(-1, 18):
        x = j * 160 + (t * 70) % 160; d.polygon([(x, 0), (x + 70, 0), (x - 590, H), (x - 660, H)], fill=mix(bg, (0, 0, 0), stripe) + (255,))
    d.ellipse([W/2 - 470, 740 - 470, W/2 + 470, 740 + 470], fill=mix(bg, (255, 255, 255), 0.13) + (255,))
    return fr, d
def badge(fr, t, n, t0, cx=170, cy=250):
    k = popk(t, t0, 0.2)
    if k <= 0: return
    L = Image.new('RGBA', (300, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.ellipse([10, 10, 290, 290], fill=YEL + (255,), outline=(15, 15, 15), width=12)
    d.text((150, 152), f'#{n}', font=F900(135), fill=(15, 15, 15), anchor='mm')
    q = ease((t - t0 - 0.45) / 0.25); s = k * lerp(1.7, 0.85, q); x, y = lerp(W/2, cx, q), lerp(700, cy, q)
    L = L.resize((max(1, int(300 * s)), max(1, int(300 * s))), Image.BICUBIC); fr.alpha_composite(L, (int(x - L.width / 2), int(y - L.height / 2)))
def myth(fr, t, a, b):
    if a - 0.05 <= t < b: pill(fr, 790, 250, 'MYTH', 76, bgc=RED + (255,), k=popk(t, a), rot=5)
def truth(fr, t, a):
    if t >= a: pill(fr, 790, 250, 'TRUTH', 76, bgc=GRN + (255,), k=popk(t, a), rot=-5)
def solid(fr, cx, cy, s, size, col, p, rot=-10):
    """big opaque stamp, readable on any background"""
    if p <= 0: return
    k = 1 + 1.2 * (1 - ease(p / 0.16)) if p < 0.16 else 1.0; pill(fr, cx, cy, s, size, bgc=col + (255,), k=k, rot=rot)
