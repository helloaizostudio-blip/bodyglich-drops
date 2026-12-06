# Hand-off: "COLORS Are Banned" episode worker (cloud session)

Worker: the cloud session given the Roblox Studio episode task on 3 Dec 2026.
Branch with all of this work: `ccr-c14580b5-byfcok` (repo helloaizostudio-blip/bodyglich-drops).
Fuller reference: `blockheads/PROJECT_HANDOFF.md` on that branch.

## 1. What I built, and its current status

- The task was to build "In This World, COLORS Are Banned…😭" in Roblox Studio on Zash's PC. The PC could not be
  connected to the cloud session (see section 5), so Zash's main chat told me to make it fully in the cloud.
- I built a **code-driven 3D engine** (three.js rendered in headless Chromium, frames piped to ffmpeg) and made the
  whole 2:13 episode with it: blocky 3D cast, face expressions + lip-sync, grey world where only chosen things show
  colour, drones, tower, colour explosion, cinematic camera moves.
- Voices (Kokoro), music mix, centred captions and code-made SFX were all done in the cloud.
- **Status: DONE and LIVE.** Pushed 3 Dec (commit 44ba048). Missed the 5 Dec slot; uploaded to YouTube on
  6 Dec ~16:45 IST by another session via Make. (`docs/blockheads_learning.md` says "Blocky on the PC" made it;
  it was actually this cloud session.)
- The episode was **not** made in Roblox Studio. No Roblox Studio build exists for it.

## 2. Finished deliverables (branch `ccr-c14580b5-byfcok`)

| Deliverable | Path |
|---|---|
| Final 1080x1920, 30 fps, 2:12.8, 60 MB | `blockheads/blockheads_colors-banned.mp4` |
| YouTube copy 720x1280, 9.7 MB | `blockheads/yt/blockheads_colors-banned_yt.mp4` |
| Title / description / pinned comment | `blockheads/colors-banned.md` |
| Contact sheet of the first cut | `blockheads/ep_colors/contact_sheet_cut1.png` |
| 3D engine (source + README with full timeline schema) | `blockheads/engine/` |
| Episode timeline + its generator | `blockheads/engine/timelines/colors_banned.json`, `colors_banned.gen.py` |
| Script lines (speaker, text) | `blockheads/ep_colors/lines.json` |
| Shot schedule (per-line t0/t1, voice start/end) | `blockheads/ep_colors/schedule.json` |
| Voice lines (Kokoro wavs) | `blockheads/ep_colors/vo/01.wav` … `30.wav` |
| Lip-sync amplitudes | `blockheads/ep_colors/talk.json` |
| Captions (ASS) | `blockheads/ep_colors/captions.ass` |
| SFX + cue list | `blockheads/ep_colors/sfx/*.wav`, `sfx_cues.json` |
| Audio mixer (voice + music -14 dB + SFX + fade) | `blockheads/ep_colors/mix.py` |
| Whole-project hand-off | `blockheads/PROJECT_HANDOFF.md` |

**Roblox Studio build method (for future PC episodes, not used for COLORS):**
- Rules: `blockheads/ROBLOX_STUDIO_PROMPT.md`
- Skill: `.claude/skills/roblox-story-shorts/` (`SKILL.md`, `references/gotchas.md`, `references/shot-recipes.md`,
  `scripts/voiceover.py`, `vo_common.py`, `make_preview.sh`, `crop_faces.sh`)
- PC task brief written for COLORS: `blockheads/BLOCKY_TASK_colors_banned.md`
- Flow: script → Kokoro voice → assets (ForgeGUI or free Creator Store) → build world + cast via the Roblox
  Studio MCP → timeline cinematic → choppy MCP previews, 2-3 fix passes → Zash sets Lighting → Future, presses
  Play and records with OBS at 60 fps → crop to 1080x1920, mux voice + music + captions.

