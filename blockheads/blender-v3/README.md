# Blockheads Blender rig v3 and "Not For Sale" (65 s)

- `bh2.py` jointed block characters, faces, camera, sets. `bh3.py` adds rounded hair locks, six cast looks, idle motion and blinks, floating price tags, wrist band light, school hallway set, whip pans.
- `script.py` narration lines, `voice.py` makes `voice/voice.wav` and `voice/timeline.json` (Kokoro TTS).
- `ep.py <shot>` renders one of 25 shots, `render_all.sh` renders all (resumes), `stills.sh` makes quick check stills.
- `post.py <frames> <music.mp3> <out.mp4>` adds captions, sound effects and music.

Setup: `pip install bpy kokoro-onnx soundfile`, ffmpeg, Inter ExtraBold font. Render: 612x1088, 4 samples, about 8 s a frame on 4 CPU cores.
