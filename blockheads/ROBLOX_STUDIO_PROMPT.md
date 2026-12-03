# Prompt for the laptop Claude (Roblox Studio episode)

Paste everything below the line into Claude Code on the laptop (Claude desktop app → Code tab), with Roblox Studio open on a Baseplate and the Roblox Studio MCP switched on.

---

You're making the next episode of **Blockheads**, my animated vertical Shorts channel (YouTube "blockheadds" + Instagram @blockheads_films). From now on episodes are made in **Roblox Studio** for better quality. Do the whole thing end to end; my only manual job is pressing Play and recording with OBS when you tell me.

## 0. Setup
1. Clone my repo (or pull it if it's already here): `git clone https://github.com/helloaizostudio-blip/bodyglich-drops.git`, then `git checkout ccr-c14580b5-byfcok`.
2. Install the skill: copy `.claude/skills/roblox-story-shorts/` from the repo into `~/.claude/skills/roblox-story-shorts/`. Read its `SKILL.md` and `references/gotchas.md` and follow that pipeline (script → Kokoro voice → free assets, Route B unless ForgeGUI is connected → build world in Studio → timeline cinematic → previews → hand-off).
3. The background music is in the repo: `blockheads/music/numbers_temporex.mp3`.
4. Before installing anything big (more than the skill's Kokoro venv + ~350 MB model), ask me.

## 1. Story rules (strict)
- **Brand-new story and a new format.** Never reuse these past episodes: compliments are money, lie count over heads, pause the world, your shadow leaves when you lie, role swap (kid takes dad's phone/WiFi), 20 rupees, every lie makes you old, mirror rule, name on my wrist, odd one out, one day left, only tall guy, only topper, pirate's fruit, ten seconds, 2 AM, backbencher.
- Hook in the first second. ~45-55 s, 15-18 short lines. Emotional or funny twist, a last line that loops back to the opening. Indian-family/school flavour works best for my audience.
- Recurring cast names: **Zash** (kid, hero), **Leo**, **Mom**, **Dad**. Keep their looks consistent across episodes (save each look's ids in `assets.json`).
- Show me the script + cast + asset list and wait for my yes before building.

## 2. Voice + music (strict)
- Kokoro voices (keep these): narrator/Leo `am_echo` speed 0.9; Zash `am_echo` speed 1.14; Mom `af_heart` speed 1.0; Dad `bm_george` speed 1.0. The skill's `voiceover.py` takes one voice; for dialogue, synth each line with its speaker's voice and join them yourself, keeping the same `vo_timing.json` shape.
- **`numbers_temporex.mp3` must play under the ENTIRE video**, every episode, no exceptions (loop it if needed, about -14 dB under the voice, fade out over the last 1.5 s). Verify it's audible in the first and last seconds of the final file.
- Add a few SFX on story beats if you have free local ones; otherwise skip.

## 3. Look
- Use free Creator Store models only (delete every script inside them), one consistent art style, code-drawn faces (DrawFace.lua) unless Forge faces are available.
- Golden-hour or moody lighting as the story needs; ask me to set Lighting → Technology → Future.
- Burned-in captions: 2-3 words at a time, big bold white with black outline, the key word in red or yellow, in the lower-middle of the frame.

## 4. Recording + final file
- Do your choppy MCP previews, fix framing 2-3 passes, then tell me exactly when to press Play and start OBS (60 fps).
- After I give you the OBS file: cut at the end of the black slate, crop to the centre 9:16, scale to **1080x1920, 30 fps**, mux the voice + numbers_temporex music + SFX, burn captions if they're not in the take. Send me a contact sheet + the mp4 to approve.
- Also make a YouTube copy around 6 MB: `ffmpeg -i final.mp4 -vf scale=720:1280 -c:v libx264 -preset slow -b:v 850k -maxrate 1100k -bufsize 2200k -c:a aac -b:a 96k -movflags +faststart yt.mp4` (raise the bitrate if the episode is shorter than 40 s).

## 5. Hand-off
- Commit the final as `blockheads/blockheads_<slug>.mp4` and the YouTube copy as `blockheads/yt/blockheads_<slug>_yt.mp4`, plus a short `blockheads/<slug>.md` with the title, YouTube title (ends with ` #shorts`), description with hashtags, and a pinned-comment idea. Push to branch `ccr-c14580b5-byfcok` (never to main, no pull request). Commit messages must not contain any AI model names.
- **Do NOT post anything anywhere yourself.** My cloud Claude session picks the file up from the repo and uploads it in the daily 8:15 PM IST YouTube slot. Instagram is paused.

Never clone a real person's or another creator's voice, never recreate an existing show/game, and don't use other creators' logos or characters.
