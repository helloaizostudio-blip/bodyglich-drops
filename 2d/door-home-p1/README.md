# 100 Kids. 1 Door Home. (Part 1)

Animated short for the 2D channel. See `handoff/2d.md` for the full handoff.

- `script.json`: the lines (`who`: N narrator, L Leo, Z Zara, K Keeper, A/B/C power kids) and captions
- `src/`: drawing and animation (`shots.js` = the 25 shots, `core/people.js` + `core/toon.js` = characters)
- `tools/`: `voice_el.py` (assembles the ElevenLabs clips in `el/`), `voice_multi.py` (free Kokoro voices), `mix.py`, `capture.mjs`
- `el/NN.mp3`: the 24 ElevenLabs line takes (one per script line)
- `data/`: current timing + audio (ElevenLabs version); `*_kokoro.*` = the free-voice version
- `renders/`: finished videos, cover, character sheets

Rebuild (needs the faceless-shorts skill's Python env for voice/mix):
    py tools/voice_el.py . el
    CHROME=/opt/pw-browsers/chromium node tools/capture.mjs check
    node tools/capture.mjs cues && py tools/mix.py .
    node tools/capture.mjs video renders/out.mp4

No API keys are stored here; ElevenLabs is only used through the connector.
