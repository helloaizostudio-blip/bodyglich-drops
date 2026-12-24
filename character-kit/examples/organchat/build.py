import numpy as np, math, os, wave, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
W,H=720,1280; FPS=30; DUR=16.4
F=lambda s:ImageFont.truetype('/root/faceless-shorts/finger/fonts/Inter-Black.otf',int(s))
def ss(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def heart_pts(cx,cy,s):
    pts=[]
    for k in range(120):
        t=k/120*6.283; x=16*math.sin(t)**3; y=13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)
        pts.append((cx+x*s,cy-y*s))
    return pts
def glow_heart(cx,cy,s,intens=1.0):
    L=Image.new('RGB',(W,H),(0,0,0)); d=ImageDraw.Draw(L); d.polygon(heart_pts(cx,cy,s),fill=(255,40,60))
    g1=L.filter(ImageFilter.GaussianBlur(s*1.4)); g2=L.filter(ImageFilter.GaussianBlur(s*0.4))
    a=np.asarray(L).astype(np.float32)*0.9+np.asarray(g1).astype(np.float32)*1.4+np.asarray(g2).astype(np.float32)*0.6
    return a*intens
def bg():
    yy,xx=np.mgrid[0:H,0:W]; r=np.hypot((xx-W/2)/W,(yy-H*0.4)/H)
    return (np.array([8,10,22])+ (np.clip(0.6-r,0,1)**2)[...,None]*np.array([30,20,60])).astype(np.float32)
BG=bg()
def big(d,txt,xy,size,fill,stroke=12):
    f=F(size); w=d.textlength(txt,font=f); d.text((xy[0]-w/2,xy[1]),txt,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0))
def pill(d,txt,xy,size,fg,bg_,pad=24):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg_); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
def avatar(d,kind,cx,cy,r=44):
    if kind=='heart':
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(70,12,26)); d.polygon(heart_pts(cx,cy+2,2.0),fill=(255,60,80))
    elif kind=='brain':
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(52,24,70)); d.ellipse([cx-30,cy-24,cx+30,cy+24],fill=(255,150,200))
        d.arc([cx-22,cy-14,cx,cy+8],200,340,fill=(190,80,130),width=4); d.arc([cx,cy-14,cx+22,cy+8],200,340,fill=(190,80,130),width=4); d.line([cx,cy-24,cx,cy+24],fill=(190,80,130),width=3)
    else:
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(70,40,10)); d.ellipse([cx-30,cy-16,cx+28,cy+22],fill=(255,170,60)); d.ellipse([cx-8,cy-26,cx+18,cy-2],fill=(255,170,60))
MSG=[('heart','HEART',2.0,['100,000 beats today.','Nobody said thanks.'],(255,70,90),'100,000'),
     ('brain','BRAIN',6.1,["I'm 2% of you.",'I burn 20% of your energy.'],(255,140,210),'2% vs 20%'),
     ('stomach','STOMACH',10.4,['I rebuild my lining','every few days.'],(255,170,60),'EVERY FEW DAYS')]
os.makedirs('fr',exist_ok=True)
for f in range(int(DUR*FPS)):
    t=f/FPS
    a=BG.copy()
    hero=1-ss(1.7,2.1,t)
    if hero>0:
        sc=1.0+0.45*(1-ss(0,0.3,t)); pul=1+0.06*math.sin(t*9)
        h=glow_heart(W/2,500,16*pul*sc**0.3,1.0)
        a=a+h*hero
    sh=(1-ss(0,0.4,t))*10; ox=int(math.sin(t*90)*sh); oy=int(math.cos(t*77)*sh)
    if ox or oy: a=np.roll(a,(oy,ox),(0,1))
    a*= (1+0.35*(1-ss(0,0.1,t)))
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    if hero>0:
        s=1.08-0.08*ss(0,0.25,t)
        big(d,'100,000',(W/2,780),int(150*s),(255,36,48),stroke=int(14*s))
        pill(d,'BEATS. TODAY. NOBODY SAID THANKS.',(W/2,1060),30,(255,255,255),(190,16,24))
        pill(d,'YOUR ORGANS HAVE A GROUP CHAT',(W/2,130),34,(17,17,17),(255,212,59))
    else:
        # chat header
        d.rounded_rectangle([0,0,W,150],0,fill=(20,24,44)); big(d,'ORGAN GROUP CHAT',(W/2,40),44,(255,255,255),stroke=0)
        d.text((W/2-90,100),'3 online  .  you: typing...',font=F(24),fill=(120,140,190))
        for i,(kind,name,t0,lines,col,key) in enumerate(MSG):
            y=230+i*300
            if t<t0-0.7: continue
            if t<t0:   # typing dots
                avatar(d,kind,70,y+40)
                d.rounded_rectangle([130,y,300,y+80],40,fill=(40,46,80))
                for k in range(3): d.ellipse([170+k*40,y+32-4*math.sin(t*12+k),186+k*40,y+48-4*math.sin(t*12+k)],fill=(200,210,240))
                continue
            kk=ss(t0,t0+0.18,t); sc=0.85+0.15*kk
            avatar(d,kind,70,y+60)
            bw=540; bh=215
            d.rounded_rectangle([130,y-24,130+bw,y-24+bh],36,fill=(34,40,74),outline=col,width=4)
            d.text((156,y-10),name,font=F(26),fill=col)
            for j,ln in enumerate(lines): d.text((156,y+38+j*56),ln,font=F(40 if len(ln)<24 else 34),fill=(255,255,255))
            # key number callout
            if t0<=t<t0+2.4+(1.2 if i==2 else 0):
                pill(d,key,(W/2,1150),int(78*(1.2-0.2*ss(t0,t0+0.2,t))),(255,255,255),(17,17,17))
        if t>=13.7:
            kk=ss(13.7,13.9,t)
            big(d,'WHO WORKS HARDEST?',(W/2,1010),int(56*(1.2-0.2*kk)),(255,255,255),stroke=8)
            for j,(lbl,col) in enumerate((('HEART',(255,70,90)),('BRAIN',(255,140,210)),('STOMACH',(255,170,60)))):
                pill(d,lbl,(130+j*230,1130),34,(17,17,17),col)
    im.save(f'fr/{f:04d}.png')
print('ok')
rng=np.random.default_rng(2); sr=44100; n=int(DUR*sr); tt=np.arange(n)/sr; au=np.zeros(n)
def hit(ct,fr,g,dec,L=0.3):
    i=int(ct*sr); N=int(L*sr); e=np.exp(-np.arange(N)/(dec*sr)); seg=au[i:i+N]; au[i:i+N]+=g*np.sin(2*np.pi*(fr-50*np.arange(N)/N)*np.arange(N)/sr)[:len(seg)]*e[:len(seg)]
hit(0.0,90,1.0,0.07,0.5)
for k,bt in enumerate(np.arange(0.2,16.2,0.8)):
    hit(bt,55,0.35,0.05,0.25); hit(bt+0.25,50,0.25,0.05,0.25)   # heartbeat bed
for c,fr in ((2.0,700),(6.1,520),(10.4,430),(13.7,600)): hit(c,fr,0.35,0.04,0.2)
for c in (1.4,5.7,10.0): hit(c,900,0.15,0.03,0.12)
au*=np.minimum(1,(DUR-tt)/0.5); au=au/np.max(np.abs(au))*0.8
w=wave.open('a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((au*32767).astype(np.int16).tobytes()); w.close()
