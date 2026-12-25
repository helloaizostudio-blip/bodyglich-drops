import sys, math
import engine3 as X
from engine3 import *
from props import *
import engine as E
X.init('movie1')
O = (20, 16, 24); SK = (245, 210, 180); WH = dict(bgc=(255, 255, 255, 255), fg=(15, 15, 15))
def el(d, x, y, r, c, w=7): d.ellipse([x-r, y-r, x+r, y+r], fill=c, outline=O, width=w)
def head(d, x, y, r, mood):
    el(d, x, y, r, SK, 8); d.chord([x-r-4, y-r-8, x+r+4, y+r*.35], 180, 360, fill=(90, 55, 30), outline=O, width=7)
    if mood == 'out':
        for sg in (-1, 1): d.arc([x+sg*.38*r-.18*r, y-.08*r, x+sg*.38*r+.18*r, y+.22*r], 10, 170, fill=O, width=8)
        d.line([(x-.22*r, y+.52*r), (x+.22*r, y+.52*r)], fill=O, width=8); return
    for sg in (-1, 1): el(d, x+sg*.38*r, y+.08*r, .11*r, O, 1)
    if mood == 'scared': d.ellipse([x-.22*r, y+.35*r, x+.22*r, y+.78*r], fill=(90, 20, 30), outline=O, width=6)
    else: d.arc([x-.42*r, y+.0*r, x+.42*r, y+.68*r], 20, 160, fill=O, width=10)
def man(d, x, y, t, mood, wave=0):
    """x,y = head centre"""
    for sg in (-1, 1):
        a = math.sin(t*9+sg)*30*wave; up = -170 if wave else 210
        d.line([(x+sg*110, y+190), (x+sg*230+a, y+190+up*.45), (x+sg*250+a, y+190+up)], fill=O, width=62, joint='curve'); d.line([(x+sg*110, y+190), (x+sg*230+a, y+190+up*.45), (x+sg*250+a, y+190+up)], fill=(60, 120, 225), width=46, joint='curve'); el(d, x+sg*250+a, y+190+up, 36, SK)
    d.rounded_rectangle([x-130, y+115, x+130, y+470], 60, fill=(60, 120, 225), outline=O, width=8); d.rounded_rectangle([x-125, y+440, x+125, y+800], 40, fill=(40, 45, 80), outline=O, width=8)
    head(d, x, y, 125, mood)
def sand(fr, d, y, t):
    pts = [(0, H)] + [(x, y+12*math.sin(x/90+t*3)) for x in range(0, W+31, 30)] + [(W, H)]; d.polygon(pts, fill=(205, 160, 90))
    for j in range(3): d.ellipse([540-260-j*90, y+30-j*2, 540+260+j*90, y+100+j*34], outline=(165, 120, 60), width=8)
def intro(t, u):
    fr, d = scene((95, 40, 150), t); a = -22*(1-ease((t-.35)/.15)) if t < .5 else 0
    d.rectangle([200, 640, 880, 1120], fill=(35, 35, 42), outline='white', width=10)
    L = Image.new('RGBA', (700, 110), (0, 0, 0, 0)); dl = ImageDraw.Draw(L); dl.rectangle([0, 0, 690, 100], fill=(35, 35, 42), outline='white', width=9)
    for j in range(6): dl.polygon([(30+j*120, 8), (90+j*120, 8), (50+j*120, 92), (-10+j*120, 92)], fill='white')
    L2 = Image.new('RGBA', (760, 520), (0, 0, 0, 0)); L2.alpha_composite(L, (30, 380)); L2 = L2.rotate(-a, Image.BICUBIC, center=(30, 480)); fr.alpha_composite(L2, (165, 150))
    d.text((540, 760), 'MOVIES', font=F900(110), fill='white', anchor='mm'); solid(fr, W/2, 950, '3 LIES', 150, RED, t - Wd('lies') + .1); return fr
def s3(t, u):
    fr, d = scene((70, 165, 210), t); q = ease((t - Wd('quicksand'))/(Wd('nope') - Wd('quicksand')))
    man(d, 540, lerp(640, 960, q), t, 'scared', wave=1); sand(fr, d, 1000, t)
    badge(fr, t, 3, Wd('three', 2)); myth(fr, t, Wd('quicksand'), Wd('nope')); solid(fr, W/2, 860, 'NOPE', 210, RED, t - Wd('nope')); return fr
