import sys, math
import engine as E
from engine import *
from PIL import Image, ImageDraw
from cta import share_panel, tighten
E.init('columbus'); tighten()

def ship(d, x, y, s, t=0.0):
    bob = 6 * math.sin(t * 3)
    d.polygon([(x - s, y + bob), (x + s, y + bob), (x + 0.75 * s, y + 0.4 * s + bob), (x - 0.75 * s, y + 0.4 * s + bob)], fill=(120, 70, 35), outline=(50, 30, 15))
    d.line([(x, y + bob), (x, y - 1.3 * s + bob)], fill=(60, 40, 20), width=max(3, int(0.08 * s)))
    d.polygon([(x - 0.6 * s, y - 1.15 * s + bob), (x + 0.6 * s, y - 1.15 * s + bob), (x + 0.5 * s, y - 0.2 * s + bob), (x - 0.5 * s, y - 0.2 * s + bob)], fill=(245, 240, 225), outline=(150, 140, 120))
    d.line([(x - 0.15 * s, y - 0.9 * s + bob), (x + 0.15 * s, y - 0.9 * s + bob)], fill=(200, 40, 40), width=max(3, int(0.06 * s)))
    d.line([(x, y - 1.05 * s + bob), (x, y - 0.45 * s + bob)], fill=(200, 40, 40), width=max(3, int(0.06 * s)))

