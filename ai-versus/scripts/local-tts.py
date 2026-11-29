"""
Free, offline voices for an episode (Kokoro TTS — no API key, no quota).

  data/tts/venv/bin/python scripts/local-tts.py samples/phone-battery [role ...]

Reads <dir>/episode.json ("localVoices": role -> {voice, speed}) and writes <dir>/source/<role>.mp3.
Setup (one time, ~350 MB):
  python3 -m venv data/tts/venv && data/tts/venv/bin/pip install kokoro-onnx soundfile
  curl -L -o data/tts/kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -L -o data/tts/voices-v1.0.bin  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
"""
import json, os, re, subprocess, sys

import soundfile as sf
from kokoro_onnx import Kokoro

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ep_dir = os.path.join(root, sys.argv[1]) if not os.path.isabs(sys.argv[1]) else sys.argv[1]
only = set(sys.argv[2:])
ep = json.load(open(os.path.join(ep_dir, "episode.json")))
sc = ep["script"]
texts = {"narrator_intro": sc["narratorIntro"], "narrator_outro": sc["narratorOutro"]}
for l in sc["lines"]:
    texts[l["characterId"]] = l["text"]

kokoro = Kokoro(os.path.join(root, "data/tts/kokoro-v1.0.onnx"), os.path.join(root, "data/tts/voices-v1.0.bin"))
os.makedirs(os.path.join(ep_dir, "source"), exist_ok=True)
for role, cfg in ep["localVoices"].items():
    if only and role not in only:
        continue
    text = re.sub(r"\[[^\]]*\]", " ", texts[role])  # delivery tags are for ElevenLabs only
    text = re.sub(r"\s+", " ", text).strip()
    samples, sr = kokoro.create(text, voice=cfg["voice"], speed=cfg.get("speed", 1.0), lang="en-us")
    wav = os.path.join(ep_dir, "source", role + ".wav")
    sf.write(wav, samples, sr)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "192k", os.path.join(ep_dir, "source", role + ".mp3")], check=True)
    os.remove(wav)
    print(f"{role}: {cfg['voice']} {len(samples)/sr:.2f}s  {text}")
