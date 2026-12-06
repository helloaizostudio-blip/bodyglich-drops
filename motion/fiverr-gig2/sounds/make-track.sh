#!/bin/sh
# Original energetic bed, 128 BPM (beat 0.46875s), A minor: Am - F - C - G, one chord per bar (1.875s).
B=0.46875; BAR=1.875
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='
 gte(t,0.94)*0.9*sin(2*PI*(48+110*exp(-mod(t,$B)*35))*mod(t,$B))*exp(-mod(t,$B)*7)
+gte(t,0.94)*0.16*(random(0)*2-1)*exp(-mod(t+$B/2,$B)*45)
+gte(t,3.0)*0.10*(random(1)*2-1)*exp(-mod(t,$B/2)*90)
+gte(t,3.0)*0.32*(random(2)*2-1)*exp(-mod(t+$B,2*$B)*22)*lt(mod(t+$B,2*$B),0.18)
+0.22*sgn(sin(2*PI*if(lt(mod(t,4*$BAR),$BAR),55,if(lt(mod(t,4*$BAR),2*$BAR),43.65,if(lt(mod(t,4*$BAR),3*$BAR),65.41,49)))*t))*exp(-mod(t,$B/2)*6)*gte(t,0.94)
+0.06*(sin(2*PI*if(lt(mod(t,4*$BAR),$BAR),440,if(lt(mod(t,4*$BAR),2*$BAR),349.23,if(lt(mod(t,4*$BAR),3*$BAR),523.25,392)))*t)+sin(2*PI*if(lt(mod(t,4*$BAR),$BAR),523.25,if(lt(mod(t,4*$BAR),2*$BAR),440,if(lt(mod(t,4*$BAR),3*$BAR),659.25,493.88)))*t)+sin(2*PI*if(lt(mod(t,4*$BAR),$BAR),659.25,if(lt(mod(t,4*$BAR),2*$BAR),523.25,if(lt(mod(t,4*$BAR),3*$BAR),783.99,587.33)))*t))*exp(-mod(t+$B/2,$B)*9)*gte(t,3.0)':d=36:s=48000" \
 -af "highpass=f=30,lowpass=f=11000,acompressor=threshold=0.3:ratio=3:attack=5:release=80,aecho=0.8:0.5:70:0.15" -ac 2 "$(dirname "$0")/track.wav"
