# Blockheads: project hand-off (everything in one place)

Written 6 Dec 2026 to seed a dedicated "Blockheads" Claude project. Upload this file to the project's knowledge, and paste the box under section 1 into the project's custom instructions.

---

## 1. Paste this into the project's custom instructions

```
You make "Blockheads", an original animated vertical Shorts channel
(YouTube "blockheadds"; Instagram @blockheads_films is PAUSED).

Repo: github.com/helloaizostudio-blip/bodyglich-drops, branch ccr-c14580b5-byfcok.
Never push to main, never open a PR, never put AI model names in commit messages.
Read docs/blockheads_learning.md and blockheads/PROJECT_HANDOFF.md before every episode.

Cast (keep looks consistent): Zash (kid hero), Leo (his friend), Mom, Dad.
Kokoro voices: narrator + Leo am_echo 0.9 · Zash am_echo 1.14 · Mom af_heart 1.0 ·
Dad bm_george 1.0 · extra villain/adult male bm_lewis 0.92.
Music: blockheads/music/numbers_temporex.mp3 under the WHOLE video, looped,
~-14 dB under the voice, 1.5 s fade at the end. Every episode, no exceptions.
Captions: big bold white, black outline, key words in RED, centred, 1-3 words.
Output: 1080x1920 30 fps final + 720x1280 YouTube copy (6-10 MB) +
blockheads/<slug>.md (YouTube title ending " #shorts", description + hashtags,
pinned-comment idea).
Story: brand-new idea every time, never reuse a past episode (list in the
learning log), hook in the first second, ending loops to the opening.
Never post anything yourself: uploads go out via the Make scenario in the
daily 8:15 PM IST YouTube slot, only when the owner says so.
Original designs only; never clone a real person's or creator's voice,
never recreate an existing show or game.
```

---

## 2. Where everything lives (branch `ccr-c14580b5-byfcok`)

| What | Path |
|---|---|
| What we learned, numbers, formats tried, upload log | `docs/blockheads_learning.md` |
| Channel rules for the Roblox Studio route | `blockheads/ROBLOX_STUDIO_PROMPT.md` |
| Roblox Studio skill (script → Kokoro → Studio MCP → OBS) | `.claude/skills/roblox-story-shorts/` (SKILL.md, references/gotchas.md) |
| PC task brief for COLORS (for Blocky on the PC) | `blockheads/BLOCKY_TASK_colors_banned.md` |
| Music bed | `blockheads/music/numbers_temporex.mp3` |
| Finished episodes (1080x1920) | `blockheads/blockheads_<slug>.mp4` |
| YouTube copies (720x1280) | `blockheads/yt/blockheads_<slug>_yt.mp4` |
| **Cloud 3D engine (three.js)** | `blockheads/engine/` (README.md documents everything) |
| COLORS episode working files | `blockheads/ep_colors/` |
| COLORS hand-off notes | `blockheads/colors-banned.md` |

---

## 3. Two ways to make an episode

### A. Roblox Studio on the owner's PC (the owner's preferred look)
Follow `blockheads/ROBLOX_STUDIO_PROMPT.md` + the `roblox-story-shorts` skill. Needs a Claude Code session **running on the PC** (Claude desktop app → Code, in `C:\Users\Acer\Downloads\code control`) with Roblox Studio + the Studio MCP open. The owner does two manual steps: Lighting → Technology → **Future**, and Play + **OBS at 60 fps**.

### B. Fully in the cloud (no PC needed): the three.js engine
Built 3 Dec for COLORS. Renders real 3D: blocky characters with 14 face expressions and lip-sync, walk/run/gesture actions, sets (street, home, bedroom, classroom, checkpoint, tower interior), drones, a grey-world shader where only chosen things show colour, colour-spread/explosion effects, and cinematic camera moves (dolly, crane, orbit, whip pan, push-in, handheld).

```
cd blockheads/engine
npm install                      # first time only (three.js)
python3 timelines/colors_banned.gen.py        # example timeline generator
/opt/node22/bin/node render.js timelines/colors_banned.json --workers 4 --out out/video.mp4
```
- About 0.15 s per frame at 1080x1920 with 4 workers → a 2:13 episode renders in ~10 min.
- It renders **silent video**; audio and captions are added with ffmpeg afterwards (see section 4).
- Timeline schema, all actions, expressions, sets and props: `blockheads/engine/README.md`.

---

