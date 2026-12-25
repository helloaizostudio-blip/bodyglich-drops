import sys, math
import engine3 as X
from engine3 import *
from props import *
X.init('xmas1')
O = (20, 16, 24); SK = (245, 210, 180); CR = (200, 30, 45)
WH = dict(bgc=(255, 255, 255, 255), fg=(15, 15, 15))
def el(d, x, y, r, c, w=6): d.ellipse([x-r, y-r, x+r, y+r], fill=c, outline=O, width=w)
def snow(d, t):
    for j in range(40):
        x = (j*137 + 40*math.sin(t+j)) % W; y = (j*211 + t*(120 + j % 5*30)) % H; r = 5 + j % 4*2
        d.ellipse([x-r, y-r, x+r, y+r], fill=(255, 255, 255, 255))
def santa(d, x, y, s=1.0, suit=CR, mood='smile'):
    P = lambda *p: [(x+a*s, y+b*s) for a, b in p]
    d.rounded_rectangle([x-230*s, y+90*s, x+230*s, y+480*s], int(150*s), fill=suit, outline=O, width=8)
    d.rectangle([x-228*s, y+300*s, x+228*s, y+355*s], fill=(30, 25, 30)); d.rectangle([x-45*s, y+290*s, x+45*s, y+365*s], fill=YEL, outline=O, width=6)
    el(d, x, y, 130*s, SK)
    for a in range(0, 181, 20): el(d, x+125*s*math.cos(math.radians(a)), y+40*s+125*s*math.sin(math.radians(a)), 48*s, (250, 250, 250), 4)
    d.ellipse([x-110*s, y+30*s, x+110*s, y+175*s], fill=(250, 250, 250))
    for sg in (-1, 1): d.ellipse([x+sg*45*s-12*s, y-35*s, x+sg*45*s+12*s, y-5*s], fill=O); d.ellipse([x+sg*38*s-42*s, y+32*s, x+sg*38*s+42*s, y+70*s], fill=(255, 255, 255), outline=(200, 200, 205), width=4)
    el(d, x, y+18*s, 22*s, (240, 130, 120), 4)
    d.polygon(P((-125, -70), (125, -70), (40, -290), (190, -200)), fill=suit, outline=O); d.polygon(P((-125, -70), (125, -70), (70, -270)), fill=suit)
    d.rounded_rectangle([x-150*s, y-110*s, x+150*s, y-50*s], int(28*s), fill=(250, 250, 250), outline=O, width=6); el(d, x+190*s, y-195*s, 38*s, (250, 250, 250))
def bottle(d, x, y, s=1.0):
    d.rounded_rectangle([x-35*s, y-330*s, x+35*s, y-120*s], int(14*s), fill=(90, 45, 25), outline=O, width=7)
    d.rounded_rectangle([x-85*s, y-170*s, x+85*s, y+170*s], int(55*s), fill=(90, 45, 25), outline=O, width=7)
    d.rectangle([x-82*s, y-50*s, x+82*s, y+60*s], fill=CR); d.text((x, y+5*s), 'COLA', font=F900(int(50*s)), fill='white', anchor='mm'); d.rectangle([x-45*s, y-355*s, x+45*s, y-320*s], fill=(200, 200, 205), outline=O, width=5)
def poinsettia(d, x, y, s, t):
    d.polygon([(x-130*s, y+330*s), (x+130*s, y+330*s), (x+95*s, y+540*s), (x-95*s, y+540*s)], fill=(200, 110, 60), outline=O); d.rectangle([x-150*s, y+290*s, x+150*s, y+345*s], fill=(220, 130, 75), outline=O, width=6)
    d.line([(x, y), (x, y+300*s)], fill=(40, 120, 60), width=int(26*s))
    for n, r, w, c, off in [(7, 330, 85, (40, 130, 65), .2), (8, 270, 80, (215, 30, 50), 0), (7, 180, 62, (240, 60, 75), .4)]:
        for j in range(n):
            a = 2*math.pi*j/n + off + .04*math.sin(t*3); ux, uy = math.cos(a), math.sin(a)
            d.polygon([(x, y), (x+ux*r*.5*s-uy*w*s, y+uy*r*.5*s+ux*w*s), (x+ux*r*s, y+uy*r*s), (x+ux*r*.5*s+uy*w*s, y+uy*r*.5*s-ux*w*s)], fill=c, outline=O)
    for a in range(0, 360, 60): el(d, x+28*s*math.cos(math.radians(a)), y+28*s*math.sin(math.radians(a)), 17*s, YEL, 4)
