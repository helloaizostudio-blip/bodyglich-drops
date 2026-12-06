"""Everest isn't the tallest mountain. Run: python3 shots.py sheet | video renders/everest.mp4"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from engine import *
from PIL import ImageDraw

SKY = (110, 200, 255)
ep = Episode(Path(__file__).parent, ("EVEREST ISN'T THE", 'TALLEST MOUNTAIN'), accent=SKY)
K = Kit
ROCK, ROCK2, SNOW = (120, 110, 130), (95, 85, 105), (245, 248, 255)
LAVA, LAVA2 = (120, 80, 60), (96, 62, 46)
WATER = (30, 110, 200)


def everest(img, cx, base_y, h, w=None, alpha=255, flag=True):
    """pointy rock mountain with a snow cap; base_y = bottom, h = height in px"""
    w = w or h * 1.25; d = ImageDraw.Draw(img); top = base_y - h
    d.polygon([(cx - w / 2, base_y), (cx, top), (cx + w / 2, base_y)], fill=ROCK + (alpha,))
    d.polygon([(cx, top), (cx + w / 2, base_y), (cx + w * 0.08, base_y)], fill=ROCK2 + (alpha,))
    s = 0.28
    d.polygon([(cx - w / 2 * s, top + h * s), (cx, top), (cx + w / 2 * s, top + h * s),
               (cx + w * 0.06, top + h * s * 0.8), (cx - w * 0.02, top + h * s), (cx - w * 0.08, top + h * s * 0.82)], fill=SNOW + (alpha,))
    if flag:
        d.line([(cx, top), (cx, top - 46)], fill=WHITE, width=4); d.polygon([(cx, top - 46), (cx + 34, top - 36), (cx, top - 26)], fill=RED)


def volcano(img, cx, base_y, h, w=None):
    """broad shield volcano (Mauna Kea is wide and gentle)"""
    w = w or h * 2.4; d = ImageDraw.Draw(img); top = base_y - h
    pts = [(cx - w / 2, base_y), (cx - w * 0.16, top + h * 0.08), (cx - w * 0.05, top), (cx + w * 0.05, top),
           (cx + w * 0.16, top + h * 0.08), (cx + w / 2, base_y)]
    d.polygon(pts, fill=LAVA); d.polygon([(cx + w * 0.05, top), (cx + w * 0.16, top + h * 0.08), (cx + w / 2, base_y), (cx + w * 0.1, base_y)], fill=LAVA2)
    return top


def water(img, y, alpha=150):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    d.rectangle([0, y, img.width, img.height], fill=WATER + (alpha,))
    for x in range(0, img.width, 60): d.arc([x, y - 10, x + 60, y + 10], 180, 360, fill=(200, 230, 255, 220), width=4)
    img.alpha_composite(layer)


def bracket(img, x, y0, y1, label, color=YELLOW, progress=1.0, side='right'):
    if progress <= 0: return
    d = ImageDraw.Draw(img); y1p = lerp(y0, y1, ease_out(progress))
    d.line([(x, y0), (x, y1p)], fill=color, width=6)
    d.line([(x - 14, y0), (x + 14, y0)], fill=color, width=6)
    if progress >= 1: d.line([(x - 14, y1), (x + 14, y1)], fill=color, width=6)
    K.text(img, label, (x + (24 if side == 'right' else -24), (y0 + y1) / 2), size=46, fill=color,
           anchor='lm' if side == 'right' else 'rm', stroke=6, scale=pop(progress, 0.7, 0.3))


def sea_line(img, y, label=True):
    d = ImageDraw.Draw(img)
    for x in range(0, img.width, 40): d.line([(x, y), (x + 22, y)], fill=(160, 210, 255), width=4)
    if label: K.text(img, 'SEA LEVEL', (1040, y - 26), size=28, fill=(160, 210, 255), kind='800', anchor='rm')


# 0: hook. Everest looks like #1, then NOT
def s0(p, t, T):
    K.stars(p); everest(p, 700, 700, 520)
    K.pill(p, '#1 TALLEST?', (700, 90), bg=(30, 30, 36), scale=pop(t, 0.15))
    K.stamp(p, 'NOT', (760, 420), color=RED, size=170, angle=-10, scale=pop(T, ep.w('not', 0), 0.25))

# 1-2: highest above sea level, 8,849 m counter
def s1(p, t, T):
    K.stars(p, seed=2); sea = 690
    everest(p, 720, sea, 470); sea_line(p, sea)
    t2 = ep.line(2); n = int(8849 * ease_out((T - t2) / 1.6)) if T > t2 else 0
    bracket(p, 1000, sea, sea - 470, '', progress=(T - t2) / 0.6)
    if T > t2: K.big_number(p, f'{n:,} m', (720, 110), size=96, fill=YELLOW, scale=pop(T, t2))
    K.pill(p, 'HIGHEST ABOVE THE SEA', (720, 110) if T < t2 else (720, 210), scale=pop(t, 0.1), size=40)

# 3: tall = bottom to top
def s2(p, t, T):
    K.bg(p); x = 980
    everest(p, 640, 700, 440, flag=False)
    d = ImageDraw.Draw(p)
    K.pill(p, 'TALL = BOTTOM TO TOP', (640, 90), bg=(30, 30, 36), scale=pop(t, 0.05), size=40)
    K.text(p, 'TOP', (x, 220), size=54, fill=GREEN, stroke=6, scale=pop(T, ep.w('top', 3) - 0.15))
    K.text(p, 'BOTTOM', (x - 60, 660), size=54, fill=ORANGE, stroke=6, scale=pop(T, ep.w('bottom', 3)))
    pr = (T - ep.w('bottom', 3)) / 0.5
    if pr > 0:
        y = lerp(620, 280, ease_out(pr)); d.line([(x, 620), (x, y)], fill=WHITE, width=10)
        d.polygon([(x - 26, y + 10), (x, y - 26), (x + 26, y + 10)], fill=WHITE)

# 4: a volcano in Hawaii
def s3(p, t, T):
    K.bg(p, top=(90, 170, 230), bottom=(150, 210, 245), grid=False); sea = 600
    volcano(p, 720, sea + 40, 170, w=520); water(p, sea, alpha=255)
    K.pill(p, 'HAWAII', (720, 110), bg=(30, 30, 36), scale=pop(t, 0.1))
    K.text(p, 'MAUNA KEA', (720, 300), size=84, fill=WHITE, stroke=8, scale=pop(T, ep.w('mauna', 4)))

# 5: most of it is underwater (the water clears to reveal the base)
def s4(p, t, T):
    K.bg(p, top=(90, 170, 230), bottom=(10, 30, 70), grid=False); sea = 300
    volcano(p, 720, 880, 720, w=1100)
    a = int(255 - 150 * ease_in_out((T - ep.w('hiding', 5)) / 0.8)) if T > ep.w('hiding', 5) else 255
    water(p, sea, alpha=a)
    K.pill(p, 'UNDERWATER', (720, 560), bg=(10, 60, 130), scale=pop(T, ep.w('underwater', 5)))

# 6-7: 4,205 up, 6,000 down
def s5(p, t, T):
    K.bg(p, top=(90, 170, 230), bottom=(10, 30, 70), grid=False); sea = 300
    top = volcano(p, 600, 880, 720, w=1000); water(p, sea, alpha=105); sea_line(p, sea, label=False)
    bracket(p, 1030, sea, top, '4,205 m', color=YELLOW, progress=(T - ep.w('above', 6)) / 0.6, side='left')
    bracket(p, 1030, sea, 880, '6,000 m', color=(255, 140, 90), progress=(T - ep.w('base', 7)) / 0.8, side='left')
    K.pill(p, 'OCEAN FLOOR', (600, 845), bg=(20, 20, 30), scale=pop(T, ep.w('floor', 7)), size=34)

# 8-9: side by side from the same floor
def s6(p, t, T):
    K.bg(p); floor = 860; scale_px = 700 / 10205
    hm = 10205 * scale_px; he = 8849 * scale_px
    everest(p, 790, floor, he, w=260, flag=False)
    top = volcano(p, 470, floor, hm, w=560)
    d = ImageDraw.Draw(p); d.line([(0, floor), (1080, floor)], fill=WHITE, width=4)
    K.text(p, '8,849', (790, floor - he - 40), size=44, fill=WHITE, stroke=6, scale=pop(t, 0.1))
    n = int(10205 * ease_out((T - ep.w('ten', 8)) / 1.2)) if T > ep.w('ten', 8) else 0
    if n: K.text(p, f'{n:,}', (470, top - 40), size=56, fill=YELLOW, stroke=6)
    if T > ep.w('kilometre', 9):
        d.line([(640, top), (900, top)], fill=YELLOW, width=4)
        K.pill(p, '+1.3 KM', (950, top + 70), bg=YELLOW, fg=BLACK, scale=pop(T, ep.w('kilometre', 9)), size=40)

# 10: Everest = highest. 11: but never the tallest
def s7(p, t, T):
    K.stars(p, seed=7); everest(p, 720, 760, 470)
    K.pill(p, 'HIGHEST: YES', (720, 110), bg=GREEN, fg=BLACK, scale=pop(t, 0.1))
    if T > ep.line(11):
        K.stamp(p, 'TALLEST: NO', (720, 430), color=RED, size=110, angle=-8, scale=pop(T, ep.w('never', 11), 0.25))


ep.shot(0.0, 'point', s0); ep.sound(ep.w('not', 0), 'thud')
ep.shot(ep.line(1), 'shrug', s1); ep.sound(ep.line(2), 'pop')
ep.shot(ep.line(3), 'thinking', s2)
ep.shot(ep.line(4), 'excited', s3); ep.sound(ep.w('mauna', 4), 'pop')
ep.shot(ep.line(5), 'shocked', s4)
ep.shot(ep.line(6), 'point', s5); ep.sound(ep.w('above', 6) + 0.6, 'pop'); ep.sound(ep.w('base', 7) + 0.8, 'pop')
ep.shot(ep.line(8), 'excited', s6); ep.sound(ep.w('kilometre', 9), 'ding')
ep.shot(ep.line(10), 'smug', s7); ep.sound(ep.w('never', 11), 'thud')
ep.cli()
