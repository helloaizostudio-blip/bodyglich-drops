import sys, math
import engine3 as X
from engine3 import *
from props import *
X.init('animal1')
O = (20, 16, 24); SK = (245, 210, 180); WH = dict(bgc=(255, 255, 255, 255), fg=(15, 15, 15)); GR = (95, 170, 85)
def el(d, x, y, r, c, w=7): d.ellipse([x-r, y-r, x+r, y+r], fill=c, outline=O, width=w)
def quill(d, x, y, a, l):
    ux, uy = math.cos(a), math.sin(a); d.polygon([(x-uy*9, y+ux*9), (x+uy*9, y-ux*9), (x+ux*l, y+uy*l)], fill=(245, 235, 210), outline=O); d.line([(x+ux*l*.72, y+uy*l*.72), (x+ux*l, y+uy*l)], fill=O, width=7)
def porc(d, x, y, s, t, mood='flat'):
    for ring, l in ((0, 210), (1, 170)):
        for j in range(17): a = math.radians(178+j*10.5+ring*5) + .03*math.sin(t*9+j); quill(d, x+30*s+150*s*math.cos(a), y+110*s*math.sin(a), a, l*s)
    for a in (-90, 40, 150): d.rounded_rectangle([x+(a-32)*s, y+80*s, x+(a+32)*s, y+190*s], int(20*s), fill=(85, 60, 45), outline=O, width=6)
    d.ellipse([x-190*s, y-120*s, x+230*s, y+145*s], fill=(110, 78, 58), outline=O, width=8); el(d, x-190*s, y+30*s, 100*s, (150, 112, 85), 8); el(d, x-285*s, y+45*s, 24*s, O, 1)
    el(d, x-215*s, y+0*s, 19*s, 'white', 4); el(d, x-219*s, y+2*s, 9*s, O, 1); el(d, x-130*s, y-52*s, 32*s, (150, 112, 85), 6)
    d.arc([x-275*s, y+35*s, x-195*s, y+95*s], 20, 140, fill=O, width=7)
def hand(d, x, y, s=1.0):
    d.rounded_rectangle([x, y-55*s, x+700, y+65*s], int(40*s), fill=SK, outline=O, width=8); d.rounded_rectangle([x-150*s, y-45*s, x+60*s, y+5*s], int(25*s), fill=SK, outline=O, width=8); d.rectangle([x+8, y-38*s, x+70*s, y], fill=SK); d.rectangle([x+230*s, y-75*s, x+720, y+85*s], fill=(60, 120, 225), outline=O, width=8)
def chick(d, x, y, s, t, open_=True, mood=''):
    el(d, x, y, 105*s, (250, 215, 80), 8)
    for a in (-25, 0, 25): d.line([(x, y-100*s), (x+a*s, y-150*s)], fill=O, width=8)
    for sg in (-1, 1): el(d, x+sg*42*s, y-18*s, 13*s, O, 1)
    if mood == 'sad': [d.line([(x+sg*62*s, y-42*s), (x+sg*25*s, y-58*s)], fill=O, width=8) for sg in (-1, 1)]
    k = (.5+.5*math.sin(t*12))*30*s if open_ else 0; d.polygon([(x-32*s, y+22*s), (x+32*s, y+22*s), (x, y+5*s-k)], fill=(245, 140, 40), outline=O); d.polygon([(x-32*s, y+24*s), (x+32*s, y+24*s), (x, y+58*s+k*.4)], fill=(245, 140, 40), outline=O)
def nest(d, x, y):
    d.chord([x-240, y-160, x+240, y+190], 0, 180, fill=(140, 95, 50), outline=O, width=8)
    for j in range(13): a = -225+j*36; d.line([(x+a, y+12+(j % 3)*14), (x+a*.72+(24 if j % 2 else -24), y+100+(j % 4)*12)], fill=(100, 65, 30), width=8)
def bird(d, x, y, s, t, f=1, flap=True):
    P = lambda *p: [(x+f*a*s, y+b*s) for a, b in p]
    d.polygon(P((-120, 10), (-260, -40), (-250, 50)), fill=(45, 100, 185), outline=O); d.ellipse([x-150*s, y-90*s, x+150*s, y+100*s], fill=(70, 140, 225), outline=O, width=8); el(d, x+f*140*s, y-80*s, 80*s, (70, 140, 225), 8)
    d.polygon(P((210, -95), (290, -68), (208, -48)), fill=(245, 160, 40), outline=O); el(d, x+f*165*s, y-98*s, 15*s, O, 1)
    w = -170*math.sin(t*16) if flap else 60; d.polygon(P((-70, -20), (70, -20), (-40, w-20)), fill=(45, 100, 185), outline=O)
