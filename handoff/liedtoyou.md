# Handoff: Lied To Daily (a.k.a. LiedToYou)

Status as of 6 Dec 2026. No secrets in this file: the repo is public.

## 1. Channel

| Platform | Name | Handle | Stats |
|---|---|---|---|
| YouTube | lied to daily | @liedtodaily (channel `UC-jnJQ5zlrgYGNTQ71sOzdg`) | 2 subscribers, about 3,700 views after 3 videos (6 Dec, before Day 4) |
| Instagram | not created yet | planned: @liedto.daily | n/a |

- YouTube description: "Everything you were taught is wrong 🤯 New myth busted daily."
- Profile picture: the cartoon presenter on a yellow sunburst. Source image: `goldfish/assets/char.png`, 1080×1080 export made from it.

## 2. Format and style

- **Concept:** myth-busting facts ("everything you were taught is a lie"). Every fact must be true and checkable, because commenters fact-check.
- **Length:** 28–45 s, vertical 1080×1920, 30 fps.
- **Layout:** big two-line title in the top black band (y 0–620), a 1080×900 visual panel in the middle (y 620–1520), and a 2D cartoon presenter bottom-left overlapping the panel edge. Captions are 1–3 words with the active word in yellow (Montserrat 900, black stroke), to the right of the presenter.
- **Presenter:** an original 2D cartoon guy (messy brown hair, round orange-tinted glasses, teal hoodie) on a green screen, keyed in code. 9 poses: point, shocked, skeptic (arms crossed), shrug, excited (pointing up), thinking, facepalm, thumbs, smug (glasses down). The pose changes per scene with a pop and bounce. A lip-synced mouth is drawn in code from the audio loudness.
- **Voice:** ElevenLabs, voice "Liam - Energetic, Social Media Creator", voice id `TX3LPaxmHKxFdv7VOQHJ`, model `eleven_v4`. About 500 credits per 30 s script.
- **Word timing:** local pocketsphinx forced alignment (`align.py`), or ElevenLabs Scribe (about 400 credits).
- **Music and sound effects:** generated in code (numpy): soft minor-key pad, a light pulse, whoosh on every cut, thud on stamps, pop on labels. Music ducks under the voice.
- **Visuals:** animated diagrams drawn in code with PIL (timelines, objects, stamps, labels). Goldfish also used 2 AI photos. Stock footage sites are blocked by this cloud environment's network settings.
- **Fonts:** Montserrat 800/900 and Anton, pulled from npm `@fontsource` and converted to TTF.

### Code (render machine, not in the repo yet)
These live in the old session's container at `~/faceless-shorts/` and are **not committed**. Copy them into the repo before that container is reclaimed.

- `v2/engine.py`: shared engine (presenter, poses, lip sync, captions, title, drawing kit, audio mix, render).
- `v2/<topic>.py`: one script per episode (shot list keyed to word timings).
- `v2/poses/*.png`: the 8 cut-out poses. `goldfish/assets/char.png` is the 9th (pointing).
- `align.py`: forced aligner.
- `goldfish/render.py`: the first episode (older single-file version).

### One episode, step by step
1. Write a 30 s script (about 90–100 words) and check every fact.
2. Generate the voice: ElevenLabs, voice `TX3LPaxmHKxFdv7VOQHJ`, `eleven_v4`, 1 take.
3. `python3 align.py voice.mp3 "<script>" words.json`
4. Write `<topic>.py`: shots on word times, one pose per shot.
5. `python3 <topic>.py sheet 1.0`, then look at every frame of the contact sheet and fix overlaps.
6. `python3 <topic>.py video renders/<topic>.mp4` (about 2–3 minutes per video).

## 3. Posting

- **Route:** Zapier, YouTube app (`YouTubeV4CLIAPI`), connection **"YouTube #6"**, id `0234d22f-1b0d-8c3e-ba8b-2ee3f5a75827`. **Always name this connection id explicitly.** Zapier's default YouTube connection points at another channel. Before each upload, confirm with `find_channel` that the connection returns @liedtodaily.
- **Settings:** category 27 (Education), made for kids = No, public, `#shorts` in the title.
- **Schedule:** one per day at about 4:23 PM IST, chosen to avoid the shared Zapier uploads (GTA channels 5:30–7:45 PM, Misprint 9 PM).
- **Scheduled task:** `trig_01ULR6rQTeCNszBHnnSxXmb9` ("Lied To Daily: next day upload"), cron `CRON_TZ=Asia/Kolkata 23 16 * * *`, bound to the old session. **Since 5 Dec its uploads are blocked** by that session's permission check. Uploads only go through when Zash asks in the chat. Disable it, or replace it with something that works.
- **Before each upload:** list the uploads playlist `UU-jnJQ5zlrgYGNTQ71sOzdg` so nothing is posted twice.

## 4. Posted so far

| Day | Title | Video id | Posted (UTC) |
|---|---|---|---|
| 4 | Bulls Don't Actually Hate Red 🐂 #shorts | `J2q71S2juDc` | 6 Dec 11:21 |
| 3 | Goldfish Memory Is NOT 3 Seconds 🤯 #shorts | `lsx5I7bXs4E` | 4 Dec 10:54 |
| 2 | Your Blood Is NEVER Blue 🩸 #shorts | `KcNkJH5-JNg` | 3 Dec 15:41 |
| 1 | Sharks Are OLDER Than Trees 🦈 #shorts | `G3j7FTQDYlw` | 2 Dec 17:57 |

Goldfish uses realistic AI photos and needs "Altered content = Yes" set by hand in YouTube Studio. Zash was reminded; whether he did it is not confirmed.

## 5. In progress, files and blockers

- **Ready, not posted:** Day 5 "You Don't Use Only 10% of Your Brain 🧠" and Day 6 "You CAN'T See the Great Wall From Space 🚀".
- **Finished videos and posting data:** branch `ccr-63aa8d0d-swhgu4`, folder `lied-to-daily/`:
  - `day1_…mp4` to `day6_…mp4`
  - `posting_order.json` (day, file, title, description, tags, altered-content flag, raw URL)
  - `README.md`
- **Blocked on Zash:**
  - Posting Days 5 and 6: he must ask in the chat each time, or a working schedule must be set up.
  - Ticking the altered-content box on the goldfish video, if not done.
  - Voice credits for new episodes (see 6).
  - Deciding on Instagram.

## 6. Credits

- **ElevenLabs:** free plan, 10,000 a month. About 18 left after 6 voiceovers; resets around 29 Dec. The free plan also limits images to 3 a day.
- **vidIQ:** 26 of 150 left; resets 25 Dec. Used for the 8 pose images.
- **Zapier:** shared across channels. The old account throttled at about 4–5 uploads a day; the new account's cap is unknown.

## 7. Next 5 steps

1. Post Day 5 (brain) and Day 6 (Great Wall), one per day, through "YouTube #6" after the channel check.
2. Copy the render code (`engine.py`, episode scripts, `poses/`, `align.py`) from the old container into this repo so new episodes can be made anywhere.
3. Fix scheduling: disable `trig_01ULR6rQTeCNszBHnnSxXmb9` and either have Zash post by asking each day or build a Zap that uploads from `posting_order.json`.
4. Get voice budget for a new batch: ElevenLabs Starter (about $5 a month, about 30 voiceovers) or Zash records his own voice. Then make 5 more episodes.
5. Create the Instagram account (@liedto.daily) and cross-post the same MP4s, after checking how the first YouTube Shorts perform.
