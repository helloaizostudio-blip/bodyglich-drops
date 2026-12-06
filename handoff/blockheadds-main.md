# Handoff: blockheadds main worker (cloud session)

Branch with all the work: `ccr-c14580b5-byfcok` in this repo. Everything below is on that branch.

## 1. What I was working on, and status
- Making and posting the daily **Blockheads** animated vertical Shorts (1080x1920, 30 fps).
- Pipeline: three.js headless renderer + Kokoro TTS voices + ffmpeg, one folder per episode (`ep02`..`ep31`).
- Since 3 Dec: **Instagram paused** by the owner; **YouTube Shorts daily at 8:15 PM IST** via a Make scenario.
- Since 3 Dec the owner wants new episodes made in **Roblox Studio** (built on Zash's PC by the "Blocky" session).
- YouTube uploads so far (Blockheads channel, via Make):
  - Ep30 "Role Swap": 3 Dec 20:19 IST (Make execution 1f3ff148edf841e8bf90b85497a78cee)
  - Ep31 "Shadow" (owner's script): 4 Dec 20:17 IST (Make execution 9e76b37c06004561be591471f125d946)
  - 5 Dec: MISSED (this cloud session's worker was down)
  - "COLORS Are Banned" (made by Blocky): 6 Dec ~16:45 IST (Make execution d53265d0a4814cadbaa5101d8890ab89)
- I cannot read YouTube links from my container (youtube.com is blocked there), so I don't have the Short URLs. Get them from the channel.

## 2. Finished deliverables
Final videos (1080x1920), all in `blockheads/` on `ccr-c14580b5-byfcok`:
- `blockheads_colors-banned.mp4` (2:13, by Blocky; three.js engine, NOT Roblox Studio) - on YouTube
- `blockheads_shadow.mp4` (Ep31, 52 s) - on YouTube
- `blockheads_role_swap.mp4` (Ep30, 23 s) - on YouTube
- `blockheads_two_am.mp4` (Ep28, 82 s) - not on YouTube yet (next in line)
- `blockheads_backbencher.mp4` (Ep27) - not on YouTube yet
- `blockheads_ten_seconds.mp4` (Ep26) - not on YouTube yet
- `blockheads_only_tall_guy.mp4`, `blockheads_only_topper.mp4` - not on YouTube yet
- older: `blockheads_odd_one_out.mp4` (our hit, 342K IG views), `blockheads_name_on_my_wrist.mp4`, `blockheads_every_lie_makes_you_old.mp4`, `blockheads_mirror_rule.mp4`, `blockheads_one_day_left.mp4`, `blockheads_pirates_fruit.mp4`
- `blockheads_twenty_rupees.mp4` (Ep29) - REJECTED by the owner. Never post it.

YouTube-ready copies (720x1280, ~6-10 MB) in `blockheads/yt/`: role_swap, shadow, colors-banned.

Source / tools:
- Episode sources: `epNN/` (script.py, audio.py, scene_src.js, build_scene.py). Build: `BH_EP=epNN BH_WORKERS=4 python3 sample/make_sample.py voice|audio|render|encode`.
- Character library: `blockheads-cast/src/cast.js` (all character designs, the single source of truth).
- Blocky's engine: `blockheads/engine/` and `blockheads/ep_colors/`.
- Roblox Studio skill: `.claude/skills/roblox-story-shorts/`.
- Briefs for the PC session: `blockheads/ROBLOX_STUDIO_PROMPT.md`, `blockheads/BLOCKY_TASK_colors_banned.md`.
- Background track: `blockheads/music/numbers_temporex.mp3` (see blockers: repo is public).
- Learning log with numbers, formats and lessons: `docs/blockheads_learning.md`.

## 3. Characters, story rules, style, format, schedule
Characters (full specs in `blockheads-cast/src/cast.js`; never change character IDs):
- **Zash** (id `leo`; Zash and Leo are the SAME character, the "I" narrator): yellow hoodie #d9a23a, denim jeans #3b5a80, anime hair #2e1d14. Sarcastic, a little lazy, secretly kind; crush on Somi.
- **Mom**: rose cardigan #b5545c, long brown hair, gold earrings. Warm, observant.
- **Dad**: red check shirt #8a3b32, full beard, rectangular glasses, wristwatch.
- Others: Somi (crush, artsy), Tobi (best friend, afro, headphones), Liza (chaotic cousin), Max (little brother), Nana June, Mia (rich girl), Brick (bully), Ms. Grimm (strict teacher), Benny (nerd), Theo (bookworm), plus a town cast (Goldbank, Shade, Dr. Rao, etc.).

Voices (Kokoro, approved, keep them): narrator/Zash-as-narrator am_echo speed 0.9 (pitch 1.2 in our pipeline); Zash in dialogue am_echo 1.14; Mom af_heart 1.0 (0.85 for sad); Dad bm_george 1.0; teacher bf_isabella.

Rules from the owner:
- `numbers_temporex.mp3` plays under the WHOLE video in EVERY episode. No silent gaps.
- Every episode: a NEW story and a NEW format; never repeat the last two formats.
- NEVER repost an episode that's already up. Never post "20 Rupees".
- Original designs only; never clone a real person's or creator's voice; no recreations of existing shows/games.
- Roblox: the old no-Roblox rule was lifted on 3 Dec for Blockheads (owner wants Studio quality). #roblox in descriptions: not confirmed yet.

What works (from the numbers in `docs/blockheads_learning.md`):
- Shares drive reach. Friendship / "send this to someone" stories get shared; pure joke skits don't.
- Hook in the first 1-3 seconds. 30-40 s was the sweet spot on Instagram; >60 s lost people.
- "In this world..." rule stories with a visible device + emotional twist + ending that loops to the opening.
- Big centred captions, key word in red/yellow.

Schedule: YouTube Short every day 8:15 PM IST. Instagram paused until the owner says resume.

## 4. Accounts and channels (names only)
- YouTube: Blockheads channel ("blockheadds"), uploads via Make.
- Make: scenario 8773043 "YouTube Shorts uploader (GTA + Body Glitch + Blockheads)", connection "Blockheads (@blockheads_films)", input channel = `blockheads_films`. Run once per upload; never edit/toggle the scenario.
- Instagram: @blockheads_films via Buffer (PAUSED; Ep30's Instagram post is a Buffer draft).
- Zapier: the default "YouTube" connection is the Body Glitch channel. NEVER use it for Blockheads.
- Credentials: all stored in the connectors (Make, Buffer), none in this repo.

## 5. Half-done, and the next 3 steps
Half-done:
- Roblox Studio pipeline: skill installed, brief written, but no real Studio episode yet (COLORS was made in Blocky's own engine).
- Blocky's characters don't match `cast.js` yet.
- RoAutomation paid campaign: ON HOLD (needs Roblox-focused account + Studio footage; waiting on Zash).

Next 3 steps:
1. 7 Dec 8:15 PM: upload "2 AM" (`blockheads_two_am.mp4`; make a ~6 MB 720x1280 YouTube copy first), unless Blocky pushes a new episode.
2. Give Blocky the character sheet (`blockheads-cast/src/cast.js`) and have the next episode built in real Roblox Studio with our cast.
3. Fallback list after "2 AM": Backbencher, Ten Seconds, Only Tall Guy, Only Topper. That is ~5 days of fallback left, so new episodes are needed soon.

Scheduled tasks: a daily task at 16:41 IST picks the day's video and schedules the 8:15 PM upload in this cloud session.

## 6. Problems, blockers, what Zash must do
- **Repo is PUBLIC**: it contains the episode videos and `blockheads/music/numbers_temporex.mp3`. If the track is licensed or not meant to be shared, remove it from the repo (or make the repo private).
- Cloud session can't attach Zash's PC folders: they're listed but the PC doesn't serve them to cloud sessions. Likely fix: update the Windows Claude desktop app, then re-enable the folder in Remote Control.
- My messages to the manager session are refused (untrusted device), with no content_digest to approve.
- I can't read YouTube or Short links from the cloud container; vidIQ is out of credits.
- Zash: pin the comments ("Should Leo get his shadow back? Part 2?" on Shadow, "Should Zash get his color back? Part 2? 🖍️" on COLORS); confirm whether #roblox should go in descriptions; decide on RoAutomation.