def wolf(d, x, y, s, c, f=1, mood='', body=True):
    lt = mix(c, (255, 255, 255), .55)
    if body: d.rounded_rectangle([x-115*s, y+70*s, x+115*s, y+360*s], int(70*s), fill=c, outline=O, width=8); d.ellipse([x-60*s, y+130*s, x+60*s, y+330*s], fill=lt)
    for sg in (-1, 1): d.polygon([(x+sg*40*s, y-85*s), (x+sg*150*s, y-215*s), (x+sg*135*s, y-20*s)], fill=c, outline=O); d.polygon([(x+sg*75*s, y-90*s), (x+sg*132*s, y-170*s), (x+sg*118*s, y-50*s)], fill=(235, 170, 175))
    d.polygon([(x-150*s, y-10*s), (x-95*s, y-110*s), (x+95*s, y-110*s), (x+150*s, y-10*s), (x+70*s, y+105*s), (x, y+145*s), (x-70*s, y+105*s)], fill=c, outline=O); d.polygon([(x-75*s, y+45*s), (x+75*s, y+45*s), (x+50*s, y+105*s), (x, y+138*s), (x-50*s, y+105*s)], fill=lt); el(d, x, y+58*s, 24*s, O, 1)
    for sg in (-1, 1):
        el(d, x+sg*58*s, y-12*s, 18*s, YEL if mood == 'angry' else 'white', 4); el(d, x+sg*58*s, y-10*s, 9*s, O, 1)
        if mood == 'angry': d.line([(x+sg*95*s, y-58*s), (x+sg*28*s, y-30*s)], fill=O, width=int(13*s))
    if mood == 'angry': d.polygon([(x-42*s, y+92*s), (x+42*s, y+92*s), (x+28*s, y+112*s), (x+14*s, y+94*s), (x, y+114*s), (x-14*s, y+94*s), (x-28*s, y+112*s)], fill='white', outline=O)
    else: d.arc([x-38*s, y+68*s, x+38*s, y+112*s], 20, 160, fill=O, width=int(8*s)+1)
def intro(t, u):
    fr, d = scene((235, 125, 35), t); b = 10*math.sin(t*6); el(d, 540, 900+b, 175, (110, 65, 35), 10)
    for a, y, r in [(-235, 690, 88), (-82, 580, 98), (82, 580, 98), (235, 690, 88)]: el(d, 540+a, y+b, r, (110, 65, 35), 10)
    solid(fr, W/2, 920, '3 LIES', 150, RED, t - Wd('lies') + .1); return fr
def s3(t, u):
    fr, d = scene((90, 180, 225), t); d.rectangle([0, 1130, W, H], fill=GR); porc(d, 660, 950, 1.05, t)
    if Wd('shoot') - .1 < t < Wd('nope'):
        for j in range(6): v = ((t-Wd('shoot')+.1)*1.7 - j*.16) % 1.0; a = math.radians(192+j*13); quill(d, 560+math.cos(a)*(170+650*v), 850+math.sin(a)*(170+650*v), a, 130)
    badge(fr, t, 3, Wd('three', 2)); myth(fr, t, Wd('porcupines'), Wd('nope')); solid(fr, W/2, 860, 'NOPE', 210, RED, t - Wd('nope')); return fr
def s3b(t, u):
    fr, d = scene((90, 180, 225), t); d.rectangle([0, 1130, W, H], fill=GR); porc(d, 370, 950, .95, t); q = ease((t-Wd('come')+.1)/.6); back_ = ease((t-Wd('touch')-.15)/.2); x = lerp(1050, 735, q)+130*back_; hand(d, x, 800)
    if back_ > 0:
        for j in range(5): quill(d, x-110+j*42, 790+(j % 2)*18, math.radians(175+j*13), 105)
    if t > Wd('touch') + .15: pill(fr, 850, 640, 'OUCH!', 80, bgc=(255, 255, 255, 255), fg=(200, 30, 30), k=popk(t, Wd('touch') + .15), rot=8)
    pill(fr, W/2, 430, 'ONLY WHEN TOUCHED', 78, k=popk(t, Wd('come'))); truth(fr, t, Wd('they')); return fr
