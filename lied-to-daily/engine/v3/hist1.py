import sys, math
import engine3 as X
from engine3 import *
from props import *
X.init('hist1')
O = (20, 16, 24)
def face(d, x, y, r, skin=(245, 210, 180), mood='flat'):
    d.ellipse([x-r, y-r, x+r, y+r], fill=skin, outline=O, width=8)
    for sg in (-1, 1): d.ellipse([x+sg*.38*r-.1*r, y-.2*r, x+sg*.38*r+.1*r, y+.05*r], fill=O)
    if mood == 'smile': d.arc([x-.4*r, y-.1*r, x+.4*r, y+.6*r], 20, 160, fill=O, width=8)
    elif mood == 'sick': d.arc([x-.35*r, y+.35*r, x+.35*r, y+.85*r], 200, 340, fill=O, width=8)
    else: d.line([(x-.3*r, y+.45*r), (x+.3*r, y+.45*r)], fill=O, width=8)
def queen(d, x, y):
    d.polygon([(x-90, y+130), (x+90, y+130), (x+260, y+520), (x-260, y+520)], fill=(90, 150, 230), outline=O)
    for a, b, r in [(-95,-60,75),(95,-60,75),(-75,-170,85),(75,-170,85),(0,-250,100),(-115,40,60),(115,40,60)]: d.ellipse([x+a-r, y+b-r, x+a+r, y+b+r], fill=(245, 245, 250), outline=(190, 190, 205), width=6)
    face(d, x, y, 105, mood='smile')
    for sg in (-1, 1): d.ellipse([x+sg*66-18, y+22, x+sg*66+18, y+58], fill=(245, 140, 150))
    d.polygon([(x-80, y-300), (x-90, y-410), (x-40, y-350), (x, y-430), (x+40, y-350), (x+90, y-410), (x+80, y-300)], fill=YEL, outline=O)
def cake(d, x, y, s=1.0):
    for j, (w, c) in enumerate([(170, (250, 170, 190)), (125, (255, 245, 235)), (80, (250, 170, 190))]):
        yy = y - j * 80 * s; d.rounded_rectangle([x-w*s, yy-80*s, x+w*s, yy], 14, fill=c, outline=O, width=7)
    d.ellipse([x-22*s, y-285*s, x+22*s, y-241*s], fill=RED, outline=O, width=6)
def flames(d, x, y, w, h, t):
    for c, k in [((230, 60, 30), 1.0), ((255, 150, 30), .72), ((255, 225, 70), .42)]:
        pts = [(x-w*k, y)]; n = 7
        for i in range(n):
            u = -1 + 2*(i+.5)/n; pts.append((x+w*k*(u-.5/n*1.4), y-h*k*(.25+.1*math.sin(t*9+i)))); pts.append((x+w*k*u, y-h*k*((1-.55*abs(u))+.14*math.sin(t*11+i*2))))
        pts.append((x+w*k, y)); d.polygon(pts, fill=c)
def witch(d, x, y):
    d.polygon([(x-60, y+90), (x+60, y+90), (x+170, y+400), (x-170, y+400)], fill=(130, 90, 170), outline=O)
    face(d, x, y, 90); d.ellipse([x-190, y-110, x+190, y-50], fill=(20, 14, 30), outline=O, width=6)
    d.polygon([(x-105, y-80), (x+105, y-80), (x+30, y-330)], fill=(20, 14, 30), outline=O); d.rectangle([x-96, y-125, x+90, y-90], fill=(230, 130, 30))
def intro(t, u):
    fr, d = scene((190, 35, 50), t); k = 1 + .02*math.sin(t*6)
    d.rounded_rectangle([270, 420, 810, 1080], 30, fill=(110, 65, 35), outline=O, width=14); d.rectangle([270, 420, 340, 1080], fill=(80, 45, 25))
    d.rectangle([380, 480, 770, 1020], outline=(230, 190, 90), width=8)
    d.text((575, 640), 'HISTORY', font=F900(int(70*k)), fill=(240, 205, 110), anchor='mm')
    solid(fr, 560, 860, '3 LIES', 140, RED, t - Wd('lies') + .1)
    return fr
