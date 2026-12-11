"""Example episode: lightning never strikes twice (engine test). Run: python3 shots.py sheet | video renders/x.mp4"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from engine import *
from PIL import ImageDraw

ep = Episode(Path(__file__).parent, ('LIGHTNING STRIKES', 'TWICE? YES.'), accent=YELLOW)
K = Kit

def bolt(img, x, y, s=1.0, color=YELLOW):
    pts = [(0, 0), (60, 0), (30, 90), (80, 90), (-10, 250), (20, 130), (-30, 130)]
    ImageDraw.Draw(img).polygon([(x + px * s, y + py * s) for px, py in pts], fill=color)

def s1(p, t, T):
    K.stars(p); K.pill(p, 'THE SAYING', (540, 90), scale=pop(t, 0.1))
    if int(t * 6) % 5 == 0: bolt(p, 520, 220, 1.6)
    K.text(p, '"NEVER TWICE"', (540, 560), size=80, fill=WHITE, scale=pop(t, 0.4))

def s2(p, t, T):
    K.stars(p); K.stamp(p, 'LIE', (540, 430), color=RED, size=200, scale=pop(t, 0.05, 0.25))

def s3(p, t, T):
    K.stars(p, seed=2); d = ImageDraw.Draw(p)
    d.rectangle([470, 300, 610, 900], fill=(120, 130, 150)); d.rectangle([505, 200, 575, 300], fill=(140, 150, 170))
    d.line([(540, 60), (540, 200)], fill=(160, 170, 190), width=10)
    for k in range(1, 4):
        if t > k * 0.7 and int(t * 8) % 3 == 0: bolt(p, 505, -190, 1.0)
    n = min(20, int(t * 9)); K.big_number(p, n, (830, 330), suffix='x', scale=pop(t, 0.2))
    K.pill(p, 'PER YEAR', (830, 470), scale=pop(T, ep.w('year')))

def s4(p, t, T):
    K.stars(p, seed=4); d = ImageDraw.Draw(p)
    d.rectangle([0, 760, 1080, 900], fill=(40, 70, 50)); d.polygon([(700, 760), (760, 330), (820, 760)], fill=(140, 150, 170))
    for i in range(6): d.line([(760, 330 + i * 70), (760, 330 + i * 70 + 50)], fill=YELLOW, width=6)
    K.pill(p, 'EASIEST PATH DOWN', (540, 110), bg=(40, 40, 46), scale=pop(t, 0.2))

def s5(p, t, T):
    K.stars(p, seed=5); bolt(p, 330, 220, 1.4); bolt(p, 650, 220, 1.4)
    K.stamp(p, 'AGAIN', (600, 540), color=GREEN, angle=6, scale=pop(T, ep.w('again')))

def s6(p, t, T):
    K.stars(p, seed=6); K.text(p, 'NOW YOU', (540, 330), size=110, scale=pop(t, 0.1))
    K.text(p, 'KNOW', (540, 470), size=110, fill=YELLOW, scale=pop(t, 0.35))

ep.shot(0.0, 'point', s1)
ep.shot(ep.line(1), 'facepalm', s2); ep.sound(ep.line(1), 'thud')
ep.shot(ep.line(2), 'excited', s3)
ep.shot(ep.line(3), 'thinking', s4)
ep.shot(ep.line(4), 'smug', s5); ep.sound(ep.w('again'), 'thud')
ep.shot(ep.line(5), 'thumbs', s6)
ep.cli()
