"""The penny from the Empire State Building can't kill. Run: python3 shots.py sheet | video out.mp4"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from engine import *
from PIL import ImageDraw
import math

COPPER = (235, 150, 90)
ep = Episode(Path(__file__).parent, ("A PENNY CAN'T", 'KILL YOU'), accent=COPPER)
K = Kit
BUILD, BUILD2 = (70, 80, 110), (50, 58, 85)
COIN, COIN2 = (200, 120, 60), (160, 90, 42)
IMG = Path(__file__).parent / 'img'


def photo(p, name, t, zoom=0.012):
    f = IMG / f'{name}.png'
    if not f.exists(): return False
    K.image(p, f, (540, 460), 950 * (1 + zoom * t))
    return True


def penny(img, cx, cy, r, angle=0.0, alpha=255):
    """copper coin, squashed by tumble angle"""
    d = ImageDraw.Draw(img)
    ry = max(6, abs(math.cos(angle)) * r)
    d.ellipse([cx - r, cy - ry, cx + r, cy + ry], fill=COIN + (alpha,), outline=COIN2 + (alpha,), width=6)
    if ry > r * 0.5:
        K.text(img, '1¢', (cx, cy), size=int(r * 0.9), fill=COIN2, kind='900')


def building(img, cx, base_y, h, w=240):
    d = ImageDraw.Draw(img); top = base_y - h
    d.rectangle([cx - w / 2, top + h * 0.25, cx + w / 2, base_y], fill=BUILD)
    d.rectangle([cx - w * 0.32, top + h * 0.1, cx + w * 0.32, base_y], fill=BUILD)
    d.rectangle([cx - w * 0.16, top, cx + w * 0.16, base_y], fill=BUILD2)
    d.line([(cx, top), (cx, top - 60)], fill=(200, 210, 230), width=6)
    for yy in range(int(top + h * 0.28), int(base_y - 20), 46):
        for xx in range(int(cx - w / 2 + 16), int(cx + w / 2 - 10), 34):
            d.rectangle([xx, yy, xx + 14, yy + 22], fill=(255, 230, 150, 160))
    return top


# 0: hook
def s0(p, t, T):
    if not photo(p, 'penny_hero', t):
        K.stars(p); building(p, 540, 880, 640); penny(p, 790, 300 + 90 * t, 90)
    K.pill(p, 'THE KILLER PENNY?', (540, 100), bg=(30, 30, 36), scale=pop(t, 0.1))
    K.stamp(p, "CAN'T KILL", (540, 500), color=RED, size=120, angle=-10, scale=pop(T, ep.w('cannot', 0), 0.25))

# 1-2: 443 m vs 2.5 g
def s1(p, t, T):
    if not photo(p, 'building_height', t):
        K.bg(p); top = building(p, 330, 860, 620)
    K.big_number(p, '400+ m', (770, 300), size=84, fill=YELLOW, scale=pop(T, ep.w('four', 1)))
    if T > ep.w('weighs', 2):
        penny(p, 770, 560, 80)
        K.big_number(p, '2.5 g', (770, 700), size=84, fill=COPPER, scale=pop(T, ep.w('grams', 2)))

# 3: tumbles and fights the air
def s2(p, t, T):
    if not photo(p, 'penny_tumble', t): K.bg(p, top=(90, 150, 220), bottom=(140, 190, 240), grid=False)
    d = ImageDraw.Draw(p)
    y = 120 + (T - ep.line(3)) * 230
    for k in range(4):
        yy = y - k * 150
        if 60 < yy < 840:
            xx = 540 + 90 * math.sin(yy / 110)
            penny(p, int(xx), int(yy), 70, angle=yy / 60, alpha=255 if k == 0 else 120)
            for s in (-1, 1): d.arc([xx + s * 110 - 30, yy - 30, xx + s * 110 + 30, yy + 30], 240, 300, fill=(255, 255, 255, 170), width=6)
    K.pill(p, 'IT TUMBLES', (540, 100), bg=(30, 30, 36), scale=pop(T, ep.w('tumbles', 3)))

# 4-5: ~100 km/h terminal velocity
def s3(p, t, T):
    if not photo(p, 'speed', t): K.bg(p)
    K.big_number(p, '~100 km/h', (540, 340), size=110, fill=YELLOW, scale=pop(T, ep.w('hundred', 4)))
    K.bar(p, (190, 480), 700, 40, frac=clamp((T - ep.w('hundred', 4)) / 0.8) * 0.45, color=COPPER)
    K.pill(p, 'TERMINAL VELOCITY: ITS TOP SPEED', (540, 650), bg=(30, 30, 36), size=34, scale=pop(T, ep.w('terminal', 5)))

# 6-7: the physicist test
def s4(p, t, T):
    if not photo(p, 'physicist_test', t):
        K.bg(p, top=(90, 150, 220), bottom=(150, 200, 245), grid=False)
        d = ImageDraw.Draw(p)
        d.ellipse([460, 420, 620, 580], fill=(250, 220, 190))  # head
        d.rectangle([500, 580, 580, 820], fill=(90, 110, 160))
        for k in range(3): penny(p, 505 + k * 40, 160 + k * 70 + (T - ep.line(6)) * 180 % 260, 42, angle=k + T)
    K.pill(p, 'A PHYSICIST TESTED IT', (540, 100), bg=(30, 30, 36), size=38, scale=pop(t, 0.1))
    if T > ep.w('flicked', 7):
        K.text(p, 'FLICK!', (750, 380), size=84, fill=YELLOW, stroke=8, scale=pop(T, ep.w('flicked', 7), 0.2))

# 8: a sting, maybe a bruise
def s5(p, t, T):
    if not photo(p, 'sting', t):
        K.stars(p, seed=3); penny(p, 540, 430, 150)
    K.pill(p, 'A STING.', (540, 660), bg=(30, 30, 36), size=44, scale=pop(T, ep.w('sting', 8)))
    K.pill(p, 'MAYBE A TINY BRUISE.', (540, 750), bg=(30, 30, 36), size=38, scale=pop(T, ep.w('bruise', 8)))

# 9: a bolt or a pen is a different story
def s6(p, t, T):
    if not photo(p, 'bolt_pen', t):
        K.bg(p); d = ImageDraw.Draw(p)
        d.rectangle([300, 320, 360, 560], fill=(170, 175, 185)); d.rectangle([280, 300, 380, 350], fill=(140, 145, 158))
        d.polygon([(720, 300), (760, 300), (745, 560), (735, 560)], fill=(60, 90, 200)); d.polygon([(735, 560), (745, 560), (740, 600)], fill=(30, 30, 40))
    K.pill(p, 'A BOLT OR A PEN?', (540, 120), bg=(30, 30, 36), size=40, scale=pop(T, ep.w('bolt', 9)))
    K.pill(p, 'DIFFERENT STORY', (540, 620), bg=RED, size=42, scale=pop(T, ep.w('different', 9)))

# 10-11: couldn't break your skin
def s7(p, t, T):
    if not photo(p, 'penny_final', t):
        K.stars(p, seed=7); building(p, 320, 870, 560); penny(p, 760, 420, 120)
    K.pill(p, 'THE KILLER PENNY?', (540, 100), bg=(30, 30, 36), size=38, scale=pop(t, 0.1))
    if T > ep.line(11):
        K.stamp(p, "CAN'T BREAK SKIN", (540, 480), color=RED, size=88, angle=-8, scale=pop(T, ep.w('skin', 11), 0.25))


ep.shot(0.0, 'point', s0); ep.sound(ep.w('cannot', 0), 'thud')
ep.shot(ep.line(1), 'shrug', s1); ep.sound(ep.w('grams', 2), 'pop')
ep.shot(ep.line(3), 'thinking', s2); ep.sound(ep.w('tumbles', 3), 'whoosh')
ep.shot(ep.line(4), 'excited', s3); ep.sound(ep.w('hundred', 4), 'pop')
ep.shot(ep.line(6), 'shocked', s4); ep.sound(ep.w('flicked', 7), 'pop')
ep.shot(ep.line(8), 'skeptic', s5)
ep.shot(ep.line(9), 'point', s6); ep.sound(ep.w('different', 9), 'thud')
ep.shot(ep.line(10), 'smug', s7); ep.sound(ep.w('skin', 11), 'ding')

if __name__ == '__main__':
    ep.cli()
