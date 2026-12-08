"""Vikings never wore horned helmets. Run: python3 shots.py sheet | video renders/vikings.mp4"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from engine import *
from PIL import ImageDraw

GOLD = (255, 200, 90)
ep = Episode(Path(__file__).parent, ('VIKINGS NEVER WORE', 'HORNED HELMETS'), accent=GOLD)
K = Kit
IRON, IRON2 = (150, 150, 165), (110, 110, 128)
HORN = (240, 228, 200)
CURTAIN, CURTAIN2 = (160, 30, 45), (120, 20, 34)
IMG = Path(__file__).parent / 'img'


def photo(p, name, t, zoom=0.012):
    """FLUX panel background with a slow zoom; returns False if the PNG isn't there yet"""
    f = IMG / f'{name}.png'
    if not f.exists(): return False
    K.image(p, f, (540, 460), 950 * (1 + zoom * t))
    return True


def helmet(img, cx, cy, r, horns=False, alpha=255):
    """rounded iron cap, optional horns; r = radius"""
    d = ImageDraw.Draw(img)
    if horns:
        for s in (-1, 1):
            x0 = cx + s * r * 0.9
            d.polygon([(x0, cy - r * 0.1), (x0 + s * r * 0.9, cy - r * 1.5), (x0 + s * r * 0.45, cy + r * 0.15)],
                      fill=HORN + (alpha,))
    d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=IRON + (alpha,))
    d.rectangle([cx - r, cy - 2, cx + r, cy + r * 0.18], fill=IRON2 + (alpha,))
    d.rectangle([cx - r * 0.09, cy, cx + r * 0.09, cy + r * 0.62], fill=IRON2 + (alpha,))  # nose guard
    d.arc([cx - r, cy - r, cx + r, cy + r], 200, 340, fill=IRON2, width=8)


def curtains(img, open_frac=0.0):
    d = ImageDraw.Draw(img); w = img.width
    half = int(w / 2 * (1 - open_frac * 0.7))
    for x0, x1 in ((0, half), (w - half, w)):
        d.rectangle([x0, 0, x1, img.height], fill=CURTAIN)
        for x in range(x0, x1, 70): d.rectangle([x, 0, x + 26, img.height], fill=CURTAIN2)
    d.rectangle([0, 0, w, 70], fill=CURTAIN2)


# 0: hook — the horned helmet everyone pictures, then NOT ever
def s0(p, t, T):
    if not photo(p, 'viking_horned_hero', t):
        K.stars(p); helmet(p, 540, 430, 230, horns=True)
    K.pill(p, 'THE VIKING LOOK?', (540, 100), bg=(30, 30, 36), scale=pop(t, 0.15))
    K.stamp(p, 'NEVER', (560, 470), color=RED, size=150, angle=-10, scale=pop(T, ep.w('never', 0), 0.25))

# 2-3: 200 years of digging, plain iron caps
def s1(p, t, T):
    if not photo(p, 'viking_dig', t): K.bg(p)
    K.pill(p, '200 YEARS OF DIGGING', (540, 100), bg=(30, 30, 36), size=40, scale=pop(t, 0.1))
    t3 = ep.line(3)
    if T > t3:
        if not (IMG / 'viking_dig.png').exists(): helmet(p, 540, 480, 200)
        K.pill(p, 'PLAIN. ROUNDED. IRON.', (540, 700), bg=(20, 20, 30), size=38, scale=pop(T, ep.w('plain', 3)))

# 4: no horns, not a single one
def s2(p, t, T):
    if not photo(p, 'no_horns_lineup', t):
        K.bg(p)
        for i, x in enumerate((220, 540, 860)): helmet(p, x, 480, 130)
    K.stamp(p, 'NO HORNS', (540, 330), color=RED, size=120, angle=-8, scale=pop(T, ep.w('horns', 4), 0.25))
    K.pill(p, 'NOT A SINGLE ONE', (540, 640), bg=(30, 30, 36), size=40, scale=pop(T, ep.w('single', 4)))

