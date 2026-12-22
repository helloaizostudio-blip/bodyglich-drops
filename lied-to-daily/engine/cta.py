"""Share call-to-action panel + loop helper (added 22 Dec after analysis: shares were ~0)."""
import math
import engine as E
from engine import *
from PIL import ImageDraw

def plane(d, cx, cy, s, col=(255, 255, 255)):
    d.polygon([(cx - s, cy), (cx + s, cy - 0.55 * s), (cx - 0.2 * s, cy + 0.15 * s)], fill=col, outline=(20, 20, 20))
    d.polygon([(cx - 0.2 * s, cy + 0.15 * s), (cx + s, cy - 0.55 * s), (cx - 0.05 * s, cy + 0.6 * s)], fill=mix(col, (120, 150, 200), 0.5), outline=(20, 20, 20))

def share_panel(t, t0, top='SEND THIS TO', bottom='THAT ONE FRIEND', bgc=((30, 20, 60), (10, 6, 25))):
    im = bg(*bgc); d = ImageDraw.Draw(im)
    q = ease((t - t0) / 0.9)
    plane(d, lerp(150, 850, q), lerp(560, 200, q) + 20 * math.sin(t * 6), 90)
    for j in range(4):  # trail
        k = q - 0.08 * (j + 1)
        if k > 0: d.ellipse([lerp(150, 850, k) - 8, lerp(560, 200, k) - 8, lerp(150, 850, k) + 8, lerp(560, 200, k) + 8], fill=(255, 255, 255, 200))
    pill(im, 560, 380, top, 62, BLACK, k=popk(t, t0))
    pill(im, 560, 500, bottom, 62, (255, 225, 60, 255), fg=(15, 15, 15), k=popk(t, t0 + 0.25))
    return im

def tighten(tail=0.45):
    """short tail so the last line rolls straight into the first line (loop)"""
    E.S['dur'] = E.S['words'][-1]['end'] + tail; E.S['n'] = int(E.S['dur'] * E.FPS)