**Cloud engine method (what COLORS used):**
```
cd blockheads/engine && npm install
python3 timelines/colors_banned.gen.py
/opt/node22/bin/node render.js timelines/colors_banned.json --workers 4 --out out/video.mp4
cd ../ep_colors && python3 mix.py
ffmpeg -i ../engine/out/video.mp4 -i mix.wav -vf ass=captions.ass -map 0:v -map 1:a \
  -c:v libx264 -crf 23 -maxrate 3500k -bufsize 7000k -pix_fmt yuv420p -c:a aac -b:a 160k final.mp4
```
About 0.15 s/frame at 1080x1920 with 4 workers (2:13 ≈ 10 min). YouTube copy: two-pass 720x1280,
`-b:v 480k -maxrate 800k -b:a 96k` (put `-passlogfile` before the output in both passes).

## 3. Characters, story rules, style, format, next episode

**Cast** (looks are defined in `blockheads/engine/web/looks.js`):
- Zash: kid hero, spiky black hair, mustard hoodie, blue jeans.
- Leo: Zash's friend, blue cap, green striped tee, freckles.
- Mom: kurta + dupatta, hair bun, bindi.
- Dad: stocky, collared shirt, moustache, glasses.
- New in COLORS: the Mayor (tall, grey suit, top hat, thin moustache) and Color Drones (boxy, red scanner eye).

**Voices (Kokoro):** narrator + Leo am_echo 0.9 · Zash am_echo 1.14 · Mom af_heart 1.0 · Dad bm_george 1.0 ·
Mayor bm_lewis 0.92.

**Music:** `blockheads/music/numbers_temporex.mp3` under the WHOLE video, looped, ~-14 dB under the voice,
1.5 s fade-out. Check that it's audible in the first and last second.

**Captions:** Inter Black, big white with black outline, key words in RED, centred (y≈60% of the height),
1-2 words at a time with a small pop-in.

**Story rules:** a brand-new idea every time (the list of used ideas is in `blockheads/ROBLOX_STUDIO_PROMPT.md` and
`docs/blockheads_learning.md`), a hook in the first second, an emotional or funny twist, and a last line that loops
to the opening. Indian family/school flavour, original designs only, no cloned voices.

**Format COLORS used:** "In This World, X Is Banned" world rule, first-person narrator plus character dialogue,
3 acts, 30 lines, ~2:10. The grey world with colour pops is the visual hook. SFX land on story beats.

**How to make the next episode:**
1. Pick a fresh idea and write lines in `lines.json` form.
2. Make the voices + schedule (see `blockheads/PROJECT_HANDOFF.md` section 4).
3. Write a timeline generator like `colors_banned.gen.py`, render, mix, caption, encode, and commit to the
   episode branch.

## 4. Half-done, and the next 3 steps

- Nothing is half-done for COLORS; it is finished and uploaded.
- Known rough spots (only matter for a re-cut or Part 2):
  - the bedroom shot (line 4) is dark and busy;
  - Zash blocks Dad in lines 7-8;
  - the alarm shot's red tint flattens the frame;
  - there's an odd purple-tinted frame near line 19;
  - a few close-up mouths sit near the caption line.

Next 3 steps:
1. Check COLORS' YouTube numbers after 48 h. Its pinned comment asks "Part 2? 🖍️", so if it does well, make Part 2
   (Zash gets his colour back) with the same engine; the Mayor and drones already exist.
2. Merge the engine and the episode recipe into the hub, so any session can render an episode without a PC.
3. If the Roblox Studio look is still wanted, run the next episode in a Claude Code session **on the PC**,
   not in the cloud.

## 5. Problems, blockers, and what Zash must do

- **Cloud ↔ PC link failed.** Even with the Remote Control switch "Let your phone and claude.ai start sessions
  here" ON, the Windows app reported every folder as not available to cloud sessions (probably the app version).
  Zash: either update the Claude desktop app and retry, or run Roblox Studio work in a session on the PC.
- **PC files aren't visible to the cloud.** Scripts must go in the repo or be pasted into chat. A copy saved to
  Google Drive went to a different Google account than the one cloud sessions see.
- **Hugging Face is blocked** in cloud sessions, so faster-whisper can't load a model. Caption word timing came from
  the pauses in the audio and can be a beat early or late.
- **GitHub 100 MB limit:** re-encode finals before committing (COLORS final = 60 MB).
- This hand-off is pushed to `ccr-c14580b5-byfcok`, NOT `blockheads-hub`: this session may push only to its own
  branch without Zash's explicit OK. To move it, copy `handoff/roblox-studio-episode.md` across, or Zash can
  tell this session to push it to the hub.
