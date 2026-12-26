import numpy as np, math, os, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=720,1280; FPS=30; DUR=16.9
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
    cx,cy=W/2+math.sin(t*1.3)*14,470+math.sin(t*2.1)*10
    ang=math.sin(t*1.7)*0.06
    def R(p): 
        x,y=p[0]-cx,p[1]-cy; return (cx+x*math.cos(ang)-y*math.sin(ang),cy+x*math.sin(ang)+y*math.cos(ang))
    hull=[(cx-150*s,cy),(cx+170*s,cy-10*s),(cx+110*s,cy+55*s),(cx-100*s,cy+55*s)]
    d.polygon([R(p) for p in hull],fill=(255,170,60))
    d.polygon([R(p) for p in [(cx-20*s,cy),(cx-20*s,cy-110*s),(cx+60*s,cy-10*s)]],fill=(255,230,170))
    d.rectangle([R((cx-60*s,cy-60*s)),R((cx+10*s,cy-4*s))],fill=(255,120,40))
    g1=L.filter(ImageFilter.GaussianBlur(40*s)); g2=L.filter(ImageFilter.GaussianBlur(12*s))
    a=np.asarray(L).astype(np.float32)*0.95+np.asarray(g1).astype(np.float32)*1.4+np.asarray(g2).astype(np.float32)*0.5
    # water reflection line + waves
    W2=Image.new('RGB',(W,H),(0,0,0)); wd=ImageDraw.Draw(W2)
    for k in range(14):
        y=cy+70*s+k*26; amp=10+k
        wd.line([(x,y+math.sin(x/38+t*2+k)*amp*0.3) for x in range(0,W,12)],fill=(30,110,170),width=3)
    return a+np.asarray(W2).astype(np.float32)*0.8
def big(d,txt,xy,size,fill,stroke=12):
    f=F(size); w=d.textlength(txt,font=f); d.text((xy[0]-w/2,xy[1]),txt,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0))
def pill(d,txt,xy,size,fg,bg_,pad=24):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg_); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
CAPS=[(0,T(2.7),'ADRIFT'),(T(2.8),T(6.3),'JOSÉ ALVARENGA|FISHING BOAT'),(T(6.6),T(10.45),'RAINWATER. RAW FISH.|TURTLES. BIRDS.'),(T(10.8),T(14.5),'JAN 2014|MARSHALL ISLANDS'),(T(14.8),T(16.4),'SOME STILL DOUBT IT'),(T(16.5),DUR,'TRUE OR FAKE?')]
D0,D1=0.9,T(14.4)
os.makedirs('fr',exist_ok=True)
def sea(k):
    top=np.array([4,8,24])*(1-k)+np.array([20,50,80])*k
    bot=np.array([4,14,36])*(1-k)+np.array([30,90,120])*k
    g=(yy/H)[...,None]; return (top*(1-g)+bot*g).astype(np.float32)
for f in range(int(DUR*FPS)):
    t=f/FPS
    p=ss(D0,D1,t); day=int(round(438*p))
    a=sea(p)
    sc=1.0+0.08*math.sin(t*2)+0.2*(1-ss(0,0.3,t))
    a=a+tail_img(0.8*sc,t)
    sh=(1-ss(0,0.4,t))*10; ox=int(math.sin(t*90)*sh); oy=int(math.cos(t*77)*sh)
    if ox or oy: a=np.roll(a,(oy,ox),(0,1))
    a*=(1+0.3*(1-ss(0,0.1,t)))
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    if t<1.7:
        s=1.06-0.06*ss(0,0.25,t)
        big(d,'438 DAYS',(W/2,690),int(106*s),(255,36,48),stroke=int(13*s))
        pill(d,'LOST AT SEA. SURVIVED.',(W/2,870),30,(255,255,255),(190,16,24))
    pill(d,'DAYS ADRIFT',(W/2,70),26,(17,17,17),(255,212,59),pad=18)
    if t>=1.7:
        big(d,f'DAY {day}',(W/2,100),70,(90,255,140) if day>=438 else (255,255,255),stroke=8)
    for (c0,c1,txt) in CAPS:
        if c0<=t<c1 and t>=1.7:
            lines=txt.split('|'); fs=62 if len(lines)==1 else 54
            for j,ln in enumerate(lines):
                kk=ss(c0,c0+0.12,t); big(d,ln,(W/2,900+j*70),int(fs*(1.12-0.12*kk)),(255,212,59) if 'FAKE' in ln else (255,255,255),stroke=9)
    if t>=T(16.5):
        pill(d,'TRUE',(200,1100),44,(17,17,17),(90,255,140)); pill(d,'FAKE',(520,1100),44,(255,255,255),(220,30,50))
    im.save(f'fr/{f:04d}.png')
print('frames ok')
sr=44100; n=int(DUR*sr); tt=np.arange(n)/sr; au=np.zeros(n)
def hit(ct,fr,g,dec,L=0.3):
    i=int(ct*sr); N=int(L*sr); e=np.exp(-np.arange(N)/(dec*sr)); seg=au[i:i+N]; au[i:i+N]+=g*np.sin(2*np.pi*(fr-50*np.arange(N)/N)*np.arange(N)/sr)[:len(seg)]*e[:len(seg)]
hit(0,70,1.0,0.08,0.6)
nz=np.convolve(np.random.default_rng(1).standard_normal(n),np.ones(200)/200,'same')
au+=nz*(0.6+0.4*np.sin(tt*0.8))*14
for b in np.arange(1.0,T(14.4),2.4): hit(b,48,0.35,0.15,0.5)
hit(T(14.0),45,1.0,0.1,0.7); hit(T(16.5),600,0.3,0.04,0.2)
au*=np.minimum(1,(DUR-tt)/0.5); au=au/np.max(np.abs(au))*0.8
w=wave.open('a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((au*32767).astype(np.int16).tobytes()); w.close()