def king(d, x, y, c, s=1.0):
    d.polygon([(x-75*s, y+80*s), (x+75*s, y+80*s), (x+140*s, y+430*s), (x-140*s, y+430*s)], fill=c, outline=O); el(d, x, y, 82*s, (205, 155, 110))
    d.chord([x-72*s, y-20*s, x+72*s, y+130*s], 0, 180, fill=(70, 45, 35))
    for sg in (-1, 1): d.ellipse([x+sg*30*s-8*s, y-22*s, x+sg*30*s+8*s, y-2*s], fill=O)
    d.polygon([(x+a*s, y+b*s) for a, b in [(-75, -55), (-85, -150), (-38, -100), (0, -165), (38, -100), (85, -150), (75, -55)]], fill=YEL, outline=O)
def gift(d, x, y, s, c):
    d.rectangle([x-105*s, y-85*s, x+105*s, y+100*s], fill=c, outline=O, width=7); d.rectangle([x-120*s, y-125*s, x+120*s, y-75*s], fill=c, outline=O, width=7); d.rectangle([x-20*s, y-125*s, x+20*s, y+100*s], fill=YEL)
    for sg in (-1, 1): d.ellipse([x+sg*45*s-45*s, y-185*s, x+sg*45*s+45*s, y-120*s], outline=YEL, width=int(16*s))
def star(d, x, y, r, c=YEL): d.polygon([(x+(r if j % 2 == 0 else r*.42)*math.sin(j*math.pi/5), y-(r if j % 2 == 0 else r*.42)*math.cos(j*math.pi/5)) for j in range(10)], fill=c, outline=O)
def intro(t, u):
    fr, d = scene((20, 110, 65), t); snow(d, t)
    for j, w in enumerate((330, 260, 180)): yy = 1130 - j*200; d.polygon([(W/2-w, yy), (W/2+w, yy), (W/2, yy-330)], fill=(30, 150, 80), outline=O)
    d.rectangle([W/2-45, 1130, W/2+45, 1220], fill=(110, 65, 35), outline=O, width=6); star(d, W/2, 400, 85*(1+.08*math.sin(t*8)))
    for j, (x, y) in enumerate([(400, 1060), (560, 1000), (690, 1070), (470, 840), (620, 800), (540, 630)]): el(d, x, y, 28, [CR, YEL, (60, 130, 230)][j % 3], 5)
    solid(fr, W/2, 850, '3 LIES', 160, RED, t - Wd('lies') + .1); return fr
def s3(t, u):
    fr, d = scene((55, 130, 220), t); snow(d, t); santa(d, 390, 690 + 8*math.sin(t*5), 1.0); q = back((t - Wd('coca') + .1)/.35) if t > Wd('coca') - .1 else 0
    if q > 0: bottle(d, lerp(1300, 860, q), 990, 1.0)
    badge(fr, t, 3, Wd('three', 2)); myth(fr, t, Wd('coca'), Wd('nope')); solid(fr, W/2, 860, 'NOPE', 210, RED, t - Wd('nope')); return fr
def s3b(t, u):
    fr, d = scene((230, 160, 60), t)
    d.rectangle([230, 520, 850, 1220], fill=(120, 75, 35), outline=O, width=10); d.rectangle([270, 560, 810, 1180], fill=(245, 230, 195), outline=O, width=6)
    santa(d, 530, 830, .68); pill(fr, W/2, 430, '1800s SANTA: RED', 80, k=popk(t, Wd('red', 2))); pill(fr, W/2, 1130, 'COLA ADS: 1930s', 70, bgc=RED+(255,), k=popk(t, Wd('decades'))); truth(fr, t, Wd('santa', 2)); return fr
def skull(d, x, y, s):
    el(d, x, y, 120*s, (250, 250, 250), 8); d.rounded_rectangle([x-65*s, y+70*s, x+65*s, y+165*s], 16, fill=(250, 250, 250), outline=O, width=8)
    for sg in (-1, 1): el(d, x+sg*46*s, y+5*s, 32*s, O, 1); d.line([(x+sg*22*s, y+100*s), (x+sg*22*s, y+160*s)], fill=O, width=8)
def s2(t, u):
    fr, d = scene((45, 45, 75), t); poinsettia(d, 540, 710, 1.0, t); k = popk(t, Wd('deadly'))
    if k > .05 and t < Wd('not'): skull(d, 540, 680, 1.25*k)
    badge(fr, t, 2, Wd('two')); myth(fr, t, Wd('poinsettia'), Wd('not')); solid(fr, W/2, 860, 'NOT TRUE', 170, RED, t - Wd('not')); return fr
