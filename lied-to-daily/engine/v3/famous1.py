import sys, math
import engine3 as X
from engine3 import *
from props import *
X.init('famous1')
O = (20, 16, 24); SK = (245, 210, 180); WH = dict(bgc=(255, 255, 255, 255), fg=(15, 15, 15))
def el(d, x, y, r, c, w=7): d.ellipse([x-r, y-r, x+r, y+r], fill=c, outline=O, width=w)
def guy(d, x, y, r, coat, hair, mood='smile', wig=False, tash=False, look=0):
    d.rounded_rectangle([x-1.5*r, y+.95*r, x+1.5*r, y+3.4*r], int(.7*r), fill=coat, outline=O, width=8); d.polygon([(x-.4*r, y+.95*r), (x+.4*r, y+.95*r), (x, y+1.8*r)], fill='white', outline=O)
    if wig:
        for sg in (-1, 1):
            for j in range(5): el(d, x+sg*(1.0+.08*j)*r, y-.6*r+j*.42*r, .36*r, hair, 5)
    el(d, x, y, r, SK, 8); d.chord([x-1.06*r, y-1.1*r, x+1.06*r, y+.25*r], 180, 360, fill=hair, outline=O, width=7)
    for sg in (-1, 1): el(d, x+sg*.38*r+look*.1*r, y+(.08-abs(look)*.08)*r, .11*r, O, 1)
    if tash: d.chord([x-.42*r, y+.26*r, x+.42*r, y+.66*r], 180, 360, fill=hair)
    if mood == 'smile': d.arc([x-.4*r, y+.1*r, x+.4*r, y+.72*r], 20, 160, fill=O, width=9)
    elif mood == 'ouch': d.ellipse([x-.2*r, y+.38*r, x+.2*r, y+.76*r], fill=(90, 20, 30), outline=O, width=6)
    else: d.line([(x-.26*r, y+.6*r), (x+.26*r, y+.6*r)], fill=O, width=9)
def apple(d, x, y, r):
    el(d, x-.3*r, y, .75*r, (220, 35, 45)); el(d, x+.3*r, y, .75*r, (220, 35, 45)); d.ellipse([x-.7*r, y-.5*r, x+.7*r, y+.6*r], fill=(220, 35, 45))
    d.line([(x, y-.5*r), (x+.12*r, y-1.15*r)], fill=(90, 55, 30), width=int(.16*r)); d.ellipse([x+.1*r, y-1.2*r, x+.75*r, y-.8*r], fill=(70, 170, 70), outline=O, width=4); d.ellipse([x-.65*r, y-.4*r, x-.4*r, y-.05*r], fill=(255, 170, 175))
def tree(d, x, base, top):
    d.rectangle([x-55, top, x+55, base], fill=(120, 75, 40), outline=O, width=8)
    for a, b, r in [(-170, 0, 150), (170, 0, 150), (0, -90, 180), (-90, 60, 130), (90, 60, 130)]: el(d, x+a, top+b, r, (60, 160, 75), 7)
    d.ellipse([x-200, top-130, x+200, top+130], fill=(60, 160, 75))
    for a, b in [(-150, 20), (130, -30), (10, -110), (60, 90)]: apple(d, x+a, top+b, 32)
def bulb(fr, d, x, y, s, on=1.0, glow=(255, 225, 90)):
    if on > 0:
        G = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dg = ImageDraw.Draw(G)
        for j in range(5): r = (330-j*35)*s; dg.ellipse([x-r, y-r, x+r, y+r], fill=glow+(int(26*on*(j+1)/2),))
        fr.alpha_composite(G)
    d.polygon([(x-85*s, y+100*s), (x+85*s, y+100*s), (x+62*s, y+200*s), (x-62*s, y+200*s)], fill=mix((225, 230, 240), glow, on), outline=O); el(d, x, y, 150*s, mix((225, 230, 240), glow, on), int(9*s)+2)
    d.line([(x-40*s, y+170*s), (x-45*s, y+20*s), (x-22*s, y-20*s), (x, y+20*s), (x+22*s, y-20*s), (x+45*s, y+20*s), (x+40*s, y+170*s)], fill=(200, 90, 20), width=int(9*s)+1, joint='curve')
    for j in range(3): d.rounded_rectangle([x-66*s, y+(195+j*34)*s, x+66*s, y+(230+j*34)*s], int(12*s), fill=(150, 155, 168), outline=O, width=5)
def intro(t, u):
    fr, d = scene((25, 95, 190), t); k = 1+.03*math.sin(t*7)
    d.polygon([(W/2+(400 if j % 2 == 0 else 180)*k*math.sin(j*math.pi/5), 760-(400 if j % 2 == 0 else 180)*k*math.cos(j*math.pi/5)) for j in range(10)], fill=YEL, outline=O)
    d.text((W/2, 720), 'FAMOUS', font=F900(82), fill=(15, 15, 15), anchor='mm'); solid(fr, W/2, 880, '3 LIES', 150, RED, t - Wd('lies') + .1); return fr
GR = (90, 175, 90)
def s3(t, u):
    fr, d = scene((95, 185, 235), t); d.rectangle([0, 1180, W, H], fill=GR); tree(d, 540, 1200, 560); hit = Wd('hit'); hurt = t > hit + .05
    guy(d, 540, 890 + (12*math.sin(t*40) if hit < t < hit+.3 else 0), 105, (130, 40, 60), (235, 235, 240), 'ouch' if hurt else 'smile', wig=True)
    if t < hit: y = lerp(560, 745, max(0, (t-hit+.45)/.45)**2); x = 540
    else: q = min(1.0, (t-hit)/.6); x = 540+330*q; y = 745-260*q*(1-q)*2+400*q*q
    apple(d, x, y, 55)
    if hit < t < Wd('nope'):
        for j in range(3): a = t*5+j*2.09; d.text((540+150*math.cos(a), 765+34*math.sin(a)), '*', font=F900(90), fill=YEL, anchor='mm', stroke_width=5, stroke_fill=O)
    badge(fr, t, 3, Wd('three', 2)); myth(fr, t, Wd('an'), Wd('nope')); solid(fr, W/2, 860, 'NOPE', 210, RED, t - Wd('nope')); return fr
