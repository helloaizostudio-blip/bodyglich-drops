import sys, math
import engine3 as X
from engine3 import *
from props import *
X.init('parents2')
O = (20, 16, 24); SK = (245, 210, 180); WH = dict(bgc=(255, 255, 255, 255), fg=(15, 15, 15)); TD = (120, 150, 60)
def el(d, x, y, r, c, w=7): d.ellipse([x-r, y-r, x+r, y+r], fill=c, outline=O, width=w)
def kid(d, x, y, r, shirt=(60, 120, 225), hair=(95, 58, 30), eyes='open', mouth='smile', bun=False):
    if shirt: d.rounded_rectangle([x-1.35*r, y+.95*r, x+1.35*r, y+3.5*r], int(.7*r), fill=shirt, outline=O, width=8)
    if bun: el(d, x, y-1.15*r, .42*r, hair)
    el(d, x, y, r, SK, 8); d.chord([x-1.05*r, y-1.08*r, x+1.05*r, y+.2*r], 180, 360, fill=hair, outline=O, width=7)
    for sg in (-1, 1):
        ex = x+sg*.38*r
        if eyes == 'open': el(d, ex, y+.08*r, .11*r, O, 1)
        elif eyes == 'red':
            el(d, ex, y+.1*r, .24*r, (255, 235, 235), 5); el(d, ex, y+.1*r, .09*r, O, 1)
            for a in (20, 100, 200, 300): d.line([(ex+.11*r*math.cos(a), y+.1*r+.11*r*math.sin(a)), (ex+.21*r*math.cos(a), y+.1*r+.21*r*math.sin(a))], fill=RED, width=5)
        else: d.arc([ex-.18*r, y-.06*r, ex+.18*r, y+.24*r], 10, 170, fill=O, width=8)
    if mouth == 'smile': d.arc([x-.4*r, y+.08*r, x+.4*r, y+.7*r], 20, 160, fill=O, width=9)
    elif mouth == 'open': d.ellipse([x-.26*r, y+.38*r, x+.26*r, y+.86*r], fill=(90, 20, 30), outline=O, width=7)
    else: d.line([(x-.26*r, y+.58*r), (x+.26*r, y+.58*r)], fill=O, width=9)
def toad(d, x, y, s, t, sad=False):
    b = 8*math.sin(t*6)*s
    for sg in (-1, 1): d.ellipse([x+sg*210*s-110*s, y+40*s, x+sg*210*s+110*s, y+210*s], fill=mix(TD, (0, 0, 0), .15), outline=O, width=8); d.rounded_rectangle([x+sg*130*s-60*s, y+175*s, x+sg*130*s+60*s, y+220*s], int(20*s), fill=TD, outline=O, width=7)
    d.ellipse([x-230*s, y-120*s+b, x+230*s, y+210*s], fill=TD, outline=O, width=9); d.ellipse([x-140*s, y+50*s, x+140*s, y+200*s], fill=(225, 225, 160))
    for a, c, r in [(-175, 20, 20), (-130, -50, 24), (-60, -75, 16), (20, -85, 20), (95, -62, 24), (165, 5, 20), (190, 70, 15), (-195, 85, 15)]: el(d, x+a*s, y+c*s+b, r*s, (155, 180, 85), 5)
    for sg in (-1, 1): el(d, x+sg*115*s, y-130*s+b, 64*s, TD, 8); el(d, x+sg*115*s, y-132*s+b, 44*s, (250, 215, 80), 5); d.ellipse([x+sg*115*s-30*s, y-146*s+b, x+sg*115*s+30*s, y-118*s+b], fill=O)
    d.arc([x-120*s, y+(30 if sad else -40)*s+b, x+120*s, y+(110 if sad else 50)*s+b], 200 if sad else 20, 340 if sad else 160, fill=O, width=int(10*s)+1)
def palm(d, x, y, s, n, t):
    for j, (a, l) in enumerate([(-135, 190), (-45, 260), (45, 270), (135, 220)]): d.rounded_rectangle([x+(a-40)*s, y-(l+60)*s, x+(a+40)*s, y+60*s], int(40*s), fill=SK, outline=O, width=8)
    P = [(x-120*s, y+150*s), (x-255*s, y-10*s)]
    for w, c in ((92, O), (76, SK)): d.line(P, fill=c, width=int(w*s)); d.ellipse([P[1][0]-w*s/2, P[1][1]-w*s/2, P[1][0]+w*s/2, P[1][1]+w*s/2], fill=c)
    d.rounded_rectangle([x-178*s, y-40*s, x+178*s, y+250*s], int(70*s), fill=SK, outline=O, width=8); d.rectangle([x-166*s, y-60*s, x+166*s, y+30*s], fill=SK); d.line([(x-120*s, y+150*s), (x-190*s, y+67*s)], fill=SK, width=int(76*s)); d.rounded_rectangle([x-120*s, y+235*s, x+120*s, y+560*s], 20, fill=(60, 120, 225), outline=O, width=8)
    for j, (a, c) in enumerate([(-60, 60), (70, 120), (-135, -130), (45, -200), (110, 20), (-10, 180), (-45, -120), (135, -130)]):
        k = back(min(1, max(0, n*8-j))) if n*8 > j else 0
        if k > 0: el(d, x+a*s, y+c*s, 27*s*k, (215, 120, 105), 5); el(d, x+a*s-7*s, y+c*s-7*s, 8*s*k, (245, 180, 165), 1)
