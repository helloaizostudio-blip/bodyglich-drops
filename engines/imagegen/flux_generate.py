"""Local, open-source still-image generation for HISTORY STUDIO (owner decision 2026-12-06: no Higgsfield).

Model: FLUX.1 [schnell] (Black Forest Labs, Apache-2.0: commercial use allowed), transformer quantised to GGUF Q6_K
(city96/FLUX.1-schnell-gguf), T5-XXL encoder GGUF Q5_K_M, CLIP-L and the FLUX VAE. Runs on CPU with diffusers.

Memory plan for a 15 GB machine: text encoders run first, their embeddings are kept and the encoders are freed,
then the transformer and the VAE are loaded. Each job is a JSON spec; every output gets a sidecar JSON with the
model, files' sha256, prompt, seed, steps and timing, which becomes the asset manifest's generation record.

Usage:  python flux_generate.py jobs.json            (jobs.json = [{"id","prompt","width","height","seed","out"}])
"""
from __future__ import annotations

import gc
import hashlib
import json
import os
import sys
import time
from pathlib import Path

import torch

MODEL_DIR = Path(os.environ.get("FLUX_MODEL_DIR", "/opt/models/flux"))
TRANSFORMER = MODEL_DIR / os.environ.get("FLUX_TRANSFORMER", "flux1-schnell-Q6_K.gguf")
T5_GGUF = MODEL_DIR / "t5xxl-Q5_K_M.gguf"
CLIP = MODEL_DIR / "clip_l.safetensors"
VAE = MODEL_DIR / "ae.safetensors"
BASE = MODEL_DIR / "base"  # configs + tokenizers (Apache-2.0 mirror of the schnell repo)
STEPS = int(os.environ.get("FLUX_STEPS", "4"))  # schnell is distilled for 1–4 steps


def _encode(prompts: list[str]) -> list[tuple[torch.Tensor, torch.Tensor]]:
    from transformers import CLIPTextModel, CLIPTokenizer, T5EncoderModel, T5TokenizerFast
    from safetensors.torch import load_file

    clip_tok = CLIPTokenizer.from_pretrained(BASE / "tokenizer")
    from transformers import CLIPTextConfig

    clip = CLIPTextModel(CLIPTextConfig.from_pretrained(BASE / "text_encoder"))
    want = set(clip.state_dict().keys())
    raw = load_file(str(CLIP))
    sd = {}
    for k, v in raw.items():  # checkpoints differ on the "text_model." prefix; map to whatever this model expects
        for cand in (k, k.removeprefix("text_model."), f"text_model.{k}"):
            if cand in want:
                sd[cand] = v
                break
    missing, unexpected = clip.load_state_dict(sd, strict=False)
    if [m for m in missing if "position_ids" not in m]:
        raise RuntimeError(f"CLIP weights do not match the config: missing {missing[:5]}")
    clip = clip.to(torch.bfloat16).eval()
    t5_tok = T5TokenizerFast.from_pretrained(BASE / "tokenizer_2")
    t5 = T5EncoderModel.from_pretrained(str(MODEL_DIR), gguf_file=T5_GGUF.name, torch_dtype=torch.bfloat16)
    out = []
    with torch.inference_mode():
        for p in prompts:
            ids = clip_tok(p, padding="max_length", max_length=77, truncation=True, return_tensors="pt").input_ids
            pooled = clip(ids, output_hidden_states=False).pooler_output.to(torch.bfloat16)
            ids2 = t5_tok(p, padding="max_length", max_length=256, truncation=True, return_tensors="pt").input_ids
            emb = t5(ids2)[0].to(torch.bfloat16)
            out.append((emb, pooled))
    del clip, t5
    gc.collect()
    return out


def _pipeline():
    from diffusers import AutoencoderKL, FlowMatchEulerDiscreteScheduler, FluxPipeline, FluxTransformer2DModel, GGUFQuantizationConfig

    transformer = FluxTransformer2DModel.from_single_file(
        str(TRANSFORMER), quantization_config=GGUFQuantizationConfig(compute_dtype=torch.bfloat16),
        config=str(BASE), subfolder="transformer", torch_dtype=torch.bfloat16,
    )
    vae = AutoencoderKL.from_single_file(str(VAE), config=str(BASE), subfolder="vae", torch_dtype=torch.bfloat16)
    scheduler = FlowMatchEulerDiscreteScheduler.from_pretrained(BASE / "scheduler")
    return FluxPipeline(scheduler=scheduler, vae=vae, transformer=transformer, text_encoder=None, tokenizer=None, text_encoder_2=None, tokenizer_2=None)


def _sha(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main(jobs_file: str) -> None:
    jobs = json.loads(Path(jobs_file).read_text())
    torch.set_num_threads(os.cpu_count() or 4)
    t0 = time.time()
    embeds = _encode([j["prompt"] for j in jobs])
    t_enc = time.time() - t0
    pipe = _pipeline()
    for job, (emb, pooled) in zip(jobs, embeds):
        out = Path(job["out"])
        if out.exists() and out.with_suffix(".json").exists():
            print(f"cached {job['id']}", flush=True)
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        t1 = time.time()
        g = torch.Generator("cpu").manual_seed(int(job.get("seed", 0)))
        with torch.inference_mode():
            img = pipe(prompt_embeds=emb, pooled_prompt_embeds=pooled, width=int(job.get("width", 1344)), height=int(job.get("height", 768)),
                       num_inference_steps=STEPS, guidance_scale=0.0, max_sequence_length=256, generator=g).images[0]
        img.save(out)
        info = {
            "id": job["id"], "file": str(out), "provider": "local-flux", "model": f"FLUX.1-schnell {TRANSFORMER.name}",
            "licence": "Apache-2.0 (model); output owned by the owner", "prompt": job["prompt"], "seed": int(job.get("seed", 0)),
            "steps": STEPS, "width": img.width, "height": img.height, "seconds": round(time.time() - t1, 1),
            "encodeSecondsShared": round(t_enc, 1), "sha256": _sha(out), "costUsd": 0,
        }
        out.with_suffix(".json").write_text(json.dumps(info, indent=2))
        print(json.dumps({"done": job["id"], "seconds": info["seconds"]}), flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