def s2(t, u):
    fr, d = scene((130, 85, 185), t); sad = t > Wd('abandons') - .1; chick(d, 420, 850, 1.0, t, not sad, 'sad' if sad else ''); nest(d, 420, 940); q = ease((t-Wd('touch', 2)+.15)/.35)*(1-ease((t-Wd('mom'))/.3))
    if q > .02: hand(d, lerp(1250, 660, q), 850)
    v = ease((t-Wd('abandons')+.1)/.8); 
    if t > Wd('mom') - .2: bird(d, lerp(800, 1330, v), lerp(620, 420, v), .8, t, f=1)
    badge(fr, t, 2, Wd('two')); myth(fr, t, Wd('touch', 2), Wd('not')); solid(fr, W/2, 860, 'NOT TRUE', 170, RED, t - Wd('not')); return fr
def s2b(t, u):
    fr, d = scene((40, 150, 145), t); q = ease(u/.7); chick(d, 400, 900, 1.0, t); nest(d, 400, 990); bird(d, lerp(1300, 790, q), lerp(480, 780, q)+8*math.sin(t*5), .95, t, f=-1, flap=q < 1)
    k = popk(t, Wd('give'))
    if k > .05: x, y, r = 470, 590, 58*k*(1+.08*math.sin(t*8)); [el(d, x+sg*r*.62, y, r*.72, RED, 1) for sg in (-1, 1)]; d.polygon([(x-r*1.28, y+r*.22), (x+r*1.28, y+r*.22), (x, y+r*1.75)], fill=RED)
    pill(fr, W/2, 430, 'SHE COMES BACK', 88, k=popk(t, Wd('give'))); truth(fr, t, Wd('she')); return fr
def s1(t, u):
    fr, d = scene((35, 45, 85), t); el(d, 540, 480, 105, (250, 245, 210), 1); f = t > Wd('fight') - .1; l = 45*abs(math.sin(t*9)) if f else 0
    wolf(d, 290+l, 830, 1.15, (120, 128, 145), mood='angry'); wolf(d, 790-l, 830, 1.15, (85, 80, 90), mood='angry')
    if f and t < Wd('wrong'): r = 75+30*math.sin(t*20); d.polygon([(540+(r if j % 2 else r*.5)*math.cos(j*math.pi/8), 880+(r if j % 2 else r*.5)*math.sin(j*math.pi/8)) for j in range(16)], fill=YEL, outline=O)
    badge(fr, t, 1, Wd('one')); myth(fr, t, Wd('alpha'), Wd('wrong')); solid(fr, W/2, 880, 'WRONG', 190, RED, t - Wd('wrong')); return fr
def s1b(t, u):
    fr, d = scene((60, 140, 90), t); wolf(d, 290, 730+6*math.sin(t*4), 1.05, (120, 128, 145)); wolf(d, 790, 730+6*math.sin(t*4+1), 1.05, (165, 130, 100))
    for j, x in enumerate((370, 540, 710)):
        if t > Wd('leaders') - .3 + j*.12: wolf(d, x, 1030-abs(math.sin(t*6+j))*18, .5, [(120, 128, 145), (150, 135, 125), (165, 130, 100)][j])
    pill(fr, 290, 470, 'DAD', 84, k=popk(t, Wd('dad'))); pill(fr, 790, 470, 'MOM', 84, k=popk(t, Wd('mom', 2)), **WH); truth(fr, t, Wd('in')); return fr
def fin(t, u):
    fr, d = scene((235, 125, 35), t); pill(fr, W/2, 640, 'SEND THIS TO', 92, k=popk(u, 0)); pill(fr, W/2, 810, 'SOMEONE WHO', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .2)); pill(fr, W/2, 950, 'BELIEVED ONE', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .35)); return fr
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), s3), (c('they'), s3b), (c('number', 2), s2), (c('she'), s2b), (c('number', 3), s1), (c('in'), s1b), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lies'), Wd('nope'), Wd('not'), Wd('wrong')],
      pops=[Wd('three', 2), Wd('shoot'), Wd('touch'), Wd('two'), Wd('abandons'), Wd('give'), Wd('one'), Wd('fight'), Wd('mom', 2), Wd('dad'), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=0, cap_kw=dict(hot={'nope', 'shoot', 'abandons', 'wrong', 'mom', 'dad', 'lies'}, y=1380))