def s3b(t, u):
    fr, d = scene((70, 165, 210), t); y = lerp(800, 620, ease(u/.5)) + 8*math.sin(t*4); man(d, 540, y, t, 'happy'); sand(fr, d, 1050, t)
    pill(fr, W/2, 420, 'YOU FLOAT!', 96, k=popk(t, Wd('floats')))
    if t > Wd('sink'): d.line([(130, 1050), (950, 1050)], fill=RED, width=10); pill(fr, 860, 985, 'WAIST', 60, bgc=RED+(255,), k=popk(t, Wd('waist') - .3))
    truth(fr, t, Wd('your')); return fr
def rocket(d, x, y, s, c, f):
    P = lambda *p: [(x+f*a*s, y+b*s) for a, b in p]
    d.polygon(P((-150, -40), (-250, -20), (-300, 0), (-250, 20), (-150, 40)), fill=(255, 170, 40)); d.polygon(P((-60, 0), (-160, -130), (-150, 130)), fill=(90, 95, 115), outline=O)
    d.polygon(P((-150, -60), (60, -60), (190, 0), (60, 60), (-150, 60)), fill=c, outline=O); el(d, x+f*50*s, y, 32*s, (150, 220, 255))
def boom(d, x, y, r, t):
    for c, k in [((230, 60, 30), 1), ((255, 160, 30), .7), ((255, 235, 110), .4)]:
        d.polygon([(x+r*k*(1 if j % 2 else .6)*math.cos(j*math.pi/9+t), y+r*k*(1 if j % 2 else .6)*math.sin(j*math.pi/9+t)) for j in range(18)], fill=c)
def space(t):
    fr, d = scene((22, 20, 60), t)
    for j in range(45): x, y = (j*197) % W, (j*131) % 1230; r = 3+2*math.sin(t*4+j); d.ellipse([x-r, y-r, x+r, y+r], fill='white')
    return fr, d
def s2(t, u):
    fr, d = space(t); b = 10*math.sin(t*6); rocket(d, 250, 560+b, 1.0, (210, 215, 225), 1); rocket(d, 830, 960-b, 1.0, (225, 70, 80), -1)
    if t < Wd('not'):
        q = (t*2.2) % 1; x, y = lerp(440, 700, q), lerp(610, 890, q); d.line([(x-40, y-43), (x+40, y+43)], fill=(120, 255, 120), width=18)
        k = popk(t, Wd('loud') - .1)
        if k > .05: boom(d, 800, 620, 210*k, t); pill(fr, 800, 620, 'BOOM!', 90, bgc=(255, 255, 255, 255), fg=(200, 30, 30), k=k, rot=10)
    badge(fr, t, 2, Wd('two')); myth(fr, t, Wd('space'), Wd('not')); solid(fr, W/2, 860, 'NOT A CHANCE', 106, RED, t - Wd('not')); return fr
def s2b(t, u):
    fr, d = space(t); y = 760 + 14*math.sin(t*2)
    d.rounded_rectangle([370, y+150, 710, y+430], 80, fill=(235, 238, 245), outline=O, width=8); d.rectangle([470, y+240, 610, y+320], fill=(60, 120, 225), outline=O, width=6)
    el(d, 540, y, 215, (235, 238, 245), 9); el(d, 540, y, 168, (40, 60, 110), 8); head(d, 540, y+15, 108, 'happy')
    if t < Wd("you'd", 2) - .05:
        k = popk(t, Wd('sound'))
        for sg in (-1, 1):
            for j in range(3): r = (270+j*60)*k; d.arc([540-r, y-r, 540+r, y+r], (-28 if sg > 0 else 152), (28 if sg > 0 else 208), fill=(130, 210, 255), width=14)
        for sg in (-1, 1): E.xmark(d, 540+sg*335, y, 95, (t - Wd('air'))/.3, w=24)
        pill(fr, W/2, 430, 'NO AIR = NO SOUND', 78, k=popk(t, Wd('air')))
    else: pill(fr, W/2, 430, 'TOTAL SILENCE', 90, k=popk(t, Wd('nothing') - .3), **WH)
    truth(fr, t, Wd('sound')); return fr
