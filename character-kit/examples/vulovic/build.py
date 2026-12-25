import numpy as np, math, os, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=720,1280; FPS=30; DUR=14.7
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
def tail_img(s):
    L=Image.new('RGB',(W,H),(0,0,0)); d=ImageDraw.Draw(L)
    cx,cy=W/2,470
    # fuselage tail chunk: tapered body + fin
    body=[(cx-170*s,cy-60*s),(cx+90*s,cy-34*s),(cx+190*s,cy-8*s),(cx+190*s,cy+20*s),(cx+90*s,cy+46*s),(cx-170*s,cy+70*s)]
    d.polygon(body,fill=(255,120,40))
    d.polygon([(cx+60*s,cy-30*s),(cx+190*s,cy-190*s),(cx+215*s,cy-190*s),(cx+190*s,cy-10*s)],fill=(255,90,30))
    for k in range(5): d.ellipse([cx-120*s+k*50*s,cy-20*s,cx-100*s+k*50*s,cy],fill=(255,230,150))
    g1=L.filter(ImageFilter.GaussianBlur(40*s)); g2=L.filter(ImageFilter.GaussianBlur(12*s))
    a=np.asarray(L).astype(np.float32)*0.95+np.asarray(g1).astype(np.float32)*1.5+np.asarray(g2).astype(np.float32)*0.5
    return a
def big(d,txt,xy,size,fill,stroke=12):
    f=F(size); w=d.textlength(txt,font=f); d.text((xy[0]-w/2,xy[1]),txt,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0))
def pill(d,txt,xy,size,fg,bg_,pad=24):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg_); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
CAPS=[(0,T(4.05),'NO PARACHUTE'),(T(4.05),T(6.42),'VESNA VULOVIĆ|FLIGHT ATTENDANT'),(T(6.42),T(10.12),'EXPLOSION. 1972.'),(T(10.12),T(12.68),'PINNED BY|A FOOD CART'),(T(12.68),T(13.88),'SHE SURVIVED'),(T(13.88),DUR,'LUCK OR FAKE?')]
FALL0,FALL1=0.9,T(12.6)
os.makedirs('fr',exist_ok=True)
hero_cache={}
for f in range(int(DUR*FPS)):
    t=f/FPS
    p=ss(FALL0,FALL1,t); alt=int(round(33330*(1-p)))
    a=sky(t,p**2)
    # speed streaks (upward motion = falling)
    S=Image.new('RGB',(W,H),(0,0,0)); sd=ImageDraw.Draw(S)
    fast=1-0.85*ss(FALL1-1,FALL1+0.2,t)
    for (x,y,l,v) in streaks:
        yy2=(y-t*v*fast)%(H+400)-200
        sd.line([x,yy2,x,yy2+l*0.5],fill=(150,170,230),width=2)
    a=a+np.asarray(S).astype(np.float32)*0.45
    sc=1.0+0.12*math.sin(t*3)+0.5*(1-ss(0,0.3,t))*0.4
    rot=math.sin(t*2.2)*0.0
    key=round(sc,2)
    h=tail_img(0.8*sc)
    a=a+h*(1-ss(FALL1,FALL1+0.6,t)*0.5)
    sh=(1-ss(0,0.4,t))*10; ox=int(math.sin(t*90)*sh); oy=int(math.cos(t*77)*sh)
    if ox or oy: a=np.roll(a,(oy,ox),(0,1))
    a*=(1+0.3*(1-ss(0,0.1,t)))
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    # explosion flash at 'explosion' word
    te=T(6.64)
    if te<=t<te+0.25:
        ov=Image.new('RGB',(W,H),(255,200,120)); im=Image.blend(im,ov,0.5*(1-(t-te)/0.25)); d=ImageDraw.Draw(im)
    # big number frame 1 -> top counter
    if t<1.7:
        s=1.06-0.06*ss(0,0.25,t)
        big(d,'33,330 FT',(W/2,690),int(112*s),(255,36,48),stroke=int(12*s))
        pill(d,'NO PARACHUTE. SHE SURVIVED.',(W/2,860),30,(255,255,255),(190,16,24))
    pill(d,'ALTITUDE',(W/2,70),26,(17,17,17),(255,212,59),pad=18)
    ac=(255,255,255) if t<T(12.7) else (90,255,140)
    if t>=1.7 or True:
        sz=70 if t>=1.7 else 1
        if t>=1.7: big(d,f'{alt:,} FT' if t<T(12.68) else '0 FT. ALIVE.',(W/2,100),sz,ac,stroke=8)
    # caption
    for (c0,c1,txt) in CAPS:
        if c0<=t<c1 and t>=1.7:
            lines=txt.split('|'); fs=62 if len(lines)==1 else 54
            for j,ln in enumerate(lines):
                kk=ss(c0,c0+0.12,t); big(d,ln,(W/2,900+j*70),int(fs*(1.12-0.12*kk)),(255,255,255) if 'FAKE' not in ln else (255,212,59),stroke=9)
    if t>=T(13.88):
        kk=ss(T(13.88),T(13.88)+0.2,t)
        pill(d,'LUCK',(200,1100),44,(17,17,17),(90,255,140)); pill(d,'FAKE',(520,1100),44,(255,255,255),(220,30,50))
    im.save(f'fr/{f:04d}.png')
print('frames ok')
sr=44100; n=int(DUR*sr); tt=np.arange(n)/sr; au=np.zeros(n)
def hit(ct,fr,g,dec,L=0.3):
    i=int(ct*sr); N=int(L*sr); e=np.exp(-np.arange(N)/(dec*sr)); seg=au[i:i+N]; au[i:i+N]+=g*np.sin(2*np.pi*(fr-50*np.arange(N)/N)*np.arange(N)/sr)[:len(seg)]*e[:len(seg)]
hit(0,70,1.0,0.08,0.6)
# wind: filtered noise rising then dropping
nz=np.random.default_rng(1).standard_normal(n); k=np.ones(40)/40; nz=np.convolve(nz,k,'same')
env=np.clip((tt-0.3)/3,0,1)*(1-np.clip((tt-T(12.6))/0.6,0,1))
au+=nz*env*3.0
hit(T(6.64),60,1.1,0.12,0.8)
nz2=np.random.default_rng(2).standard_normal(n)*np.exp(-np.clip(tt-T(6.64),0,9)/0.25)*(tt>=T(6.64))*0.5; au+=nz2
hit(T(12.64),45,1.0,0.1,0.7)
for c in (T(13.88),): hit(c,600,0.3,0.04,0.2)
au*=np.minimum(1,(DUR-tt)/0.5); au=au/np.max(np.abs(au))*0.8
w=wave.open('a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((au*32767).astype(np.int16).tobytes()); w.close()
