import numpy as np, math, os, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=720,1280; FPS=30; DUR=14.9
F=lambda s:ImageFont.truetype('/root/faceless-shorts/finger/fonts/Inter-Black.otf',int(s))
def ss(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
T=lambda o:o/1.08+0.05
rng=np.random.default_rng(5)
streaks=[(rng.uniform(0,W),rng.uniform(0,H),rng.uniform(60,220),rng.uniform(600,1600)) for _ in range(70)]
yy,xx=np.mgrid[0:H,0:W]
def sky(t,k):
    # k 0..1 progress of fall: sky brightens toward ground
    top=np.array([4,6,20])*(1-k)+np.array([30,50,90])*k
    bot=np.array([10,16,48])*(1-k)+np.array([120,110,110])*k
    g=(yy/H)[...,None]
    return (top*(1-g)+bot*g).astype(np.float32)
def tail_img(s,t=0):
    L=Image.new('RGB',(W,H),(0,0,0)); d=ImageDraw.Draw(L)
    cx=W/2-60; y0=250; ln=450
    sway=math.sin(t*3)*5
    # lips
    d.ellipse([cx-170,y0-70,cx+170,y0+60],fill=(90,10,30),outline=(230,50,90),width=18)
    for k in range(-5,5): d.rounded_rectangle([cx+k*30,y0-62,cx+k*30+26,y0-22],6,fill=(240,240,230))
    # tongue
    d.rounded_rectangle([cx-70+sway,y0,cx+70+sway,y0+ln],70,fill=(235,95,130))
    d.line([cx+sway,y0+30,cx+sway,y0+ln-50],fill=(190,50,90),width=6)
    g1=L.filter(ImageFilter.GaussianBlur(40)); g2=L.filter(ImageFilter.GaussianBlur(12))
    a=np.asarray(L).astype(np.float32)*0.8+np.asarray(g1).astype(np.float32)*0.8+np.asarray(g2).astype(np.float32)*0.15
    R=Image.new('RGB',(W,H),(0,0,0)); rd=ImageDraw.Draw(R); rx=cx+170
    px=ln/10.1
    rd.line([rx,y0,rx,y0+ln+10],fill=(120,200,255),width=4)
    for k in range(0,11):
        yk=y0+k*px; rd.line([rx,yk,rx+(36 if k%5==0 else 22),yk],fill=(120,200,255),width=4)
        rd.text((rx+44,yk-14),str(k),font=F(26),fill=(160,220,255))
    yo=y0+9.8*px; rd.line([rx-30,yo,rx+80,yo],fill=(255,212,59),width=5)
    return a+np.asarray(R).astype(np.float32)*0.9
def big(d,txt,xy,size,fill,stroke=12):
    f=F(size); w=d.textlength(txt,font=f); d.text((xy[0]-w/2,xy[1]),txt,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0))
def pill(d,txt,xy,size,fg,bg_,pad=24):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg_); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
CAPS=[(0,T(3.3),"WORLD'S LONGEST"),(T(3.4),T(5.7),'NICK STOEBERL|GUINNESS RECORD'),(T(5.7),T(9.3),'TIP TO TOP LIP'),(T(9.3),T(11.35),'OLD: 9.8 CM'),(T(11.35),T(14.2),'HOLDS 5 DOUGHNUTS'),(T(14.2),DUR,'COOL OR CREEPY?')]
os.makedirs('fr',exist_ok=True)
def bgf():
    top=np.array([14,4,20]); bot=np.array([30,6,34]); g=(yy/H)[...,None]; return (top*(1-g)+bot*g).astype(np.float32)
BG=bgf()
for f in range(int(DUR*FPS)):
    t=f/FPS
    a=BG.copy()+tail_img(1.0,t)
    sh=(1-ss(0,0.4,t))*10; ox=int(math.sin(t*90)*sh); oy=int(math.cos(t*77)*sh)
    if ox or oy: a=np.roll(a,(oy,ox),(0,1))
    a*=(1+0.3*(1-ss(0,0.1,t)))
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    if T(11.4)<=t<T(14.2):
        for k in range(5):
            cyk=300+k*70
            d.ellipse([W/2-60-85,cyk-22,W/2-60+85,cyk+22],outline=(255,200,80),width=12)
    if t<1.7:
        s=1.06-0.06*ss(0,0.25,t)
        big(d,'10.1 CM',(W/2,790),int(112*s),(255,36,48),stroke=int(13*s))
        pill(d,'WORLD RECORD TONGUE',(W/2,960),32,(255,255,255),(190,16,24))
    pill(d,'GUINNESS WORLD RECORD',(W/2,70),26,(17,17,17),(255,212,59),pad=18)
    if t>=1.7: big(d,'10.1 CM',(W/2,100),70,(255,255,255),stroke=8)
    for (c0,c1,txt) in CAPS:
        if c0<=t<c1 and t>=1.7:
            lines=txt.split('|'); fs=62 if len(lines)==1 else 54
            for j,ln in enumerate(lines):
                kk=ss(c0,c0+0.12,t); big(d,ln,(W/2,900+j*70),int(fs*(1.12-0.12*kk)),(255,212,59) if 'CREEPY' in ln else (255,255,255),stroke=9)
    if t>=T(14.2):
        pill(d,'COOL',(200,1100),44,(17,17,17),(90,255,140)); pill(d,'CREEPY',(510,1100),44,(255,255,255),(220,30,50))
    im.save(f'fr/{f:04d}.png')
print('frames ok')
sr=44100; n=int(DUR*sr); tt=np.arange(n)/sr; au=np.zeros(n)
def hit(ct,fr,g,dec,L=0.3):
    i=int(ct*sr); N=int(L*sr); e=np.exp(-np.arange(N)/(dec*sr)); seg=au[i:i+N]; au[i:i+N]+=g*np.sin(2*np.pi*(fr-50*np.arange(N)/N)*np.arange(N)/sr)[:len(seg)]*e[:len(seg)]
hit(0,70,1.0,0.08,0.6)
for b in np.arange(0.8,DUR,0.8): hit(b,55,0.3,0.05,0.25)
for c in (T(9.3),T(11.4),T(14.2)): hit(c,500,0.35,0.04,0.2)
au*=np.minimum(1,(DUR-tt)/0.5); au=au/np.max(np.abs(au))*0.8
w=wave.open('a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((au*32767).astype(np.int16).tobytes()); w.close()
