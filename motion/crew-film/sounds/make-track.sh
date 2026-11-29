#!/bin/sh
# Original synthesized bed, 100 BPM (beat = 0.6s), A minor. Drums enter on the first cut at 2.4s.
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='
 gte(t,2.4)*0.85*sin(2*PI*(46+85*exp(-mod(t,0.6)*32))*mod(t,0.6))*exp(-mod(t,0.6)*8)
+gte(t,4.8)*0.10*(random(0)*2-1)*exp(-mod(t+0.3,0.6)*55)
+gte(t,4.8)*0.20*(random(1)*2-1)*exp(-mod(t+0.6,1.2)*26)*lt(mod(t+0.6,1.2),0.2)
+0.30*sin(2*PI*if(lt(mod(t,4.8),2.4),55,if(lt(mod(t,4.8),3.6),65.41,49))*t)*(1-exp(-mod(t,0.6)*50))*exp(-mod(t,0.6)*2.2)
+0.045*(sin(2*PI*220*t)+sin(2*PI*261.63*t)+sin(2*PI*329.63*t)+0.6*sin(2*PI*440*t))*(0.6+0.4*sin(2*PI*t/2.4))*min(1,t/1.5)':d=21.6:s=48000" \
 -af "highpass=f=30,lowpass=f=9000,aecho=0.8:0.6:45:0.18" -ac 2 "$(dirname "$0")/track.wav"
