#!/bin/bash
# Renders every shot in order (resumes: finished frames are skipped).
cd "$(dirname "$0")"
export BH_OUT=${BH_OUT:-./out} BH_RES=${BH_RES:-85} BH_SAMPLES=${BH_SAMPLES:-4}
mkdir -p $BH_OUT
for s in ${@:-s01 s02 s03 s04 s05 s06 s07 s08a s08b s09 s10 s11a s11b s12 s13 s13b s14 s15 s16 s17 s18 s19 s20 s21 s22}; do
  python3 ep.py $s > $BH_OUT/log_$s.txt 2>&1; echo "$s $(date +%H:%M:%S)" >> $BH_OUT/progress.txt
done
echo done >> $BH_OUT/DONE
