import json, numpy as np, soundfile as sf, subprocess
SR=44100; DUR=132.8; N=int(DUR*SR)
S=json.load(open("schedule.json"))
def load(p):
    a,sr=sf.read(p,dtype='float32')
    if a.ndim>1: a=a.mean(1)
    if sr!=SR: a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a).astype(np.float32)
    return a
def put(buf,a,t,g=1.0):
    i=int(t*SR); j=min(N,i+len(a)); buf[i:j]+=a[:j-i]*g
vo=np.zeros(N,np.float32)
for o in S:
    a=load(f"vo/{o['n']:02d}.wav"); a=a/np.max(np.abs(a))*0.89; put(vo,a,o["vo"])
SFX=json.load(open("sfx_cues.json"))
fx=np.zeros(N,np.float32)
for name,t,g in SFX: put(fx,load(f"sfx/{name}.wav"),t,g)
subprocess.run(["ffmpeg","-y","-loglevel","error","-stream_loop","-1","-i","../music/numbers_temporex.mp3","-t",str(DUR),"-ac","1","-ar",str(SR),"music_full.wav"],check=True)
mu=load("music_full.wav")[:N]; mu=np.pad(mu,(0,N-len(mu)))
rv=np.sqrt(np.mean(vo[np.abs(vo)>0.02]**2)); rm=np.sqrt(np.mean(mu**2))
mu*= (rv*10**(-14/20))/rm
f=int(1.5*SR); mu[-f:]*=np.linspace(1,0,f); fx[-f:]*=np.linspace(1,0,f)
mix=vo+mu+fx; pk=np.max(np.abs(mix)); mix=mix/pk*0.95 if pk>0.95 else mix
sf.write("mix.wav",np.stack([mix,mix],1),SR)
print("music rms first/last sec:",np.sqrt(np.mean(mu[:SR]**2)),np.sqrt(np.mean(mu[-SR*2:-SR]**2)),"peak",pk)