def s3b(t, u):
    fr, d = scene((95, 185, 235), t); d.rectangle([0, 1180, W, H], fill=GR); tree(d, 780, 1200, 640); guy(d, 270, 860, 115, (130, 40, 60), (235, 235, 240), 'smile', wig=True, look=1)
    q = min(1, max(0, (t - Wd('fall') + .3)/.4))**2; apple(d, 600, lerp(720, 1150, q), 48); pill(fr, W/2, 430, 'HE JUST SAW IT', 90, k=popk(t, Wd('saw'))); truth(fr, t, Wd('he')); return fr
def s2(t, u):
    fr, d = scene((30, 60, 130), t); q = ease((t - Wd('frozen') + .3)/.4) * (1 if t < Wd('not') else max(0, 1-(t-Wd('not'))/.2)); sh = 6*math.sin(t*35)*q
    guy(d, 540+sh, 740, 125, (70, 75, 95), (60, 42, 35), 'flat' if q > .5 else 'smile', tash=True)
    if q > .02:
        I = Image.new('RGBA', (W, H), (0, 0, 0, 0)); di = ImageDraw.Draw(I); di.rounded_rectangle([270, 540, 810, 1220], 30, fill=(150, 220, 255, int(140*q)), outline=(225, 245, 255, int(255*q)), width=14)
        for a, b, l in [(320, 620, 120), (700, 700, 170), (340, 1000, 150)]: di.line([(a, b+l), (a+l*.6, b)], fill=(255, 255, 255, int(200*q)), width=14)
        fr.alpha_composite(I)
        for j in range(14): x, y = (j*173+20*math.sin(t*2+j)) % W, (j*119+t*160) % 1230; d.text((x, y), '*', font=F900(80), fill=(255, 255, 255), anchor='mm')
    badge(fr, t, 2, Wd('two')); myth(fr, t, Wd('walt'), Wd('not')); solid(fr, W/2, 860, 'NOT EVEN CLOSE', 100, RED, t - Wd('not')); return fr
def s2b(t, u):
    fr, d = scene((90, 70, 110), t); d.rectangle([250, 1090, 830, 1180], fill=(110, 75, 50), outline=O, width=8)
    d.polygon([(440, 1090), (640, 1090), (690, 800), (620, 700), (460, 700), (390, 800)], fill=(200, 165, 90), outline=O); d.rounded_rectangle([430, 650, 650, 710], 20, fill=(225, 190, 110), outline=O, width=8); el(d, 540, 625, 32, (225, 190, 110)); d.rectangle([400, 840, 680, 890], fill=(165, 125, 60))
    pill(fr, W/2, 440, 'CREMATED', 112, k=popk(t, Wd('cremated')))
    if t > Wd('two', 2) - .1: pill(fr, W/2, 1000, 'DEC 17, 1966', 72, k=popk(t, Wd('two', 2)), **WH)
    truth(fr, t, Wd('he', 3)); return fr
def s1(t, u):
    fr, d = scene((60, 45, 95), t); on = ease((t - Wd('light') + .1)/.2)*(.92+.08*math.sin(t*20)) if t < Wd('wrong') else 0
    bulb(fr, d, 770, 740, 1.0, on); guy(d, 320, 800, 125, (60, 65, 80), (190, 190, 195), 'smile', look=1 if on > .5 else 0)
    badge(fr, t, 1, Wd('one', 2)); myth(fr, t, Wd('edison'), Wd('wrong')); solid(fr, W/2, 880, 'WRONG', 190, RED, t - Wd('wrong')); return fr
def s1b(t, u):
    fr, d = scene((20, 105, 110), t)
    if t < Wd('he', 5) - .06:
        for j, (x, y, yr) in enumerate([(210, 700, '1840'), (540, 700, '1841'), (870, 700, '1860')]):
            q = popk(t, Wd('others') + .15 + j*.3)
            if q > .05: bulb(fr, d, x, y, .8*q, .85, (255, 190, 80)); pill(fr, x, 1030, yr, 66, k=q)
        pill(fr, W/2, 440, 'EDISON: 1879', 88, k=popk(t, Wd('decades')), **WH)
    else: bulb(fr, d, 540, 720, 1.35, .9+.1*math.sin(t*12)); pill(fr, W/2, 1150, 'HIS JUST LASTED', 88, k=popk(t, Wd('lasted') - .35))
    truth(fr, t, Wd('others')); return fr
def fin(t, u):
    fr, d = scene((25, 95, 190), t); pill(fr, W/2, 640, 'SEND THIS TO', 92, k=popk(u, 0)); pill(fr, W/2, 810, 'SOMEONE WHO', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .2)); pill(fr, W/2, 950, 'BELIEVED ONE', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .35)); return fr
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), s3), (c('he'), s3b), (c('number', 2), s2), (c('he', 3), s2b), (c('number', 3), s1), (c('others'), s1b), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lies'), Wd('hit'), Wd('nope'), Wd('not'), Wd('wrong')],
      pops=[Wd('three', 2), Wd('saw'), Wd('two'), Wd('frozen'), Wd('cremated'), Wd('one', 2), Wd('light'), Wd('others'), Wd('lasted'), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=1, cap_kw=dict(hot={'nope', 'frozen', 'cremated', 'wrong', 'lasted', 'lies'}, y=1380))