def virus(d, x, y, r, t):
    for j in range(12): a = j*math.pi/6+t*.8; d.line([(x, y), (x+1.35*r*math.cos(a), y+1.35*r*math.sin(a))], fill=O, width=int(r*.14)+2); el(d, x+1.38*r*math.cos(a), y+1.38*r*math.sin(a), .15*r, (225, 60, 110), 5)
    el(d, x, y, r, (240, 90, 140), 9)
    for sg in (-1, 1): el(d, x+sg*.36*r, y-.08*r, .2*r, 'white', 5); el(d, x+sg*.33*r, y-.05*r, .09*r, O, 1); d.line([(x+sg*.62*r, y-.42*r), (x+sg*.16*r, y-.24*r)], fill=O, width=int(r*.1)+2)
    d.arc([x-.4*r, y+.05*r, x+.4*r, y+.65*r], 20, 160, fill=O, width=int(r*.09)+2)
def book(d, x, y, s):
    for sg, c in ((-1, (255, 250, 235)), (1, (245, 238, 215))):
        d.polygon([(x, y-90*s), (x+sg*235*s, y-130*s), (x+sg*235*s, y+110*s), (x, y+150*s)], fill=(200, 60, 60), outline=O); d.polygon([(x, y-95*s), (x+sg*215*s, y-138*s), (x+sg*215*s, y+85*s), (x, y+128*s)], fill=c, outline=O)
        for j in range(5): d.line([(x+sg*30*s, y+(-62+j*36)*s), (x+sg*185*s, y+(-92+j*36)*s)], fill=(140, 140, 150), width=int(8*s))
def burger(d, x, y, s):
    d.chord([x-150*s, y-150*s, x+150*s, y+110*s], 180, 360, fill=(225, 150, 65), outline=O, width=8)
    for a, b in [(-70, -75), (0, -110), (70, -75), (-20, -60)]: d.ellipse([x+(a-12)*s, y+(b-7)*s, x+(a+12)*s, y+(b+7)*s], fill=(255, 240, 200))
    d.rounded_rectangle([x-165*s, y-24*s, x+165*s, y+12*s], 14, fill=(95, 190, 70), outline=O, width=6); d.rounded_rectangle([x-150*s, y+10*s, x+150*s, y+52*s], 16, fill=(110, 60, 35), outline=O, width=6); d.rounded_rectangle([x-150*s, y+50*s, x+150*s, y+110*s], 26, fill=(225, 150, 65), outline=O, width=7)
def water(d, y, t, c=(40, 130, 220)):
    d.polygon([(0, H), (0, y)]+[(x, y+22*math.sin(x/70+t*5)) for x in range(0, W+1, 20)]+[(W, H)], fill=c)
    for j in range(3): d.line([(x, y+110+j*120+14*math.sin(x/60+t*4+j)) for x in range(0, W+1, 20)], fill=mix(c, (255, 255, 255), .3), width=10)
def intro(t, u):
    fr, d = scene((120, 70, 200), t); b = 8*math.sin(t*6); m = int(t*7) % 2
    kid(d, 290, 660+b, 125, (60, 70, 110), (60, 42, 32), mouth='open' if m else 'flat'); kid(d, 790, 660-b, 125, (215, 80, 120), (150, 85, 40), mouth='flat' if m else 'open', bun=True); kid(d, 540, 930, 90, (250, 200, 50), (95, 58, 30), mouth='flat')
    solid(fr, W/2, 1050, 'LIES' if t < Wd('three') - .05 else '3 MORE', 150, RED, t - (Wd('lied') if t < Wd('three') - .05 else Wd('three') - .05)); return fr
def s3(t, u):
    fr, d = scene((250, 175, 60), t); toad(d, 295, 940, .84, t); palm(d, 830, 800, .9, ease((t-Wd('give'))/.9)*1.0, t)
    badge(fr, t, 3, Wd('three', 2)); myth(fr, t, Wd('toads'), Wd('nope')); solid(fr, W/2, 860, 'NOPE', 210, RED, t - Wd('nope')); return fr
def s3b(t, u):
    fr, d = scene((45, 60, 120), t)
    if t < Wd('toads', 2) - .06: virus(d, 540, 820+10*math.sin(t*5), 215, t); pill(fr, W/2, 430, "IT'S A VIRUS", 96, k=popk(t, Wd('warts', 2)))
    else: toad(d, 540, 850, 1.25, t); pill(fr, W/2, 430, 'TOADS: INNOCENT', 86, k=popk(t, Wd('toads', 2)))
    truth(fr, t, Wd('warts', 2)); return fr
