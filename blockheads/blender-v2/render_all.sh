#!/bin/bash
# Renders every shot (resumes: finished frames are skipped).
cd "$(dirname "$0")"
for s in s1 s2 s3 s4 s5; do python3 clip.py $s > ${BH_OUT:-./out}/log_$s.txt 2>&1; done
echo done > ${BH_OUT:-./out}/DONE
