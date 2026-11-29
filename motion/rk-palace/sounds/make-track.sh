#!/bin/sh
# Original bright bed, 100 BPM (beat 0.6s), C major: I - V - vi - IV, one chord per 2.4s.
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='
 gte(t,0.6)*0.55*sin(2*PI*(50+70*exp(-mod(t,0.6)*30))*mod(t,0.6))*exp(-mod(t,0.6)*9)
+gte(t,2.4)*0.07*(random(0)*2-1)*exp(-mod(t+0.3,0.6)*60)
+0.22*sin(2*PI*if(lt(mod(t,9.6),2.4),65.41,if(lt(mod(t,9.6),4.8),98,if(lt(mod(t,9.6),7.2),55,87.31)))*t)*(1-exp(-mod(t,0.6)*40))*exp(-mod(t,0.6)*1.8)
+0.05*(sin(2*PI*if(lt(mod(t,9.6),2.4),261.63,if(lt(mod(t,9.6),4.8),246.94,if(lt(mod(t,9.6),7.2),220,261.63)))*t)+sin(2*PI*if(lt(mod(t,9.6),2.4),329.63,if(lt(mod(t,9.6),4.8),293.66,if(lt(mod(t,9.6),7.2),261.63,349.23)))*t)+sin(2*PI*if(lt(mod(t,9.6),2.4),392,if(lt(mod(t,9.6),4.8),392,if(lt(mod(t,9.6),7.2),329.63,440)))*t))*(0.7+0.3*sin(2*PI*t/0.6))*min(1,t/1.2)
+gte(t,4.8)*0.035*sin(2*PI*if(lt(mod(t,1.2),0.3),784,if(lt(mod(t,1.2),0.6),659.25,if(lt(mod(t,1.2),0.9),523.25,659.25)))*t)*exp(-mod(t,0.3)*9)':d=30:s=48000" \
 -af "highpass=f=35,lowpass=f=10000,aecho=0.8:0.55:60:0.2" -ac 2 "$(dirname "$0")/track.wav"
