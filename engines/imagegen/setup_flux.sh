#!/usr/bin/env bash
# Installs the local FLUX.1 [schnell] image generator used by engines/imagegen/flux_generate.py on any Linux worker.
# Idempotent: finished downloads are checked against pinned sha256 and skipped; partial downloads resume.
#
# Needs: python3 (3.11+), curl, ~14 GB free disk under $FLUX_MODEL_DIR, 15 GB RAM to generate (CPU is fine, slow:
#        ~4–6 min per 1344×768 image; a CUDA GPU takes seconds), network access to huggingface.co and its CDN
#        (cas-bridge.xethub.hf.co / us.aws.cdn.hf.co / cdn-lfs*.hf.co, depending on the file).
# Licences: FLUX.1 [schnell] weights, T5 and CLIP-L encoders and the VAE are Apache-2.0 / MIT (commercial use OK).
#
# Usage:  bash engines/imagegen/setup_flux.sh            then
#         /opt/flux-venv/bin/python engines/imagegen/flux_generate.py jobs.json
# Env:    FLUX_MODEL_DIR (default /opt/models/flux), FLUX_VENV (default /opt/flux-venv)
set -euo pipefail

MODEL_DIR="${FLUX_MODEL_DIR:-/opt/models/flux}"
VENV="${FLUX_VENV:-/opt/flux-venv}"
HF="https://huggingface.co"
export HF_HUB_DISABLE_XET=1

mkdir -p "$MODEL_DIR/base"

echo "== python environment ($VENV)"
if [ ! -x "$VENV/bin/python" ]; then python3 -m venv "$VENV"; fi
"$VENV/bin/pip" install -q --upgrade pip
"$VENV/bin/pip" install -q --index-url https://download.pytorch.org/whl/cpu torch \
  || "$VENV/bin/pip" install -q torch
"$VENV/bin/pip" install -q "diffusers>=0.32" "transformers>=4.47" "gguf>=0.10" accelerate safetensors sentencepiece protobuf pillow

fetch() { # url dest sha256
  local url="$1" dest="$2" sum="$3"
  if [ -f "$dest" ] && echo "$sum  $dest" | sha256sum -c --status; then echo "ok   $(basename "$dest")"; return; fi
  echo "get  $(basename "$dest")"
  for attempt in 1 2 3 4 5; do
    curl -fL --retry 5 --retry-delay 5 -C - -o "$dest" "$url" && break || { echo "  retry $attempt"; sleep $((attempt * 5)); }
  done
  echo "$sum  $dest" | sha256sum -c --status || { echo "checksum mismatch: $dest" >&2; exit 1; }
}

echo "== weights ($MODEL_DIR)"
fetch "$HF/second-state/FLUX.1-schnell-GGUF/resolve/main/ae.safetensors" "$MODEL_DIR/ae.safetensors" \
  afc8e28272cd15db3919bacdb6918ce9c1ed22e96cb12c4d5ed0fba823529e38
fetch "$HF/second-state/FLUX.1-schnell-GGUF/resolve/main/clip_l.safetensors" "$MODEL_DIR/clip_l.safetensors" \
  660c6f5b1abae9dc498ac2d21e1347d2abdb0cf6c0c0c8576cd796491d9a6cdd
fetch "$HF/city96/t5-v1_1-xxl-encoder-gguf/resolve/main/t5-v1_1-xxl-encoder-Q5_K_M.gguf" "$MODEL_DIR/t5xxl-Q5_K_M.gguf" \
  b51cbb10b1a7aac6dd1c3b62f0ed908bfd06e0b42d2f3577d43e061361f51dae
fetch "$HF/city96/FLUX.1-schnell-gguf/resolve/main/flux1-schnell-Q6_K.gguf" "$MODEL_DIR/flux1-schnell-Q6_K.gguf" \
  a42fd143cec4d7194da281dc8d23a8fe54b16875a13423c042cb545d1da6fa50

echo "== configs and tokenizers"
for f in model_index.json scheduler/scheduler_config.json text_encoder/config.json text_encoder_2/config.json \
         tokenizer/merges.txt tokenizer/special_tokens_map.json tokenizer/tokenizer_config.json tokenizer/vocab.json \
         tokenizer_2/special_tokens_map.json tokenizer_2/spiece.model tokenizer_2/tokenizer.json \
         tokenizer_2/tokenizer_config.json transformer/config.json vae/config.json; do
  mkdir -p "$MODEL_DIR/base/$(dirname "$f")"
  [ -s "$MODEL_DIR/base/$f" ] || curl -fsSL --retry 5 -o "$MODEL_DIR/base/$f" "$HF/Niansuh/FLUX.1-schnell/resolve/main/$f"
done
# older diffusers look for scheduler/config.json
[ -f "$MODEL_DIR/base/scheduler/config.json" ] || cp "$MODEL_DIR/base/scheduler/scheduler_config.json" "$MODEL_DIR/base/scheduler/config.json"

echo "== done. Test:"
echo "  echo '[{\"id\":\"t\",\"prompt\":\"a lighthouse at dusk, oil painting\",\"width\":512,\"height\":512,\"seed\":1,\"out\":\"/tmp/t.png\"}]' > /tmp/j.json"
echo "  FLUX_MODEL_DIR=$MODEL_DIR $VENV/bin/python engines/imagegen/flux_generate.py /tmp/j.json"
