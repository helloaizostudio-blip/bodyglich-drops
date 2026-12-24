import numpy as np, math, os, wave
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
W,H=720,1280; FPS=30; DUR=14.0
base=Image.open('base.jpg').convert('RGB'); BW,BH=base.size
gx,gy=770,1190
F=lambda s:ImageFont.truetype('/root/faceless-shorts/finger/fonts/Inter-Black.otf',int(s))
yy,xx=np.mgrid[0:H,0:W]
def pill(d,txt,xy,size,fg,bg,pad=26):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
def big(d,txt,xy,size,fill,stroke=14,sc=1.0):
    f=F(size*sc); w=d.textlength(txt,font=f); x,y=xy
    d.text((x-w/2,y),txt,font=f,fill=fill,stroke_width=int(stroke*sc),stroke_fill=(0,0,0))
def ss(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
os.makedirs('fr',exist_ok=True)
for f in range(int(DUR*FPS)):
    t=f/FPS
    z=1.0+0.55*ss(1.2,9.5,t)+0.12*ss(0,0.4,t)*(1-ss(0.4,1.2,t))*0  # slow push to the growth
    # focus drifts from centre to cluster
    k=ss(1.2,6.0,t); fx=BW/2+(gx-BW/2)*k*0.85; fy=BH*0.5+(gy-BH*0.5)*k*0.85
    cw=BW/z; ch=BH/z
    sh=(1-ss(0,0.5,t))*18
    ox=math.sin(t*90)*sh; oy=math.cos(t*77)*sh
    x0=min(max(fx-cw/2+ox,0),BW-cw); y0=min(max(fy-ch/2+oy,0),BH-ch)
    im=base.resize((W,H),Image.BICUBIC,box=(x0,y0,x0+cw,y0+ch))
    a=np.asarray(im).astype(np.float32)
    # pulse cluster + flicker
    cxp=(gx-x0)/cw*W; cyp=(gy-y0)/ch*H; rr=230/cw*W
    m=np.exp(-(np.hypot(xx-cxp,yy-cyp)/rr)**2)
    pul=1+0.35*math.sin(t*7)*ss(0.8,2.0,t)
    a*= (1+(pul-1)*m)[...,None]
    a*= (1+0.10*math.sin(t*50))  # xray flicker
    a*= (1.0+0.8*(1-ss(0,0.12,t)))  # frame-1 flash
    a+= (np.random.default_rng(f).random((H,W,1))*10)  # grain
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    # number: giant at start, flies to top pill
    s=ss(1.9,2.6,t)
    if s<1:
        pop=1+0.12*(1-ss(0,0.25,t))
        yb=(800-650*s)
        fs=320*(1-0.62*s)*pop
        big(d,'232',(W/2,yb),fs,(255,36,48),stroke=16/1.0*(1-0.5*s),sc=1.0)
        if t<2.2: pill(d,'TEETH. ONE BOY.',(W/2,1250),56,(255,255,255),(190,16,24))
    else:
        pill(d,'232 TEETH',(W/2,120),64,(255,255,255),(190,16,24))
    def cap(a0,a1,txt,col,y=900,sz=88,bg=None):
        if a0<=t<a1:
            kk=min(1,(t-a0)/0.15); size=sz*(1.3-0.3*kk)
            lines=txt.split('\n'); yy_=y
            for ln in lines:
                big(d,ln,(W/2,yy_),size,col,stroke=10); yy_+=size*1.1
    cap(2.7,4.1,'FROM ONE\nTEENAGER',(255,255,255))
    cap(4.2,6.5,'7 HOURS\nOF SURGERY',(255,212,59))
    cap(6.6,8.4,'A JAW GROWTH\nGREW TEETH',(150,230,255),sz=76)
    cap(8.5,10.4,'200+ TINY\nTEETH',(255,90,90))
    cap(10.5,12.3,'NORMAL MOUTH\n= 32',(150,230,255),sz=80)
    if t>=12.35:
        kk=min(1,(t-12.35)/0.15)
        pill(d,'REAL OR FAKE?',(W/2,1010),int(74*(1.25-0.25*kk)),(255,255,255),(17,17,17))
        if t>13.0: pill(d,'REAL',(W/2-140,1150),60,(17,17,17),(75,227,138)); pill(d,'FAKE',(W/2+140,1150),60,(255,255,255),(255,77,77))
    im.save(f'fr/{f:04d}.png')
print('frames')
rng=np.random.default_rng(5); sr=44100; n=int(DUR*sr); tt=np.arange(n)/sr; au=np.zeros(n)
f0=55*(2**(tt/4.0)); au+=0.10*np.sin(2*np.pi*np.cumsum(f0)/sr)*(0.3+tt/DUR)
au+=0.04*gaussian_filter(rng.standard_normal(n),3)*(0.5+0.5*np.abs(np.sin(tt*1.7)))
def hit(ct,fr=110,g=0.8,dec=0.05,L=0.3):
    i=int(ct*sr); N=int(L*sr); e=np.exp(-np.arange(N)/(dec*sr)); au[i:i+N]+=g*np.sin(2*np.pi*(fr-60*np.arange(N)/N)*np.arange(N)/sr)*e[:len(au[i:i+N])]
hit(0.0,90,1.0,0.07,0.5); hit(0.86,140,0.5)
for c in (2.7,4.2,6.6,8.5,10.5,12.35): hit(c,120,0.6)
for i in range(int(2.2*sr)): pass
au*=np.minimum(1,(DUR-tt)/0.5); au=au/np.max(np.abs(au))*0.8
w=wave.open('a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((au*32767).astype(np.int16).tobytes()); w.close()