def s3(t, u):
    fr, d = scene((235, 95, 150), t); b = 10*math.sin(t*5); queen(d, 340, 740 + b); cake(d, 800, 1150)
    k = popk(t, Wd('let'))
    if k > 0:
        pill(fr, 760, 520, 'LET THEM', 76, bgc=(255,255,255,255), fg=(15,15,15), k=k); pill(fr, 760, 650, 'EAT CAKE!', 76, bgc=(255,255,255,255), fg=(15,15,15), k=k)
    badge(fr, t, 3, Wd('three', 2)); myth(fr, t, Wd('marie'), Wd('nope')); solid(fr, W/2, 860, 'NOPE', 210, RED, t - Wd('nope')); return fr
def s3b(t, u):
    fr, d = scene((40, 90, 200), t)
    d.polygon([(330, 880), (510, 880), (590, 1160), (250, 1160)], fill=(240, 130, 170), outline=O)
    for sg in (-1, 1): d.ellipse([420+sg*125-45, 700, 420+sg*125+45, 830], fill=(230, 185, 90), outline=O, width=6)
    d.ellipse([290, 625, 550, 800], fill=(230, 185, 90), outline=O, width=6); face(d, 420, 770, 115, mood='smile')
    q = popk(t, Wd('written'))
    if q > 0:
        d.rounded_rectangle([680, 760, 980, 1120], 12, fill=(250, 240, 215), outline=O, width=8)
        for j in range(6): d.line([(715, 815+j*50), (715+max(5, int((230 if j%3 else 160)*ease((t-Wd('written')-j*.12)/.3))), 815+j*50)], fill=(90, 80, 70), width=10)
        pill(fr, 830, 690, '1760s', 58, k=q)
    pill(fr, W/2, 440, 'SHE WAS ABOUT 10', 72, k=popk(t, Wd('child'))); pill(fr, W/2, 560, 'IN AUSTRIA', 72, bgc=(255,255,255,255), fg=(15,15,15), k=popk(t, Wd('another')))
    truth(fr, t, Wd('that')); return fr
def s2(t, u):
    fr, d = scene((75, 50, 115), t); witch(d, W/2, 700); q = ease((t - Wd('burned') + .15)/.3) * (1 - ease((t - Wd('not'))/.25))
    if q > .02: flames(d, W/2, 1180, 400, 620*q, t)
    badge(fr, t, 2, Wd('two')); myth(fr, t, Wd('salem'), Wd('not')); solid(fr, W/2, 860, 'NOT ONE', 180, RED, t - Wd('not')); return fr
def s2b(t, u):
    fr, d = scene((25, 110, 120), t)
    if t < Wd('and') - .05:
        n = max(1, int(19*ease((t - Wd('nineteen') + .05)/.5))); d.text((W/2, 660), str(n), font=F900(430), fill=(255,255,255), anchor='mm', stroke_width=16, stroke_fill=O)
        pill(fr, W/2, 980, 'HANGED', 110, k=popk(t, Wd('hanged')))
    else:
        d.text((W/2, 560), '+1', font=F900(330), fill=YEL, anchor='mm', stroke_width=16, stroke_fill=O)
        for j, (x, y, w) in enumerate([(360, 1130, 170), (700, 1130, 170), (440, 1000, 160), (650, 1000, 150), (540, 880, 150)]):
            q = ease((t - Wd('crushed') + .35 - j*.1)/.25)
            if q > 0: yy = lerp(-200, y, q); d.rounded_rectangle([x-w, yy-65, x+w, yy+65], 50, fill=(145, 145, 155), outline=O, width=9)
    truth(fr, t, Wd('nineteen')); return fr