def sA(t, p):  # flat earth myth crossed, round earth
    im = bg((10, 15, 40), (3, 5, 15), grid=False); d = ImageDraw.Draw(im); stars(d, t=t)
    k = ease((t - Wd('people') + 0.1) / 0.5)
    if k < 1:
        L = Image.new('RGBA', (W, PANEL_H), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.ellipse([190, 330, 890, 470], fill=(40, 110, 200), outline=(200, 220, 255), width=5)
        dl.ellipse([380, 360, 700, 430], fill=(70, 160, 90))
        for j in range(8): dl.line([(860 - j * 8, 420), (850 - j * 6, 560 + j * 10)], fill=(120, 180, 255), width=5)
        ship(dl, 780, 380, 55, t)
        L.putalpha(L.split()[3].point(lambda v: int(v * (1 - k)))); im.alpha_composite(L)
        xmark(d, 540, 400, 170, (t - Wd("didn't")) / 0.4, w=26)
    if k > 0:
        earth(im, 540, 400, int(250 * (0.6 + 0.4 * k)) // 10 * 10)
        pill(im, 540, 90, 'PEOPLE ALREADY KNEW', 54, GREEN, k=popk(t, Wd('people')))
    return im

def sB(t, p):  # Eratosthenes shadows
    im = bg((120, 180, 235), (230, 220, 190), grid=False); d = ImageDraw.Draw(im)
    k = popk(t, Wd('thousand'))
    if k > 0: txt(d, (260, 90), '~240 BC', max(10, int(90 * k)), fill=(255, 255, 255), stroke=8)
    # curved earth surface
    d.ellipse([-400, 470, 1480, 1800], fill=(200, 170, 110), outline=(120, 95, 60), width=6)
    d.ellipse([930, 60, 1040, 170], fill=(255, 220, 80))
    for x, ang, name in [(330, -14, 'ALEXANDRIA'), (760, 4, 'SYENE')]:
        L = Image.new('RGBA', (60, 220), (0, 0, 0, 0)); ImageDraw.Draw(L).rectangle([24, 20, 36, 220], fill=(70, 50, 30))
        L = L.rotate(ang, Image.BICUBIC, expand=True); im.alpha_composite(L, (x - L.width // 2, 300))
        txt(d, (x, 560), name, 38, fill=(40, 30, 20))
        for j in range(3): d.line([(990 - j * 30, 150), (x + 40 - j * 20, 300)], fill=(255, 230, 120), width=3)
    sh = ease((t - Wd('shadows')) / 0.5)
    if sh > 0:
        d.polygon([(336, 520), (336 + 130 * sh, 520), (336, 505)], fill=(40, 30, 20, 220))
        pill(im, 330, 250, 'SHADOW', 40, BLACK, k=sh)
        pill(im, 760, 250, 'NO SHADOW', 40, BLACK, k=sh)
    pill(im, 700, 110, 'ERATOSTHENES', 46, (40, 90, 170, 255), k=popk(t, Wd('eratosthenes')))
    if t > Wd('close') - 0.1:
        check(d, 880, 400, 70, (t - Wd('close')) / 0.4, w=20)
    return im

def sC(t, p):  # small vs real earth
    im = bg((10, 15, 40), (3, 5, 15), grid=False); d = ImageDraw.Draw(im); stars(d, t=t)
    earth(im, 330, 420, 200)
    txt(d, (330, 175), 'REAL EARTH', 46, fill=(255, 255, 255), stroke=6)
    ks = ease((t - Wd('smaller')) / 0.5)
    if ks > 0:
        earth(im, 820, 400, max(20, int(140 * ks) // 10 * 10))
        txt(d, (820, 650), "COLUMBUS'S EARTH", 40, fill=YEL, stroke=6)
    ka = ease((t - Wd('asia')) / 0.6)
    if ka > 0:
        for a in range(0, int(140 * ka), 6):
            r = math.radians(200 + a); d.ellipse([820 + 165 * math.cos(r) - 4, 400 + 165 * math.sin(r) - 4, 820 + 165 * math.cos(r) + 4, 400 + 165 * math.sin(r) + 4], fill=(255, 225, 60))
        pill(im, 790, 175, 'ASIA = SHORT SAIL?', 40, RED, k=popk(t, Wd('asia')))
    pill(im, 540, 70, 'HIS REAL MISTAKE', 50, BLACK, k=popk(t, Wd('mistake')))
    return im

def sD(t, p):  # 1828 book
    im = bg((45, 35, 25), (18, 12, 8)); d = ImageDraw.Draw(im)
    k = ease((t - Wd('the', 5) + 0.1) / 0.4)
    L = Image.new('RGBA', (460, 560), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rounded_rectangle([0, 0, 459, 559], 16, fill=(110, 40, 30), outline=(40, 15, 10), width=8)
    dl.rectangle([30, 30, 430, 530], outline=(220, 180, 90), width=4)
    dl.text((230, 120), 'THE LIFE', font=F900(48), fill=(230, 195, 110), anchor='mm')
    dl.text((230, 180), 'AND VOYAGES', font=F900(40), fill=(230, 195, 110), anchor='mm')
    dl.text((230, 240), 'OF COLUMBUS', font=F900(40), fill=(230, 195, 110), anchor='mm')
    dl.text((230, 470), '1828', font=F900(70), fill=(230, 195, 110), anchor='mm')
    scaled(im, L.rotate(-4, Image.BICUBIC, expand=True), 540, 400, 0.4 + 0.6 * k if k > 0 else 0)
    pill(im, 540, 80, 'FLAT EARTH STORY', 54, BLACK, k=popk(t, Wd('flat')))
    stamp(im, 560, 420, 'MADE POPULAR HERE', 66, (230, 40, 40, 255), t - Wd('popular'), rot=-10)
    return im

def sE(t, p):
    return share_panel(t, Wd('send'), bottom='WHO BELIEVED IT')

c = lambda w, n=1: Wd(w, n) - 0.12
SHOTS = [(0, sA, 'shocked'), (c('over'), sB, 'point'), (c("columbus's"), sC, 'thinking'), (c('the', 5), sD, 'skeptic'), (c('send'), sE, 'thumbs')]
E.run(["COLUMBUS DIDN'T", 'PROVE IT ROUND'], SHOTS, sys.argv, accent=(90, 190, 255), pose_cues=[(Wd('people'), 'smug'), (Wd('close'), 'excited'), (Wd('smaller'), 'facepalm'), (Wd('popular'), 'shrug')],
      thuds=[Wd("didn't"), Wd('shadows'), Wd('smaller'), Wd('popular')], pops=[Wd('people'), Wd('thousand'), Wd('eratosthenes'), Wd('asia'), Wd('flat'), Wd('send')], key=4)
