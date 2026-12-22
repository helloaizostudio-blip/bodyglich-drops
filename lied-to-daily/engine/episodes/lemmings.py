import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
from cta import share_panel, tighten
E.init('lemmings'); tighten()

FUR = (205, 140, 70); DFUR = (90, 55, 25)
def lem(d, x, y, s, face=1, rot=0.0, t=0.0, scared=False):
    """lemming centred x,y; size s"""
    L = Image.new('RGBA', (int(3 * s), int(3 * s)), (0, 0, 0, 0)); dl = ImageDraw.Draw(L); cx = cy = 1.5 * s
    for j in (-0.45, 0.35):
        sw = 0.12 * s * math.sin(t * 14 + j * 5)
        dl.ellipse([cx + j * s + sw - 0.18 * s, cy + 0.38 * s, cx + j * s + sw + 0.18 * s, cy + 0.6 * s], fill=DFUR)
    dl.ellipse([cx - 0.85 * s, cy - 0.55 * s, cx + 0.85 * s, cy + 0.55 * s], fill=FUR, outline=DFUR, width=max(2, int(0.06 * s)))
    dl.chord([cx - 0.8 * s, cy - 0.52 * s, cx + 0.8 * s, cy + 0.2 * s], 190, 350, fill=(120, 75, 35))
    hx = cx + 0.62 * s
    dl.ellipse([hx - 0.12 * s, cy - 0.62 * s, hx + 0.12 * s, cy - 0.38 * s], fill=(150, 95, 45), outline=DFUR, width=2)
    dl.ellipse([hx + 0.08 * s, cy - 0.28 * s, hx + 0.26 * s, cy - 0.08 * s], fill='white' if scared else (15, 10, 10))
    if scared: dl.ellipse([hx + 0.13 * s, cy - 0.23 * s, hx + 0.21 * s, cy - 0.13 * s], fill=(15, 10, 10))
    dl.ellipse([cx + 0.78 * s, cy - 0.06 * s, cx + 0.92 * s, cy + 0.08 * s], fill=(60, 30, 30))
    if face < 0: L = L.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: L = L.rotate(rot, Image.BICUBIC)
    d._image.alpha_composite(L, (int(x - 1.5 * s), int(y - 1.5 * s)))

def cliff_scene(water=(40, 110, 190), sky=((120, 180, 230), (200, 225, 240)), sepia=False):
    im = bg(*sky, grid=False); d = ImageDraw.Draw(im)
    d.rectangle([0, 600, W, PANEL_H], fill=water)
    for j in range(10): d.arc([j * 120 - 40, 620 + (j % 2) * 30, j * 120 + 60, 660 + (j % 2) * 30], 200, 340, fill=mix(water, (255, 255, 255), 0.4), width=4)
    d.polygon([(0, 400), (470, 400), (510, 470), (490, PANEL_H), (0, PANEL_H)], fill=(110, 100, 90), outline=(60, 55, 50))
    d.rectangle([0, 380, 470, 410], fill=(90, 150, 70))
    return im, d

def sA(t, p):  # lemming jumping, X
    im, d = cliff_scene(); q = (t * 0.9) % 1.6
    x = 400 + 300 * min(q, 1.0); y = 330 + (0 if q < 0.25 else 700 * (q - 0.25) ** 2)
    lem(d, x, y, 90, rot=-30 * min(1, max(0, q - 0.25) * 3), t=t, scared=True)
    lem(d, 250, 330, 90, t=t); lem(d, 90, 335, 80, t=t + 1)
    xmark(d, 760, 200, 140, (t - Wd("don't")) / 0.4, w=26)
    return im

