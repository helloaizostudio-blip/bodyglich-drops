import sys, math
import engine3 as X
from engine3 import *
from props import *
X.init('parents1')
O = (20, 16, 24); SK = (245, 210, 180); WH = dict(bgc=(255, 255, 255, 255), fg=(15, 15, 15)); PK = (255, 130, 185)
def el(d, x, y, r, c, w=7): d.ellipse([x-r, y-r, x+r, y+r], fill=c, outline=O, width=w)
def kid(d, x, y, r, shirt=(60, 120, 225), hair=(95, 58, 30), eyes='open', mouth='smile', bun=False):
    if shirt: d.rounded_rectangle([x-1.35*r, y+.95*r, x+1.35*r, y+3.5*r], int(.7*r), fill=shirt, outline=O, width=8)
    if bun: el(d, x, y-1.15*r, .42*r, hair)
    el(d, x, y, r, SK, 8); d.chord([x-1.05*r, y-1.08*r, x+1.05*r, y+.2*r], 180, 360, fill=hair, outline=O, width=7)
    for sg in (-1, 1):
        ex = x+sg*.38*r
        if eyes == 'open': el(d, ex, y+.08*r, .11*r, O, 1)
        elif eyes == 'glow': el(d, ex, y+.08*r, .2*r, (190, 255, 110), 5); el(d, ex, y+.08*r, .08*r, O, 1)
        else: d.arc([ex-.18*r, y-.06*r, ex+.18*r, y+.24*r], 10, 170, fill=O, width=8)
    if mouth == 'smile': d.arc([x-.4*r, y+.08*r, x+.4*r, y+.7*r], 20, 160, fill=O, width=9)
    elif mouth == 'open': d.ellipse([x-.26*r, y+.32*r, x+.26*r, y+.82*r], fill=(90, 20, 30), outline=O, width=7)
    else: d.line([(x-.26*r, y+.58*r), (x+.26*r, y+.58*r)], fill=O, width=9)
def carrot(d, x, y, s):
    for a in (-55, 0, 55): d.polygon([(x-22*s, y-150*s), (x+22*s, y-150*s), (x+a*s*1.5, y-300*s)], fill=(60, 165, 70), outline=O)
    d.polygon([(x-90*s, y-150*s), (x+90*s, y-150*s), (x+14*s, y+260*s), (x-14*s, y+260*s)], fill=(245, 130, 35), outline=O)
    for a, b, w in [(-70, -80, 60), (15, -10, 45), (-45, 60, 45)]: d.line([(x+a*s, y+b*s), (x+(a+w)*s, y+b*s)], fill=(200, 95, 20), width=int(9*s)+1)
def spider(d, x, y, s, t, sad=False):
    for sg in (-1, 1):
        for j in range(4): a = (-55+j*32)+6*math.sin(t*14+j*2); kx, ky = x+sg*95*s*math.cos(math.radians(a)), y+95*s*math.sin(math.radians(a))-22*s; d.line([(x, y), (kx, ky), (kx+sg*42*s, ky+62*s)], fill=O, width=int(11*s)+2, joint='curve')
    el(d, x, y, 62*s, (60, 50, 75), 5)
    for sg in (-1, 1): el(d, x+sg*24*s, y-10*s, 20*s, 'white', 3); el(d, x+sg*24*s, y-8*s, 9*s, O, 1)
    d.arc([x-22*s, y+(24 if sad else 6)*s, x+22*s, y+(50 if sad else 36)*s], 200 if sad else 20, 340 if sad else 160, fill='white', width=int(5*s)+1)
def intro(t, u):
    fr, d = scene((215, 60, 95), t); b = 8*math.sin(t*6)
    kid(d, 290, 660+b, 125, (60, 70, 110), (60, 42, 32), mouth='open' if int(t*7) % 2 else 'flat'); kid(d, 790, 660-b, 125, (130, 70, 170), (150, 85, 40), mouth='flat' if int(t*7) % 2 else 'open', bun=True); kid(d, 540, 930, 90, (250, 200, 50), (95, 58, 30))
    solid(fr, W/2, 1050, '3 LIES', 150, RED, t - Wd('lies') + .1); return fr
def s3(t, u):
    fr, d = scene((70, 190, 180), t); kid(d, 540, 640, 130, (60, 120, 225), mouth='open' if t < Wd('gum') else 'smile'); d.ellipse([400, 850, 680, 1080], fill=(255, 205, 190), outline=O, width=7)
    q = ease((t-Wd('swallowed')+.1)/.7); y = lerp(705, 960, q); r = lerp(38, 62, q); el(d, 540, y, r, PK, 6); d.ellipse([540-r*.5, y-r*.6, 540-r*.1, y-r*.2], fill=(255, 205, 225))
    if t > Wd('seven') - .4: n = max(1, min(7, int((t-Wd('seven')+.4)/.09)+1)); pill(fr, W/2, 1140, f'YEAR {n}', 84, k=popk(t, Wd('seven') - .4), **WH)
    badge(fr, t, 3, Wd('three', 2)); myth(fr, t, Wd('swallowed'), Wd('nope')); solid(fr, W/2, 860, 'NOPE', 210, RED, t - Wd('nope')); return fr
def s3b(t, u):
    fr, d = scene((85, 130, 235), t); d.rounded_rectangle([330, 560, 750, 760], 30, fill='white', outline=O, width=9); d.ellipse([290, 740, 790, 980], fill='white', outline=O, width=9); d.ellipse([350, 770, 730, 890], fill=(150, 215, 245), outline=O, width=7); d.polygon([(420, 960), (660, 960), (700, 1190), (380, 1190)], fill='white', outline=O); d.rounded_rectangle([370, 600, 440, 635], 14, fill=(190, 195, 205), outline=O, width=5)
    q = min(1, max(0, (t-Wd('out')+.2)/.4)); a = 0 if q < 1 else 1; el(d, 540, lerp(470, 835, q*q), 48, PK, 6)
    if a: [d.arc([540-r, 835-r*.35, 540+r, 835+r*.35], 0, 360, fill='white', width=6) for r in (80, 80+60*((t*2) % 1))]
    pill(fr, W/2, 430, 'OUT IN DAYS', 100, k=popk(t, Wd('few'))); truth(fr, t, Wd("it's")); return fr
