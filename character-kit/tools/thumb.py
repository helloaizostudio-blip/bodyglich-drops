import sys, argparse
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
ap=argparse.ArgumentParser(); ap.add_argument('frame'); ap.add_argument('out'); ap.add_argument('--big',required=True); ap.add_argument('--small',default='')
ap.add_argument('--zoom',type=float,default=1.3); ap.add_argument('--cx',type=float,default=0.5); ap.add_argument('--cy',type=float,default=0.45); ap.add_argument('--accent',default='#FF2D2D')
a=ap.parse_args()
im=Image.open(a.frame).convert('RGB'); W,H=1080,1920; im=im.resize((W,H))
cw,ch=W/a.zoom,H/a.zoom; x0=min(max(a.cx*W-cw/2,0),W-cw); y0=min(max(a.cy*H-ch/2,0),H-ch)
im=im.crop((int(x0),int(y0),int(x0+cw),int(y0+ch))).resize((W,H),Image.LANCZOS)
im=ImageEnhance.Contrast(im).enhance(1.25); im=ImageEnhance.Color(im).enhance(1.3); im=ImageEnhance.Sharpness(im).enhance(1.6)
# bottom + top darkening for text legibility
ov=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov)
for y in range(H):
    t=max(0,(y-H*0.55)/(H*0.45)); t2=max(0,(H*0.22-y)/(H*0.22))
    d.line([(0,y),(W,y)],fill=(0,0,0,int(210*t**1.2+120*t2)))
im=Image.alpha_composite(im.convert('RGBA'),ov).convert('RGB'); d=ImageDraw.Draw(im)
import os
F=os.environ.get('THUMB_FONT','/root/faceless-shorts/finger/fonts/Inter-Black.otf')
def fit(txt,maxw,start):
    s=start
    while s>40:
        f=ImageFont.truetype(F,s); 
        if d.textlength(txt,font=f)<=maxw: return f
        s-=6
    return ImageFont.truetype(F,40)
def stroke_text(y,txt,fill,maxw,start,stroke=14):
    f=fit(txt,maxw,start); w=d.textlength(txt,font=f)
    d.text(((W-w)/2,y),txt,font=f,fill=fill,stroke_width=stroke,stroke_fill='black')
    return f.size
lines=a.big.split('|'); y=1180
for i,l in enumerate(lines):
    s=stroke_text(y,l,'#FFE14A' if i==0 else '#FFFFFF',W-90,330 if len(lines)==1 else 250); y+=int(s*1.05)
if a.small:
    f=ImageFont.truetype(F,64); w=d.textlength(a.small,font=f); px=(W-w-70)/2
    d.rounded_rectangle((px,y+20,px+w+70,y+120),radius=50,fill=a.accent); d.text((px+35,y+32),a.small,font=f,fill='white')
im.save(a.out,quality=92); print(a.out,im.size)