# 5: so where did they come from?
def s3(p, t, T):
    if not photo(p, 'plain_iron_helmet', t):
        K.stars(p, seed=4); helmet(p, 540, 460, 210)
    K.text(p, '?', (820, 260), size=200, fill=YELLOW, stroke=10, scale=pop(T, ep.w('from', 5), 0.3))
    K.pill(p, 'WHERE DID THE HORNS COME FROM?', (540, 100), bg=(30, 30, 36), size=34, scale=pop(t, 0.1))

# 6: an opera
def s4(p, t, T):
    if not photo(p, 'opera_stage', t):
        K.bg(p, top=(25, 15, 30), bottom=(10, 6, 14), grid=False); curtains(p, open_frac=ease_out(t / 0.8))
    K.text(p, 'AN OPERA', (540, 440), size=110, fill=GOLD, stroke=10, scale=pop(T, ep.w('opera', 6), 0.2))

# 7-8: 1870s, a German costume designer, Wagner
def s5(p, t, T):
    if not photo(p, 'costume_designer', t): K.bg(p, top=(40, 30, 24), bottom=(20, 14, 10), grid=False)
    K.big_number(p, '1870s', (540, 180), size=110, fill=GOLD, scale=pop(T, ep.w('eighteen', 7)))
    K.pill(p, 'COSTUME DESIGNER', (540, 300), bg=(30, 30, 36), size=38, scale=pop(T, ep.w('designer', 7)))
    if T > ep.w('wagner', 8):
        if not (IMG / 'costume_designer.png').exists(): helmet(p, 540, 560, 150, horns=True)
        K.pill(p, 'A WAGNER OPERA', (540, 640), bg=CURTAIN, size=38, scale=pop(T, ep.w('wagner', 8)))

# 9: the look just stuck
def s6(p, t, T):
    if not photo(p, 'opera_viking_costume', t):
        K.bg(p, top=(25, 15, 30), bottom=(10, 6, 14), grid=False); curtains(p, open_frac=1.0); helmet(p, 540, 450, 190, horns=True)
    K.pill(p, 'THE LOOK JUST STUCK', (540, 110), bg=(30, 30, 36), size=40, scale=pop(T, ep.w('stuck', 9), 0.15))

# 10-11: it's a costume, from a show
def s7(p, t, T):
    if not photo(p, 'costume_reveal', t):
        K.stars(p, seed=7); helmet(p, 540, 430, 210, horns=True)
        d = ImageDraw.Draw(p); d.line([(700, 540), (800, 640)], fill=(230, 220, 200), width=5)
        K.pill(p, '$', (820, 670), bg=(250, 245, 230), fg=BLACK, size=40)
    K.pill(p, 'THAT VIKING IMAGE?', (540, 100), bg=(30, 30, 36), size=38, scale=pop(t, 0.1))
    if T > ep.line(11):
        K.stamp(p, 'A COSTUME', (540, 460), color=RED, size=120, angle=-8, scale=pop(T, ep.w('costume', 11), 0.25))


ep.shot(0.0, 'point', s0); ep.sound(ep.w('never', 0), 'thud')
ep.shot(ep.line(2), 'thinking', s1); ep.sound(ep.w('plain', 3), 'pop')
ep.shot(ep.line(4), 'shrug', s2); ep.sound(ep.w('horns', 4), 'thud')
ep.shot(ep.line(5), 'skeptic', s3); ep.sound(ep.w('from', 5), 'pop')
ep.shot(ep.line(6), 'shocked', s4); ep.sound(ep.w('opera', 6), 'ding')
ep.shot(ep.line(7), 'excited', s5); ep.sound(ep.w('wagner', 8), 'pop')
ep.shot(ep.line(9), 'smug', s6)
ep.shot(ep.line(10), 'facepalm', s7); ep.sound(ep.w('costume', 11), 'thud')

if __name__ == '__main__':
    ep.cli()
