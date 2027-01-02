import numpy as np, math, os, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=720,1280; FPS=30; DUR=13.3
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
    def digit(x,y,h,ang,col):
        d.rounded_rectangle([x-16,y-h,x+16,y],16,fill=col)
    # two hands (top) each 7 fingers fanned; two feet (bottom) each 7 toes
    for hx,ys,col,ln in ((W/2-170,500,(120,220,255),150),(W/2+170,500,(120,220,255),150),(W/2-170,820,(255,170,90),80),(W/2+170,820,(255,170,90),80)):
        d.ellipse([hx-95,ys-60,hx+95,ys+70],fill=col)
        for k in range(7):
            x=hx-84+k*28; pulse=1+0.06*math.sin(t*6+k)
            d.rounded_rectangle([x-13,ys-60-ln*pulse-(8-abs(k-3)*3),x+13,ys-40],13,fill=col)
    g1=L.filter(ImageFilter.GaussianBlur(28)); g2=L.filter(ImageFilter.GaussianBlur(9))
    return np.asarray(L).astype(np.float32)*0.7+np.asarray(g1).astype(np.float32)*0.9+np.asarray(g2).astype(np.float32)*0.2
def big(d,txt,xy,size,fill,stroke=12):
    f=F(size); w=d.textlength(txt,font=f); d.text((xy[0]-w/2,xy[1]),txt,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0))
def pill(d,txt,xy,size,fg,bg_,pad=24):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg_); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
CAPS=[(0,T(2.0),'FINGERS AND TOES'),(T(2.1),T(4.2),'DEVENDRA SUTHAR|INDIA'),(T(4.3),T(7.2),'14 FINGERS|14 TOES'),(T(7.4),T(9.85),'GUINNESS: OFFICIAL|2014'),(T(9.9),T(11.5),"TEN WASN'T ENOUGH"),(T(11.6),DUR,'SUPERPOWER OR CURSE?')]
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
        big(d,'28',(W/2,880),int(230*s),(255,36,48),stroke=int(16*s))
        pill(d,'FINGERS AND TOES. ONE MAN.',(W/2,1130),30,(255,255,255),(190,16,24))
    pill(d,'GUINNESS WORLD RECORD',(W/2,70),26,(17,17,17),(255,212,59),pad=18)
    if t>=1.7: big(d,'28 DIGITS',(W/2,100),70,(255,255,255),stroke=8)
    for (c0,c1,txt) in CAPS:
        if c0<=t<c1 and t>=1.7:
            lines=txt.split('|'); fs=62 if len(lines)==1 else 54
            for j,ln in enumerate(lines):
                kk=ss(c0,c0+0.12,t); big(d,ln,(W/2,940+j*70),int(fs*(1.12-0.12*kk)),(255,212,59) if 'CURSE' in ln else (255,255,255),stroke=9)
    if t>=T(11.6):
        pill(d,'SUPERPOWER',(195,1190),38,(17,17,17),(90,255,140)); pill(d,'CURSE',(540,1190),38,(255,255,255),(220,30,50))
    im.save(f'fr/{f:04d}.png')
print('frames ok')
sr=44100; n=int(DUR*sr); tt=np.arange(n)/sr; au=np.zeros(n)
def hit(ct,fr,g,dec,L=0.3):
    i=int(ct*sr); N=int(L*sr); e=np.exp(-np.arange(N)/(dec*sr)); seg=au[i:i+N]; au[i:i+N]+=g*np.sin(2*np.pi*(fr-50*np.arange(N)/N)*np.arange(N)/sr)[:len(seg)]*e[:len(seg)]
hit(0,70,1.0,0.08,0.6)
for b in np.arange(0.8,DUR,0.8): hit(b,55,0.3,0.05,0.25)
for c in (T(4.3),T(7.4),T(9.9),T(11.6)): hit(c,500,0.35,0.04,0.2)
au*=np.minimum(1,(DUR-tt)/0.5); au=au/np.max(np.abs(au))*0.8
w=wave.open('a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((au*32767).astype(np.int16).tobytes()); w.close()
