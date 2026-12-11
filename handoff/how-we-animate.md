# How Blockheads gets animated (hand-off)

Everything is made in code. There is no keyframing app. Two cloud pipelines exist, plus the Roblox Studio route the owner wants for new episodes. All of it lives on branch `ccr-c14580b5-byfcok`.

## The shared idea
1. A script becomes voice lines (Kokoro TTS), which give exact timings.
2. Those timings drive a scene in three.js: **shot cuts land on word starts, mouths follow the voice loudness**.
3. Headless Chromium renders each frame; frames go to ffmpeg.
4. Music, SFX and captions are added afterwards.
Every frame is a pure function of time `t`, so rendering can be split across parallel browsers and re-run safely.

## Pipeline 1: per-episode scene (ep02 to ep31, 2 AM, Backbencher, etc.)
Used by the "In my world..." episodes. Look at `ep31/` as the template and `sample/` as the generic version.

| Step | File | What it does |
|---|---|---|
| Script | `ep31/script.py` | `LINES = (id, speaker, emotion, text, [shot names])`. `*word*` = red caption word. `VOICES` sets the Kokoro voice, speed, pitch per speaker. `LONG_GAPS` sets pauses. |
| Voice | `sample/make_sample.py voice` | Kokoro per line, then `timeline.json` with line and word timings, shot list and per-frame mouth envelopes. |
| Cast | `blockheads-cast/dist/builder.js` (src: `src/builder.js`, `src/cast.js`) | 37 block characters from JSON specs. Zash is id `leo`. Faces swap by expression; `BH.animate(P, t, {motion, expr})` blends idle/walk/talk/wave with auto-blink and talking mouth. |
| Scene | `ep31/scene_src.js` + `cast_ep31.js`, joined by `build_scene.py` into `scene.js` | Sets, props, lighting, and a `SHOTS` table. Each shot is a small function of its progress (camera move, poses, effects). Entry points: `SAMPLE.init(timeline, W, H, fontUrl)` and `SAMPLE.frame(f)`. |
| Render | `sample/render_sample.mjs` | N Chromium workers (SwiftShader, CPU) draw `scene.js` into `out/frames/*.jpg`, 1080x1920, 30 fps. Re-running renders only missing frames. About 1 s per frame with 3 workers. |
| Audio | `ep31/audio.py` | Music, SFX and voice mixed with numpy. Music bus plus voice. |
| Encode and QA | `make_sample.py encode` / `qa` | x264 CRF 18 + AAC, then `QA.md` and a contact sheet. |

Run it: `BH_KOKORO_DIR=/path/to/kokoro python3 sample/make_sample.py all` (or one stage: `voice | render | audio | encode | qa`).

Conventions that matter:
- Captions are one word at a time, Luckiest Guy, white with a dark outline, key word red, popping 1.0 to 1.08 to 1.0 over 80 ms.
- Aging, shadows and similar story rules are done by swapping character builds or driving props from the shot function (see `ep28/scene_src.js`).

## Pipeline 2: the timeline engine (COLORS Are Banned)
`blockheads/engine/`, full schema in `blockheads/engine/README.md`. One JSON timeline drives everything: sets, actors with `actions` (walk, run, turn, lookAt, point, wave, hold, jump, sit, fall, flinch, nod, shake, gesture), `faces`, `talk` (procedural or audio envelope), props with keyframes and hand attachment, `shots` (camera: follow, dolly, crane, orbit, whip pan, push-in, handheld), shakes, flashes, and a colour-pop system (grey world, chosen things in colour).
```
cd blockheads/engine && npm install
python3 timelines/colors_banned.gen.py          # a generator writes the timeline JSON
/opt/node22/bin/node render.js timelines/colors_banned.json --workers 4 --out out/video.mp4
```
About 0.15 s per frame at 1080x1920 with 4 workers (2:13 is about 10 min). It renders silent video. Finish with `blockheads/ep_colors/mix.py` (voice + looped music + SFX) and ffmpeg with `captions.ass`. Recipe: `blockheads/PROJECT_HANDOFF.md` section 4. Note: COLORS' characters follow the engine's own looks (`engine/web/looks.js`), not `cast.js`.

## Pipeline 3: Roblox Studio (the owner's preferred look for new episodes)
Needs a Claude session running on the owner's PC with Roblox Studio and its MCP. Rules: `blockheads/ROBLOX_STUDIO_PROMPT.md`. Skill: `.claude/skills/roblox-story-shorts/`. The owner presses Play and records with OBS (60 fps). The cloud link to the PC has not worked yet, so no Studio episode exists.

## Rules that apply to every pipeline
- `blockheads/music/numbers_temporex.mp3` plays under the WHOLE video, about -14 dB under the voice, 1.5 s fade-out. Check it is audible in the first and last second.
- Kokoro voices stay: narrator/Leo `am_echo` 0.9, Zash `am_echo` 1.14, Mom `af_heart` 1.0, Dad `bm_george` 1.0. Never clone a real person's voice.
- Never break character IDs. New story and new format every episode. Original designs only. Never post "20 Rupees".
- YouTube copy: 720x1280, about 6 MB, `-b:v` near 520k to 850k, `-movflags +faststart`; commit it under `blockheads/yt/` and use the commit-pinned raw URL for the Make upload.
- Hugging Face is blocked in cloud sessions, so word timings come from audio pauses and can be a beat off.
- GitHub rejects files over 100 MB, so re-encode finals before committing.

## Known limits
- CPU rendering only, so full episodes take minutes to tens of minutes.
- Pipeline 1 timings are syllable-weighted, not forced alignment.
- Nothing here was animated in Roblox Studio.