def monitor(d, t, mode, y0=480, y1=900):
    d.rounded_rectangle([110, y0, 970, y1], 40, fill=(60, 65, 80), outline=O, width=10); d.rounded_rectangle([150, y0+40, 930, y1-40], 20, fill=(8, 30, 22)); m = (y0+y1)/2
    for x in range(200, 930, 80): d.line([(x, y0+42), (x, y1-42)], fill=(15, 55, 42), width=3)
    f = {'flat': lambda x: 0, 'wild': lambda x: 95*math.sin(x/17+t*14)*math.sin(x/61+t*5), 'beat': lambda x: {0: 0, 1: -25, 2: 110, 3: -60, 4: 0}.get(int(((x+t*260) % 260)/20), 0)}[mode]
    d.line([(x, m-f(x)) for x in range(160, 921, 8)], fill=(80, 255, 140) if mode != 'flat' else (255, 80, 80), width=12, joint='curve')
def bolt(d, x, y, s): d.polygon([(x+a*s, y+b*s) for a, b in [(20, -130), (-70, 20), (-8, 20), (-30, 130), (75, -30), (10, -30), (55, -130)]], fill=YEL, outline=O)
def s1(t, u):
    fr, d = scene((170, 30, 60), t); monitor(d, t, 'flat'); k = popk(t, Wd('electric')) if t < Wd('totally') else 0
    for sg in (-1, 1): x = 540+sg*230; d.rounded_rectangle([x-120, 1030, x+120, 1180], 30, fill=(230, 232, 238), outline=O, width=8); d.rounded_rectangle([x-45, 960, x+45, 1040], 18, fill=(50, 55, 70), outline=O, width=7)
    if k > .05: bolt(d, 540, 1060+10*math.sin(t*30), 1.05*k)
    badge(fr, t, 1, Wd('one')); myth(fr, t, Wd('an'), Wd('totally')); solid(fr, W/2, 860, 'WRONG', 190, RED, t - Wd('totally')); return fr
def s1b(t, u):
    fr, d = scene((25, 125, 115), t)
    if t < Wd('a', 4) - .06: monitor(d, t, 'wild', 560, 980); pill(fr, W/2, 440, 'SHOCK = WILD HEARTBEAT', 56, k=popk(t, Wd('beating'))); bolt(d, 540, 1110, .8)
    else:
        p = abs(math.sin(t*8))*38; d.rounded_rectangle([90, 1050, 990, 1210], 80, fill=(60, 120, 225), outline=O, width=8); head(d, 170, 1080, 95, 'out')
        for sg in (-1, 1): d.line([(560+sg*190, 640), (560+sg*20, 1000+p)], fill=O, width=92); d.line([(560+sg*190, 640), (560+sg*20, 1000+p)], fill=SK, width=74)
        d.rounded_rectangle([475, 975+p, 645, 1070+p], 40, fill=SK, outline=O, width=8); pill(fr, W/2, 440, 'FLAT LINE = CPR', 92, k=popk(t, Wd('flat', 2)), **WH)
    truth(fr, t, Wd('shocks')); return fr
def fin(t, u):
    fr, d = scene((95, 40, 150), t); pill(fr, W/2, 640, 'SEND THIS TO', 92, k=popk(u, 0)); pill(fr, W/2, 810, 'SOMEONE WHO', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .2)); pill(fr, W/2, 950, 'BELIEVED ONE', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .35)); return fr
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), s3), (c('your'), s3b), (c('number', 2), s2), (c('sound'), s2b), (c('number', 3), s1), (c('shocks'), s1b), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lies'), Wd('nope'), Wd('not'), Wd('totally')],
      pops=[Wd('three', 2), Wd('floats'), Wd('waist'), Wd('two'), Wd('loud'), Wd('air'), Wd('nothing'), Wd('one'), Wd('electric'), Wd('flat', 2), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=2, cap_kw=dict(hot={'nope', 'floats', 'loud', 'nothing', 'wrong', 'cpr', 'lies'}, y=1380))
