import numpy as np, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
rng=np.random.default_rng(11); W,H=1080,1920
F=lambda s:ImageFont.truetype('/root/faceless-shorts/finger/fonts/Inter-Black.otf',s)
acc=np.zeros((H,W),np.float32)
def tooth_mask(w,h,kind):
    s=Image.new('L',(w*3,h*3),0); d=ImageDraw.Draw(s)
    cw=w*3; ch=h*3
    # crown (top 45%) rounded, roots below tapering
    d.rounded_rectangle([cw*0.12,ch*0.03,cw*0.88,ch*0.50],radius=cw*0.30,fill=255)
    if kind==0: d.polygon([(cw*0.25,ch*0.45),(cw*0.75,ch*0.45),(cw*0.55,ch*0.98),(cw*0.45,ch*0.98)],fill=200)
    else:
        d.polygon([(cw*0.15,ch*0.45),(cw*0.48,ch*0.45),(cw*0.30,ch*0.98)],fill=200); d.polygon([(cw*0.52,ch*0.45),(cw*0.85,ch*0.45),(cw*0.70,ch*0.98)],fill=200)
    a=np.asarray(s.resize((w,h),Image.LANCZOS)).astype(np.float32)/255
    # inner "pulp" darker + enamel rim
    inner=gaussian_filter(a,max(1,w*0.12)); rim=np.clip(a-inner*0.7,0,1)
    return np.clip(a*0.45+rim*0.9,0,1)
def stamp(x,y,w,h,ang,k,gain):
    m=tooth_mask(w,h,k); im=Image.fromarray((m*255).astype(np.uint8)).rotate(ang,expand=True,resample=Image.BICUBIC)
    a=np.asarray(im).astype(np.float32)/255*gain; hh,ww=a.shape
    x0=int(x-ww/2); y0=int(y-hh/2); xs=max(0,x0); ys=max(0,y0); xe=min(W,x0+ww); ye=min(H,y0+hh)
    if xe>xs and ye>ys: acc[ys:ye,xs:xe]+=a[ys-y0:ye-y0,xs-x0:xe-x0]
cx,cy=W/2,800
n=0; biteY=cy
for sg in (-1,1):
    for i in range(16):
        t=(i/15-0.5)*2.5; s2=math.sin(t)**2
        x=cx+math.sin(t)*500; y=biteY+sg*70-150*s2
        ang=(180 if sg<0 else 0)+(math.degrees(t)*0.45 if sg<0 else -math.degrees(t)*0.45)
        stamp(x,y,64,140,ang,i%2,0.62); n+=1
# crammed growth in the lower right jaw
gx,gy=cx+230,biteY+390
while n<232:
    r=210*math.sqrt(rng.random()); a=rng.random()*6.283
    x=gx+math.cos(a)*r*1.0; y=gy+math.sin(a)*r*0.8
    w=int(rng.uniform(30,48)); h=int(w*rng.uniform(1.5,2.1)); stamp(x,y,w,h,rng.uniform(0,360),int(rng.integers(0,2)),rng.uniform(0.40,0.62)); n+=1
# faint jawbone cloud
yy,xx=np.mgrid[0:H,0:W]
ring=np.abs(np.hypot((xx-cx)/560,(yy-(biteY+300))/520)-1.0)
bone=np.exp(-(ring/0.10)**2)*0.20/(1+np.exp(-(yy-biteY-60)/25))+np.exp(-(np.hypot((xx-gx)/260,(yy-gy)/215)-1.0)**2/0.002)*0.45
acc2=np.clip(acc,0,1.6)
lum=acc2/1.6
glow=gaussian_filter(lum,18)
v=np.clip(lum*0.95+glow*0.9+bone,0,1.4)
# x-ray blue palette
rgb=np.stack([v**1.3*0.62,v**1.0*0.88,v**0.85*1.0],-1)
bg=np.array([3,9,20],np.float32)/255
vig=np.clip(1-(((xx-cx)/900)**2+((yy-H*0.45)/1300)**2),0,1)[...,None]
out=np.clip((bg+rgb)*vig,0,1)
im=Image.fromarray((out*255).astype(np.uint8))
im.save('base.jpg',quality=94)
def pill(d,txt,xy,size,fg,bg_,pad=38):
    f=F(size); w=d.textlength(txt,font=f); x,y=xy
    d.rounded_rectangle([x-w/2-pad,y-size*0.75,x+w/2+pad,y+size*0.55],size*0.28,fill=bg_); d.text((x-w/2,y-size*0.62),txt,font=f,fill=fg)
o=im.copy(); d=ImageDraw.Draw(o); t="232"; f=F(600); w=d.textlength(t,font=f)
d.text((W/2-w/2+12,1262),t,font=f,fill=(0,0,0),stroke_width=30,stroke_fill=(0,0,0))
d.text((W/2-w/2,1250),t,font=f,fill=(255,36,48),stroke_width=16,stroke_fill=(255,255,255))
pill(d,'TEETH. ONE BOY.',(W/2,1880),80,(255,255,255),(190,16,24)); pill(d,'DOCTORS COULDN\'T BELIEVE IT',(W/2,150),52,(17,17,17),(255,212,59))
o.save('open2.jpg',quality=93)
th=im.copy(); d=ImageDraw.Draw(th)
f=F(520); w=d.textlength('232',font=f); d.text((W/2-w/2,1020),'232',font=f,fill=(255,36,48),stroke_width=20,stroke_fill=(0,0,0))
f=F(330); w=d.textlength('TEETH',font=f); d.text((W/2-w/2,1500),'TEETH',font=f,fill=(255,255,255),stroke_width=18,stroke_fill=(0,0,0))
pill(d,'ONE MOUTH',(W/2,190),66,(17,17,17),(255,212,59)); th.save('thumb2.jpg',quality=93)
c=Image.new('RGB',(W*2,H)); c.paste(o,(0,0)); c.paste(th,(W,0)); c.resize((1080,960)).save('both2.jpg')