def column(d, x, y0, y1):
    d.rectangle([x-60, y0, x+60, y1], fill=(245, 240, 225), outline=O, width=6)
    for j in (-25, 0, 25): d.line([(x+j, y0+20), (x+j, y1)], fill=(205, 198, 180), width=6)
    d.rectangle([x-85, y0-40, x+85, y0], fill=(245, 240, 225), outline=O, width=6)
def s1(t, u):
    fr, d = scene((120, 45, 170), t); column(d, 130, 480, 1200); column(d, 950, 480, 1200)
    b = 8*math.sin(t*22) if t > Wd('throwing') else 0; sick = ease((t - Wd('throwing') + .2)/.4)
    d.polygon([(440, 900), (640, 900), (760, 1200), (320, 1200)], fill=(250, 250, 250), outline=O); d.polygon([(450, 900), (530, 900), (720, 1200), (600, 1200)], fill=(200, 40, 50))
    face(d, 540 + b, 770, 140, skin=mix((245, 210, 180), (130, 200, 90), sick), mood='sick' if sick > .5 else 'flat')
    for a in range(200, 341, 20): xx, yy = 540+b+150*math.cos(math.radians(a)), 770+150*math.sin(math.radians(a)); d.ellipse([xx-26, yy-16, xx+26, yy+16], fill=(60, 160, 70), outline=O, width=4)
    pill(fr, W/2, 480, 'VOMITORIUM', 96, bgc=(255,255,255,255), fg=(15,15,15), k=popk(t, Wd('vomitorium')))
    badge(fr, t, 1, Wd('one', 3)); myth(fr, t, Wd('romans'), Wd('wrong')); solid(fr, W/2, 880, 'WRONG', 190, RED, t - Wd('wrong')); return fr
def s1b(t, u):
    fr, d = scene((230, 140, 40), t)
    d.rectangle([90, 480, 990, 1080], fill=(225, 200, 155), outline=O, width=10)
    for r, y in enumerate((520, 700)):
        for j in range(6): x = 130+j*140; d.rounded_rectangle([x, y, x+105, y+145], 50, fill=(120, 90, 60))
    d.rounded_rectangle([400, 860, 680, 1180], 120, fill=(50, 35, 30), outline=O, width=8); d.rectangle([400, 1000, 680, 1080], fill=(50, 35, 30))
    if t > Wd('exit') - .2:
        cols = [(220,50,60),(50,110,220),(250,250,250),(60,170,90),(250,200,50)]
        for j in range(26):
            v = (t - Wd('exit') + .2)*1.1 - j*.07
            if v > 0:
                v = min(v, 1.1); ang = -1 + 2*((j*7)%13)/12; x, y = 540 + ang*520*v, 1010 + 170*v; r = 24 + 14*v
                d.ellipse([x-r, y+r*.4, x+r, y+r*2.6], fill=cols[j%5], outline=O, width=4); d.ellipse([x-r*.7, y-r*.9, x+r*.7, y+r*.5], fill=(245,210,180), outline=O, width=4)
    pill(fr, W/2, 440, 'JUST THE EXIT', 96, k=popk(t, Wd('stadium'))); truth(fr, t, Wd('it')); return fr
def fin(t, u):
    fr, d = scene((190, 35, 50), t); pill(fr, W/2, 640, 'SEND THIS TO', 92, k=popk(u, 0)); pill(fr, W/2, 810, 'SOMEONE WHO', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .2)); pill(fr, W/2, 950, 'BELIEVED ONE', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .35)); return fr
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), s3), (c('that'), s3b), (c('number', 2), s2), (c('nineteen'), s2b), (c('number', 3), s1), (c('it'), s1b), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lies'), Wd('nope'), Wd('not'), Wd('crushed'), Wd('wrong')],
      pops=[Wd('three', 2), Wd('let'), Wd('child'), Wd('two'), Wd('hanged'), Wd('one', 3), Wd('vomitorium'), Wd('stadium'), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=0, cap_kw=dict(hot={'nope', 'cake', 'burned', 'hanged', 'wrong', 'exit', 'lies'}, y=1380))
