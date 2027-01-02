import numpy as np, math, os, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=720,1280; FPS=30; DUR=13.5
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
    rng2=np.random.default_rng(11)
    for k in range(46):
        x0=W/2-40+(k-23)*3.2; ph=rng2.uniform(0,6.28); am=rng2.uniform(10,34); fr=rng2.uniform(0.008,0.014)
        pts=[(x0+am*math.sin(y*fr+ph+t*1.3)*(0.3+y/900)+ (y/900)*(k-23)*2.5,y) for y in range(150,900,10)]
        d.line(pts,fill=(255,int(150+rng2.uniform(-30,40)),int(60+rng2.uniform(0,30))),width=4)
    g1=L.filter(ImageFilter.GaussianBlur(22)); g2=L.filter(ImageFilter.GaussianBlur(6))
    a=np.asarray(L).astype(np.float32)*0.9+np.asarray(g1).astype(np.float32)*0.8+np.asarray(g2).astype(np.float32)*0.25
    R=Image.new('RGB',(W,H),(0,0,0)); rd=ImageDraw.Draw(R); rx=W-140
    px=750/5.627
    rd.line([rx,150,rx,900],fill=(120,200,255),width=4)
    for k in range(0,6):
        yk=150+k*px; rd.line([rx,yk,rx+34,yk],fill=(120,200,255),width=4); rd.text((rx+42,yk-14),f'{k} m',font=F(24),fill=(160,220,255))
    return a+np.asarray(R).astype(np.float32)*0.9
def big(d,txt,xy,size,fill,stroke=12):
    f=F(size); w=d.textlength(txt,font=f); d.text((xy[0]-w/2,xy[1]),txt,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0))
def pill(d,txt,xy,size,fg,bg_,pad=24):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg_); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
CAPS=[(0,T(2.7),'OF HAIR'),(T(2.8),T(6.95),'XIE QIUPING|GROWING SINCE 1973'),(T(7.3),T(9.4),'GUINNESS: 2004'),(T(9.6),T(12.1),'STILL THE LONGEST'),(T(12.3),DUR,'BEAUTIFUL OR GROSS?')]
os.makedirs('fr',exist_ok=True)
def bgf():
    top=np.array([4,8,26]); bot=np.array([14,6,34]); g=(yy/H)[...,None]; return (top*(1-g)+bot*g).astype(np.float32)
BG=bgf()
for f in range(int(DUR*FPS)):
    t=f/FPS
    a=BG.copy()+tail_img(1.0,t)
    sh=(1-ss(0,0.4,t))*10; ox=int(math.sin(t*90)*sh); oy=int(math.cos(t*77)*sh)
    if ox or oy: a=np.roll(a,(oy,ox),(0,1))
    a*=(1+0.3*(1-ss(0,0.1,t)))
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    if t<1.7:
        s=1.06-0.06*ss(0,0.25,t)
        big(d,'5.6 METERS',(W/2,930),int(104*s),(255,36,48),stroke=int(12*s))
        pill(d,'GROWING SINCE AGE 13',(W/2,1110),30,(255,255,255),(190,16,24))
    pill(d,'GUINNESS WORLD RECORD',(W/2,70),26,(17,17,17),(255,212,59),pad=18)
    if t>=1.7: big(d,'5.6 METERS',(W/2,100),70,(255,255,255),stroke=8)
    for (c0,c1,txt) in CAPS:
        if c0<=t<c1 and t>=1.7:
            lines=txt.split('|'); fs=62 if len(lines)==1 else 54
            for j,ln in enumerate(lines):
                kk=ss(c0,c0+0.12,t); big(d,ln,(W/2,940+j*70),int(fs*(1.12-0.12*kk)),(255,212,59) if 'GROSS' in ln else (255,255,255),stroke=9)
    if t>=T(12.3):
        pill(d,'BEAUTIFUL',(190,1190),38,(17,17,17),(90,255,140)); pill(d,'GROSS',(540,1190),38,(255,255,255),(220,30,50))
    im.save(f'fr/{f:04d}.png')
print('frames ok')
sr=44100; n=int(DUR*sr); tt=np.arange(n)/sr; au=np.zeros(n)
def hit(ct,fr,g,dec,L=0.3):
    i=int(ct*sr); N=int(L*sr); e=np.exp(-np.arange(N)/(dec*sr)); seg=au[i:i+N]; au[i:i+N]+=g*np.sin(2*np.pi*(fr-50*np.arange(N)/N)*np.arange(N)/sr)[:len(seg)]*e[:len(seg)]
hit(0,70,1.0,0.08,0.6)
for b in np.arange(0.8,DUR,0.8): hit(b,55,0.3,0.05,0.25)
for c in (T(2.8),T(7.3),T(9.6),T(12.3)): hit(c,500,0.35,0.04,0.2)
au*=np.minimum(1,(DUR-tt)/0.5); au=au/np.max(np.abs(au))*0.8
w=wave.open('a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((au*32767).astype(np.int16).tobytes()); w.close()
