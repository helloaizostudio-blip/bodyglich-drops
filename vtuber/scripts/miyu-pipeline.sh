#!/usr/bin/env bash
# Full QA + previews for one model file. Needs the dev server on :5173.
#   scripts/miyu-pipeline.sh path/to/Miyu.vrm out-dir
set -euo pipefail
cd "$(dirname "$0")/.."
VRM="$1"; OUT="$(realpath -m "$2")"
mkdir -p "$OUT/screenshots" public/models
cp "$VRM" public/models/_qa.vrm
node scripts/qa-vrm.mjs "$VRM" --json "$OUT/qa-report.json" --md "$OUT/QA-REPORT.md" || true
node scripts/render-previews.mjs --model /models/_qa.vrm --out "$OUT/screenshots"
node scripts/render-reel.mjs --model /models/_qa.vrm --look '{}' --background solid --bgcolor '#f3edf7' \
  --no-glow --no-sparkles --seconds 22 --out "$OUT/Miyu-preview.mp4" \
  --script "[upper] [wave] Hi everyone! [happy] I am Miyu. [bust] [tilt] Nice to meet you. [surprised] Oh! [giggle] Hehe. [full] [cheer] Let us have a cosy stream together! [bust] [peace] See you soon! [kiss]"
rm -f public/models/_qa.vrm
echo "Pipeline done: $OUT"