def s2(t, u):
    night = ease((t-Wd('night')+.2)/.25)*(1 if t < Wd('not') else 0); fr, d = scene(mix((250, 185, 60), (22, 25, 60), night), t); kid(d, 330, 760, 135, (60, 150, 90), eyes='glow' if night > .5 else 'open')
    if night > .3:
        B = Image.new('RGBA', (W, H), (0, 0, 0, 0)); db = ImageDraw.Draw(B)
        for sg in (-1, 1): x = 330+sg*51; db.polygon([(x, 770), (1080, 610+sg*60), (1080, 930+sg*60)], fill=(200, 255, 120, int(90*night)))
        fr.alpha_composite(B)
    carrot(d, 790, 800+10*math.sin(t*6), 1.0); badge(fr, t, 2, Wd('two')); myth(fr, t, Wd('carrots'), Wd('not')); solid(fr, W/2, 860, 'NOT TRUE', 170, RED, t - Wd('not')); return fr
def s2b(t, u):
    fr, d = scene((90, 105, 75), t); d.rectangle([270, 510, 810, 1200], fill=(240, 225, 185), outline=O, width=10); d.rectangle([300, 540, 780, 1170], outline=(180, 40, 45), width=9)
    d.text((540, 620), 'CARROTS', font=F900(82), fill=(180, 40, 45), anchor='mm'); carrot(d, 540, 890, .62); d.text((540, 1105), 'FOR VICTORY!', font=F900(56), fill=(40, 45, 80), anchor='mm')
    pill(fr, W/2, 430, 'WWII PROPAGANDA', 84, k=popk(t, Wd('propaganda') - .1)); truth(fr, t, Wd('british')); return fr
def bed(d, t, zz=True, mouth='open'):
    d.rounded_rectangle([90, 700, 200, 1200], 30, fill=(120, 75, 45), outline=O, width=8); d.rounded_rectangle([150, 960, 1000, 1160], 40, fill=(235, 235, 245), outline=O, width=8); d.rounded_rectangle([190, 850, 480, 1000], 60, fill='white', outline=O, width=8)
    kid(d, 380, 860, 105, None, eyes='shut', mouth=mouth); d.rounded_rectangle([300, 960+6*math.sin(t*3), 1000, 1170], 60, fill=(75, 95, 190), outline=O, width=8)
    if zz: [d.text((520+j*75, 760-j*75+10*math.sin(t*4+j)), 'Z', font=F900(60+j*22), fill='white', anchor='mm', stroke_width=5, stroke_fill=O) for j in range(3)]
def s1(t, u):
    fr, d = scene((40, 35, 85), t); bed(d, t, zz=t < Wd('eight') - .1)
    if t > Wd('eight') - .15:
        for j in range(8):
            v = min(1, max(0, (t-Wd('eight')+.15-j*.1)/1.6)); x, y = lerp(1040-(j % 2)*60, 560+(j % 4)*110, v), lerp(430+j*50, 560+(j//4)*150+(j % 2)*30, v); spider(d, x, y+8*math.sin(t*8+j), .62, t+j)
    badge(fr, t, 1, Wd('one')); myth(fr, t, Wd('you', 4), Wd('wrong')); solid(fr, W/2, 880, 'WRONG', 190, RED, t - Wd('wrong')); return fr
def s1b(t, u):
    fr, d = scene((35, 135, 125), t)
    if t < Wd('the') - .06:
        bed(d, t, zz=False, mouth='flat'); [spider(d, 620+j*150+(t-Wd('spiders', 2))*330, 760-(j % 2)*110+12*abs(math.sin(t*12+j)), .85, t*1.6+j, sad=True) for j in range(3)]; pill(fr, W/2, 430, 'THEY AVOID YOU', 88, k=popk(t, Wd('avoid')))
    else:
        k = popk(t, Wd('about')); spider(d, 540, 1080, 1.0, t)
        if k > 0: d.text((540, 720), '0', font=F900(max(8, int(470*k))), fill=YEL, anchor='mm', stroke_width=18, stroke_fill=O)
        pill(fr, W/2, 430, 'REAL NUMBER', 88, k=popk(t, Wd('real')))
    truth(fr, t, Wd('spiders', 2)); return fr
def fin(t, u):
    fr, d = scene((215, 60, 95), t); pill(fr, W/2, 640, 'SEND THIS TO', 92, k=popk(u, 0)); pill(fr, W/2, 810, 'SOMEONE WHO', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .2)); pill(fr, W/2, 950, 'BELIEVED ONE', 80, bgc=YEL+(255,), fg=(15,15,15), k=popk(u, .35)); return fr
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), s3), (c("it's"), s3b), (c('number', 2), s2), (c('british'), s2b), (c('number', 3), s1), (c('spiders', 2), s1b), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lies'), Wd('nope'), Wd('not'), Wd('wrong')],
      pops=[Wd('three', 2), Wd('seven'), Wd('out'), Wd('two'), Wd('night'), Wd('propaganda'), Wd('one'), Wd('eight'), Wd('avoid'), Wd('zero'), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=1, cap_kw=dict(hot={'nope', 'seven', 'days', 'propaganda', 'wrong', 'eight', 'zero', 'lies'}, y=1380))