def sB(t, p):  # Disney faked it
    im = bg((40, 30, 60), (15, 10, 25)); d = ImageDraw.Draw(im)
    # clapperboard
    a = -25 * (1 - ease((t - Wd('faked') + 0.25) / 0.2))
    d.rectangle([330, 230, 750, 520], fill=(30, 30, 30), outline=(240, 240, 240), width=6)
    txt(d, (540, 330), 'NATURE FILM', 52, fill=(240, 240, 240)); txt(d, (540, 430), 'TAKE 1', 46, fill=(200, 200, 200), f=F800)
    L = Image.new('RGBA', (440, 70), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([0, 0, 439, 69], fill=(30, 30, 30), outline=(240, 240, 240), width=5)
    for j in range(6): dl.polygon([(20 + j * 75, 0), (55 + j * 75, 0), (25 + j * 75, 69), (-10 + j * 75, 69)], fill=(240, 240, 240))
    L = L.rotate(a, Image.BICUBIC, expand=True, center=(0, 69))
    im.alpha_composite(L, (330 - (L.width - 440) // 2 if a == 0 else 325, 160 - (L.height - 70)))
    stamp(im, 560, 380, 'FAKED', 130, (230, 40, 40, 255), t - Wd('faked'), rot=-12)
    return im

def sC(t, p):  # 1958 film
    im, d = cliff_scene(water=(70, 110, 140), sky=((190, 170, 130), (225, 205, 165)))
    for j in range(4):
        q = ((t - Wd('leaping') + 0.3) * 0.8 - j * 0.3)
        if q < 0: lem(d, 380 - j * 110, 335, 70, t=t + j)
        else:
            q = q % 1.4; lem(d, 420 + 260 * min(q, 1), 335 + (0 if q < 0.2 else 600 * (q - 0.2) ** 2), 70, rot=-35 * min(1, q * 2), t=t, scared=True)
    # film frame border + sprockets
    d.rectangle([0, 0, W - 1, PANEL_H - 1], outline=(20, 15, 10), width=40)
    for j in range(16): d.rectangle([8, 20 + j * 56, 30, 48 + j * 56], fill=(230, 220, 190)); d.rectangle([W - 30, 20 + j * 56, W - 8, 48 + j * 56], fill=(230, 220, 190))
    k = popk(t, Wd('fifty'))
    if k > 0: txt(d, (800, 130), '1958', max(10, int(120 * k)), fill=(255, 240, 200), stroke=8, sfill=(40, 30, 20))
    pill(im, 760, 260, 'DISNEY NATURE FILM', 42, BLACK, k=popk(t, Wd('disney', 2)))
    return im

def sD(t, p):  # shipped in + pushed
    im, d = cliff_scene()
    k = ease((t - Wd('shipped') + 0.3) / 0.6)
    bx = lerp(-260, 20, k)
    d.rectangle([bx, 230, bx + 200, 390], fill=(170, 120, 70), outline=(90, 60, 30), width=5)
    d.line([(bx, 230), (bx + 200, 390)], fill=(90, 60, 30), width=5); txt(d, (bx + 100, 200), 'LEMMINGS', 40, fill=(255, 255, 255), stroke=5)
    push = ease((t - Wd('pushed')) / 0.6)
    person(d, 270 + 50 * push, 240, 140, shirt=(70, 90, 70))
    d.rectangle([310 + 50 * push, 270, 400 + 60 * push, 286], fill=(120, 90, 50))  # broom
    for j in range(3):
        x0 = 360 + j * 45
        if push < 0.5: lem(d, x0 + 80 * push, 350, 50, t=t + j, scared=True)
        else:
            q = (push - 0.5) * 2 + (t - Wd('pushed') - 0.6) * 0.8
            lem(d, x0 + 40 + 180 * min(q, 1), 350 + 500 * max(0, q) ** 2, 50, rot=-40, t=t, scared=True)
    pill(im, 790, 110, 'SHIPPED IN', 56, BLACK, k=popk(t, Wd('shipped')))
    pill(im, 760, 230, 'PUSHED BY THE CREW', 50, RED, k=popk(t, Wd('pushed')))
    return im

def sE(t, p):  # not the sea, a river
    im = bg((120, 180, 230), (200, 225, 240), grid=False); d = ImageDraw.Draw(im)
    d.rectangle([0, 380, W, PANEL_H], fill=(90, 150, 70))
    d.polygon([(380, 380), (700, 380), (820, PANEL_H), (260, PANEL_H)], fill=(60, 130, 200))
    for j in range(6): d.arc([420 + j * 30, 420 + j * 60, 520 + j * 40, 450 + j * 60], 200, 340, fill=(180, 220, 255), width=4)
    k = popk(t, Wd('sea', 2) - 0.2)
    if k > 0:
        txt(d, (540, 170), 'SEA', max(10, int(130 * k)), fill=(255, 255, 255), stroke=8)
        xmark(d, 540, 170, 120, (t - Wd('sea', 2)) / 0.35, w=22)
    pill(im, 540, 330, 'A RIVER', 70, (40, 120, 230, 255), k=popk(t, Wd('river')))
    return im

def sF(t, p):  # real migration
    im = bg((120, 180, 230), (200, 225, 240), grid=False); d = ImageDraw.Draw(im)
    d.rectangle([0, 300, W, PANEL_H], fill=(110, 160, 80))
    d.rectangle([600, 300, 840, PANEL_H], fill=(60, 130, 200))
    for j in range(7):
        x = (j * 190 + (t - Wd('real')) * 160) % 1400 - 200; y = 400 + (j % 3) * 140
        if 600 < x < 840:
            d.ellipse([x - 70, y - 10, x + 70, y + 36], fill=(90, 160, 225)); lem(d, x, y - 8, 55, t=t + j)
        else: lem(d, x, y, 60, t=t + j)
    pill(im, 330, 90, 'TOO MANY? MIGRATE', 50, BLACK, k=popk(t, Wd('migrate')))
    stamp(im, 640, 220, 'NEVER ON PURPOSE', 70, (40, 160, 90, 255), t - Wd('never'), rot=-8)
    return im

def sG(t, p):
    return share_panel(t, Wd('send'), bottom='WHO BELIEVED IT')

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('disney'), sB, 'facepalm'), (c('in'), sC, 'point'), (c('but'), sD, 'skeptic'),
         (c('it', 2), sE, 'excited'), (c('real'), sF, 'thinking'), (c('send'), sG, 'thumbs')]
E.run(['DISNEY FAKED', 'THE LEMMINGS'], SHOTS, sys.argv, accent=(255, 170, 70), pose_cues=[(Wd('pushed'), 'shocked'), (Wd('never'), 'point')],
      thuds=[Wd("don't"), Wd('faked'), Wd('pushed'), Wd('river')], pops=[Wd('fifty'), Wd('disney', 2), Wd('shipped'), Wd('migrate'), Wd('send')], key=3)