def s2(t, u):
    dk = ease((t-Wd('dark')+.15)/.25)*(1 if t < Wd('not') else 0); fr, d = scene(mix((60, 170, 200), (16, 18, 42), dk), t); bad = Wd('ruins') - .05 < t < Wd('not')
    kid(d, 540, 680, 155, (230, 110, 60), eyes='red' if bad else 'open', mouth='open' if bad else 'flat'); book(d, 540, 1030, 1.15)
    badge(fr, t, 2, Wd('two')); myth(fr, t, Wd('reading'), Wd('not')); solid(fr, W/2, 860, 'NOT TRUE', 170, RED, t - Wd('not')); return fr
def s2b(t, u):
    fr, d = scene((70, 80, 170), t); slp = t > Wd('tired') - .15; b = 14*math.sin(t*3)
    kid(d, 500, 720+b, 165, (230, 110, 60), eyes='shut' if slp else 'open', mouth='flat'); book(d, 500, 1070, 1.0)
    if slp: [d.text((740+j*80, 680-j*75+10*math.sin(t*4+j)), 'Z', font=F900(70+j*24), fill='white', anchor='mm', stroke_width=5, stroke_fill=O) for j in range(3)]
    pill(fr, W/2, 430, 'NO LASTING DAMAGE', 78, k=popk(t, Wd('only'))); truth(fr, t, Wd('it', 2)); return fr
def s1(t, u):
    fr, d = scene((255, 150, 90), t); dr = ease((t-Wd('drown')+.35)/.4)*(1 if t < Wd('wrong') else .6); y = 640+190*dr+10*math.sin(t*5)
    if dr > .1:
        for sg in (-1, 1): a = 30*math.sin(t*16+sg); d.line([(540+sg*120, y+190), (540+sg*(215)+a, y-60)], fill=O, width=78); d.line([(540+sg*120, y+190), (540+sg*(215)+a, y-60)], fill=SK, width=60); el(d, 540+sg*215+a, y-70, 46, SK)
    kid(d, 540, y, 140, (230, 70, 90), eyes='open', mouth='open' if dr > .1 else 'smile'); water(d, 1000, t)
    if dr < .1: burger(d, 800, 900+12*math.sin(t*6), 1.05)
    badge(fr, t, 1, Wd('one')); myth(fr, t, Wd('swim'), Wd('wrong')); solid(fr, W/2, 880, 'WRONG', 190, RED, t - Wd('wrong')); return fr
def s1b(t, u):
    fr, d = scene((30, 140, 120), t)
    if t < Wd('they') - .06:
        d.rounded_rectangle([290, 530, 790, 1200], 30, fill=(150, 95, 55), outline=O, width=10); d.rectangle([330, 590, 750, 1160], fill='white', outline=O, width=7); d.rounded_rectangle([440, 495, 640, 585], 20, fill=(180, 185, 195), outline=O, width=8)
        for j in range(4):
            yy = 690+j*120; d.rounded_rectangle([370, yy-32, 434, yy+32], 10, fill=(235, 240, 235), outline=O, width=6); d.line([(470, yy), (710, yy)], fill=(150, 155, 165), width=18)
            if t > Wd('red') + j*.14: d.line([(380, yy), (400, yy+22), (434, yy-30)], fill=(30, 160, 80), width=14, joint='curve')
        pill(fr, W/2, 430, 'RED CROSS REVIEW', 84, k=popk(t, Wd('red')))
    else:
        k = popk(t, Wd('zero')); kid(d, 540, 1010+10*math.sin(t*5), 105, (230, 70, 90)) ; water(d, 1120, t)
        if k > 0: d.text((540, 690), '0', font=F900(max(8, int(400*k))), fill=YEL, anchor='mm', stroke_width=18, stroke_fill=O)
        pill(fr, W/2, 430, 'DROWNINGS FOUND', 84, k=popk(t, Wd('zero')))
    truth(fr, t, Wd('the', 2)); return fr
def fin(t, u):
    fr, d = scene((120, 70, 200), t); pill(fr, W/2, 640, 'SEND THIS TO', 92, k=popk(u, 0)); pill(fr, W/2, 810, 'SOMEONE WHO', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .2)); pill(fr, W/2, 950, 'BELIEVED ONE', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .35)); return fr
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), s3), (c('warts', 2), s3b), (c('number', 2), s2), (c('it', 2), s2b), (c('number', 3), s1), (c('the', 2), s1b), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lied'), Wd('three'), Wd('nope'), Wd('not'), Wd('wrong')],
      pops=[Wd('three', 2), Wd('give'), Wd('virus'), Wd('two'), Wd('ruins'), Wd('tired'), Wd('one'), Wd('drown'), Wd('checked'), Wd('zero'), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=2, cap_kw=dict(hot={'lied', 'nope', 'virus', 'ruins', 'tired', 'drown', 'wrong', 'zero'}, y=1380))
