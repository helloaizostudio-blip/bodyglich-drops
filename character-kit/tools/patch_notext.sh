#!/bin/bash
# Makes a faceless-shorts project able to render clean 3D frames for thumbnails:
#   QS='&notext=1' node tools/capture.mjs frames review/th "1.2,8.4"   (no pills, labels or captions)
# usage: bash patch_notext.sh <project-dir>     (idempotent; also guard local overlay helpers like meter() with NOTEXT in shots.js)
set -e; P="${1:?project dir}"
python3 - "$P" <<'PY'
import sys,re
P=sys.argv[1]
f=P+'/src/core/look2d.js'; s=open(f).read()
if 'NOTEXT' not in s:
    s=s.replace("export function label(","const NOTEXT = new URLSearchParams(location.search).has('notext');\nexport function label(",1)
    s=s.replace("export function label(text, x, y, tx, ty, sc = 1) {\n  if (sc <= 0) return;","export function label(text, x, y, tx, ty, sc = 1) {\n  if (sc <= 0 || NOTEXT) return;",1)
    s=s.replace("export function pill(text, x, y, sc = 1, col = '#FFFFFF', bg = 'rgba(12,14,20,0.8)', size = 60) {\n  if (sc <= 0) return;","export function pill(text, x, y, sc = 1, col = '#FFFFFF', bg = 'rgba(12,14,20,0.8)', size = 60) {\n  if (sc <= 0 || NOTEXT) return;",1)
    open(f,'w').write(s)
f=P+'/src/main.js'; s=open(f).read()
if 'notext' not in s:
    s=s.replace("  drawCaption(t);","  if (!new URLSearchParams(location.search).has('notext')) drawCaption(t);",1); open(f,'w').write(s)
f=P+'/src/shots.js'; s=open(f).read()
if 'const NOTEXT' not in s:
    s=s.replace("function meter(x, y, w, k, col, txt) {\n","const NOTEXT = new URLSearchParams(location.search).has('notext');\nfunction meter(x, y, w, k, col, txt) {\n  if (NOTEXT) return;\n",1)
    open(f,'w').write(s)
print('patched',P)
PY
