# Lied To Daily render engine

Code that made the Lied To Daily shorts. No keys or credentials are needed to render.

- `engine.py`: shared engine (presenter poses and lip sync, captions, title, drawing kit, audio mix, render to MP4).
- `episodes/<topic>.py`: one shot list per episode. `episodes/<topic>.txt`: that episode's script.
- `poses/*.png`: the 9 green-screen presenter poses (`point.png` is the original character).
- `align.py`: forced word alignment with pocketsphinx (`pip install pocketsphinx`).
- `goldfish/render.py`: the first episode, older single-file version.

## Expected layout
The scripts were run from `~/faceless-shorts/`, so paths in them assume:
- `v2/engine.py` and `v2/<topic>.py` next to each other, with `v2/poses/`.
- `v2/<topic>/voice.mp3` and `v2/<topic>/words.json` (made with `python3 align.py voice.mp3 "<script>" words.json`).
- `goldfish/fonts/` holding Montserrat-800.ttf, Montserrat-900.ttf and Anton.ttf (from npm `@fontsource`, converted with fontTools).
- `goldfish/assets/char.png` (same image as `poses/point.png`).

## Render
`python3 <topic>.py sheet 1.0` writes a contact sheet to check; `python3 <topic>.py video out.mp4` renders the video (about 2 to 3 minutes).
Needs Python 3 with numpy, Pillow, scipy, plus ffmpeg.
