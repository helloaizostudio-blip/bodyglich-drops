# Lied To Daily: render engine

This engine was rebuilt on 6 Dec 2026 because the original code was never committed. Everything in it is free and runs locally. It uses Python (PIL and numpy), ffmpeg, the Kokoro voice and, if it's installed, Whisper for word timing. It needs no API keys and spends no credits.

A 20-second episode renders in about 25 seconds and uses under 1 GB of RAM, so it's fine on an 8 GB laptop.

## What's here

| Path | What |
|---|---|
| `engine.py` | Layout (title band, 1080x900 panel, presenter, captions), drawing kit, lip sync, music and sound effects, mix and render |
| `poses/*.png` | The 9 presenter poses (point, shocked, skeptic, shrug, excited, thinking, facepalm, thumbs, smug), cut from frames of the posted episodes with rembg. `poses.json` holds each pose's mouth position |
| `tools/voice.py` | `script.json` to `data/narration.wav` with Kokoro (free, local) |
| `tools/words.py` | Word timings to `data/words.json` (Whisper; falls back to spreading the words inside exact line times) |
| `fonts/` | Montserrat 800/900 and Anton (SIL OFL) |
| `episodes/example_lightning/` | A complete example episode |

## One-time setup

```bash
python3 -m venv ~/.ltd && ~/.ltd/bin/pip install numpy scipy pillow kokoro-onnx faster-whisper
# ffmpeg must be installed. The Kokoro model (~340 MB) downloads on the first voice.py run.
```

## Making an episode

1. `mkdir episodes/<topic>`, then write `script.json`. Copy the example: about 90–110 words, one line per cut, and numbers written as they're said. Put every fact's source in `"sources"`.
2. Run `~/.ltd/bin/python tools/voice.py episodes/<topic>`. Voices: `--list`. The default here is `am_puck` (lively).
3. Run `~/.ltd/bin/python tools/words.py episodes/<topic>`.
4. Write `episodes/<topic>/shots.py`. Make one `ep.shot(time, pose, draw_fn)` per cut, timed with `ep.line(i)` or `ep.w('word')`, and add `ep.sound(t, 'thud'|'pop'|'ding')` for accents. Every cut gets a whoosh automatically.
5. Run `python shots.py sheet` and look at `review/sheet.jpg` frame by frame. Keep panel drawings out of the caption zone (panel y > 760, right of the presenter).
6. Run `python shots.py video renders/<topic>.mp4`.

## Drawing kit (`Kit`)

`bg`, `stars`, `text`, `pill`, `stamp`, `strike`, `big_number`, `timeline`, `bar`, `image`, `earth`. To animate, use `pop(t, at)` (overshoot pop-in), `ease_out` and `lerp`.

## Notes

- Pose cut-outs come from compressed video frames, so their edges are a little soft. The `excited` finger was repainted where a caption had covered it.
- The old ElevenLabs voice (Liam) is still possible. Put its MP3 in `data/` and run `words.py --audio voice.mp3`. That spends credits, so ask first.
