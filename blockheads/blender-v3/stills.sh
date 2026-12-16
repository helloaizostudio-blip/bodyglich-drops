#!/bin/bash
# quick low-res stills of every shot (or the ones named) for checking poses and framing
cd "$(dirname "$0")"; mkdir -p chk
for s in ${@:-s01 s02 s03 s04 s05 s06 s07 s08a s08b s09 s10 s11a s11b s12 s13 s13b s14 s15 s16 s17 s18 s19 s20 s21 s22}; do
  rng=$(python3 -c "
import json,subprocess,sys
L=json.loads(subprocess.run(['python3','ep.py','list'],capture_output=True,text=True).stdout.strip().splitlines()[-1])
d={n:(a,b) for n,a,b in L}; a,b=d['$s']; print('%d,%d,%d'%(a+int((b-a)*0.3),a+int((b-a)*0.62),b-3))")
  BH_RES=50 BH_SAMPLES=3 BH_NOBLUR=1 BH_OUT=chk python3 ep.py $s abs $rng 2>&1 | grep -E 'Error|Traceback|File "/home/claude/work/ep' | head -5
done
python3 - <<'P'
import glob,re
from PIL import Image
fs=sorted(glob.glob('chk/still_*.png'), key=lambda f:int(re.search(r'_(\d+)\.png',f).group(1)))
ims=[Image.open(f).convert('RGB') for f in fs]
w,h=ims[0].size; cols=9
import math
rows=math.ceil(len(ims)/cols)
sh=Image.new('RGB',(cols*w,rows*h))
for i,im in enumerate(ims): sh.paste(im,((i%cols)*w,(i//cols)*h))
sh.save('chk/sheet.jpg',quality=80); print(len(ims), sh.size)
P