def s2b(t, u):
    fr, d = scene((20, 150, 130), t); sick = ease((t - Wd('upset') + .1)/.4) * (1 - ease((t - Wd("won't") + .1)/.3)); b = 8*math.sin(t*20)*sick; c = mix(SK, (140, 205, 100), sick); x = 540 + b; y = 760
    d.rounded_rectangle([x-190, y+190, x+190, y+440], 90, fill=(60, 110, 220), outline=O, width=8); el(d, x, y, 210, c, 9); d.chord([x-215, y-225, x+215, y+70], 180, 360, fill=(110, 65, 35), outline=O, width=8)
    for sg in (-1, 1): el(d, x+sg*80, y+10, 20, O, 1)
    if sick > .5: d.arc([x-80, y+80, x+80, y+180], 200, 340, fill=O, width=12)
    else: d.arc([x-90, y+10, x+90, y+140], 20, 160, fill=O, width=12)
    pill(fr, W/2, 430, 'MAYBE A TUMMY ACHE', 72, k=popk(t, Wd('upset'))); pill(fr, W/2, 1150, "WON'T KILL YOU", 84, k=popk(t, Wd("won't")), **WH); truth(fr, t, Wd('eating')); return fr
KC = [(200, 50, 70), (60, 100, 210), (120, 60, 170), (40, 150, 100), (220, 130, 40), (60, 160, 190)]
def night(t):
    fr, d = scene((30, 35, 95), t)
    for j in range(30): x, y = (j*197) % W, (j*131) % 900; r = 3+2*math.sin(t*4+j); d.ellipse([x-r, y-r, x+r, y+r], fill='white')
    return fr, d
def s1(t, u):
    fr, d = night(t); star(d, 540, 420, 95*(1+.07*math.sin(t*7)))
    for j in range(3):
        q = back((t - Wd('three', 3) + .1 - j*.12)/.3) if t > Wd('three', 3) - .1 + j*.12 else 0
        if q > 0: king(d, 220 + j*320, lerp(1500, 740, q) + 6*math.sin(t*5+j), KC[j])
    badge(fr, t, 1, Wd('one', 2)); myth(fr, t, Wd('three', 3), Wd('read')); solid(fr, W/2, 860, 'READ IT AGAIN', 116, RED, t - Wd('read')); return fr
def s1b(t, u):
    fr, d = night(t)
    if t < Wd('it', 3) - .06:
        for j, (x, y) in enumerate([(180, 620), (420, 590), (660, 590), (900, 620), (300, 850), (780, 850)]):
            if t > Wd('the') - .1 + j*.13: king(d, x, y, KC[j], .72)
        k = popk(t, Wd('how')); 
        if k > 0: d.text((540, 930), '?', font=F900(max(8, int(420*k))), fill=YEL, anchor='mm', stroke_width=16, stroke_fill=O)
        pill(fr, W/2, 430, 'NUMBER NEVER GIVEN', 72, k=popk(t, Wd('never')))
    else:
        for j, (n, c) in enumerate([('GOLD', (215, 160, 30)), ('FRANKINCENSE', (190, 70, 80)), ('MYRRH', (70, 150, 110))]):
            q = popk(t, Wd('it', 3) - .06 + j*.2); x, y = [(540, 580), (300, 960), (780, 960)][j]
            if q > .05: gift(d, x, y, 1.0*q, c); pill(fr, x, y + 150, n, 46 if j == 1 else 56, k=q)
    truth(fr, t, Wd('the')); return fr
def fin(t, u):
    fr, d = scene((190, 35, 50), t); snow(d, t); pill(fr, W/2, 640, 'SEND THIS TO', 92, k=popk(u, 0)); pill(fr, W/2, 810, 'SOMEONE WHO', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .2)); pill(fr, W/2, 950, 'BELIEVED ONE', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .35)); return fr
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), s3), (c('santa', 2), s3b), (c('number', 2), s2), (c('eating'), s2b), (c('number', 3), s1), (c('the'), s1b), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lies'), Wd('nope'), Wd('not'), Wd('read')],
      pops=[Wd('three', 2), Wd('coca'), Wd('red', 2), Wd('decades'), Wd('two'), Wd('upset'), Wd("won't"), Wd('one', 2), Wd('never'), Wd('gifts'), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=0, cap_kw=dict(hot={'nope', 'red', 'deadly', 'never', 'lies', 'gifts'}, y=1380))
