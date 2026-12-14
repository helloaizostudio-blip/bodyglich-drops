cd /home/claude/ep
for s in s01 s07 s09 s10 s05 s02 s03 s04 s06 s08 s11 s12; do
  python3 num.py $s render > logs_$s.txt 2>&1; echo "$s done $(date +%T) $(ls fr/$s | wc -l)" >> progress.txt
done
echo ALLDONE >> progress.txt