## 4. The audio + caption + finishing recipe (from COLORS)

All scripts are in `blockheads/ep_colors/`.

1. **Lines**: `lines.json` = `[speaker, text]` per line. Synthesise each with Kokoro (`pip install kokoro-onnx soundfile`, model files from github.com/thewh1teagle/kokoro-onnx releases `model-files-v1.0` into `~/.cache/kokoro`), trim silence, save `vo/NN.wav`.
2. **Schedule**: give each line a shot slot (lead-in + voice + breathing room) → `schedule.json` (t0, t1, vo, vo_end). Shots cut exactly on t0/t1.
3. **Lip-sync**: per-line loudness at 30 fps → `talk.json`, fed to the engine's `talk` events.
4. **Word timings**: Hugging Face is blocked in cloud sessions, so faster-whisper can't download a model. Words are timed from the pauses in the audio + word lengths → `words.json`. Good enough for 1-2 word captions; can be a beat early/late.
5. **Captions**: `captions.ass` (Inter Black 128, white, black outline, red keywords, centred at y=1150 of 1920, pop-in scale).
6. **SFX**: synthesised in code into `sfx/` (zap, sparkle, alarm, shatter, splash, whoosh, boom, heartbeat); cue list in `sfx_cues.json`.
7. **Mix**: `python3 mix.py` → voice + looped music at -14 dB + SFX, 1.5 s fade → `mix.wav`.
8. **Final**: `ffmpeg -i video.mp4 -i mix.wav -vf ass=captions.ass ...` then re-encode `-crf 23 -maxrate 3500k` so it stays under GitHub's 100 MB limit (COLORS = 60 MB).
9. **YouTube copy**: two-pass 720x1280, `-b:v 480k -maxrate 800k`, `-b:a 96k` → ~9.7 MB for 2:13 (put `-passlogfile` before the output in BOTH passes).

---

## 5. Episode status

| Episode | Status |
|---|---|
| Ep30 Role Swap | on YouTube 3 Dec |
| Ep31 Shadow | on YouTube 4 Dec |
| **In This World, COLORS Are Banned…😭** (2:13) | made in the cloud engine (commit 44ba048); 5 Dec slot was missed; **uploaded 6 Dec ~16:45 IST** via Make. Note: the learning log says "Blocky on the PC" made it; it was actually the cloud session. |
| Next | nothing scheduled yet |

COLORS known rough spots (fix before any re-upload or a Part 2 reuse): dark/busy bedroom shot (line 4), Zash blocks Dad in lines 7-8, alarm shot's red tint flattens the frame, an odd purple-tinted frame near line 19, a few close-up mouths sit near the caption line.

Pinned-comment hook already live: "Should Zash get his color back? Part 2? 🖍️" → if it does well, Part 2 is the obvious next episode.

COLORS cast additions: **the Mayor** (tall, grey suit, top hat, thin moustache; voice bm_lewis 0.92) and **Color Drones** (boxy, red scanner eye). Both exist in the engine.

---

## 6. Gotchas we hit (so the project doesn't repeat them)

- **Cloud ↔ PC link**: a cloud session can only use the PC's folders if the Claude app's Settings → Claude Code → Remote Control has **"Let your phone and claude.ai start sessions here" ON**. Even then, the Windows app refused to share folders to cloud sessions ("not_available", probably the app version). Easiest fix: run PC work in a session **on the PC**, not in the cloud.
- **Files on the PC aren't visible to the cloud.** Put scripts in the repo (or paste them) instead of `Downloads\...` paths. The COLORS script only reached the cloud when pasted into chat.
- **Google Drive**: cloud sessions see only the Aizo Studio Google account's Drive. Files saved to another Google account won't show up.
- **Hugging Face is blocked** in cloud sessions (no faster-whisper models); GitHub downloads work.
- **GitHub 100 MB file limit**: re-encode finals (crf 23 + maxrate) before committing.
- If a push is rejected, **merge** the remote (other sessions log uploads to this branch), never force-push.
- Commit messages: **no AI model names**.

---

## 7. Accounts & automation (names only, no secrets)

- YouTube channel "blockheadds"; uploads by the Make scenario "YouTube Shorts uploader" at 8:15 PM IST, run by the owner's cloud session.
- Instagram @blockheads_films: paused since 3 Dec (Role Swap sits in Buffer drafts).
- ForgeGUI is connected (free plan: images only), usable for textures/faces/thumbnails.
