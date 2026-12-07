# Body Glitch: handoff (7 Dec 2026, posting paused)

Everything a new chat needs to take over the daily Body Glitch Shorts. The repo is public, so this file contains no keys, tokens, phone numbers or emails.

## 1. Channel

| Platform | Name / handle | ID | Stats (6 Dec) |
|---|---|---|---|
| YouTube | Body Glitch, **@bodyglitchx** | `UCUR21m7I3SI3CHdkfYr8Alw` | ~40 Shorts. Most get 1–5k views; best is 5.4k ("382 Days"). About 50 subscribers; subscribers come mostly from countdown Shorts. |

- The audience is about 70% US.
- Up to 29 Nov, YouTube Analytics was read through Zapier. That connection is gone, so use the public feed for view counts: `https://www.youtube.com/feeds/videos.xml?channel_id=UCUR21m7I3SI3CHdkfYr8Alw`

## 2. Format and style

Read **`character-kit/CHANNEL-PLAYBOOK.md`**; it is the source of truth. In short:

- **Length:** 18–22 s, about 55 words or fewer, 1080×1920, 30 fps.
- **Opening:** start inside the body, with a realistic organ or vessel view already moving in frame 1, plus a big red stakes number on screen in the first 1.5 s.
- **Topics:** rotate three formats, never the same organ two days running.
  1. A real record or case (382 days without food, 68 years of hiccups).
  2. A real medical procedure (angioplasty, kidney-stone lithotripsy, clot removal, defibrillator).
  3. A countdown/list ("4 insane things your body is doing", with "Part 2" promised for the next day).
- **Ending:** a twist, then a one-word ✅/❌ question, then a follow line. The last line loops back into the first.
- **Characters:** the host, plus Blip, a shape-shifting blue creature. Blip must visibly transform: blip → x-ray → human with hair → blip.
  - Shifter code: `character-kit/src/core/shift.js`.
  - Scale `blip.light` to about 0.45×.
- **Voice:**
  - ElevenLabs "Liam – Energetic, Social Media Creator", voice id `TX3LPaxmHKxFdv7VOQHJ`, model `eleven_v4`. Generate the whole script in one take, with `generations_count` 1, and never re-run it.
  - When the ElevenLabs budget is used up, use the free local Kokoro voice `am_puck` at speed 1.15.
- **Captions:** word-synced, 2–4 words at a time, with the key word in yellow. Use pills (rounded labels) for context and big text for numbers.
- **Music:** the mixer's built-in "tension" bed plus SFX cues.
- **Pipeline:** the faceless-shorts skill, "Deep Dive 3D" style, which renders three.js scenes in headless Chromium.
  - Copy the closest existing project, write `script.json` and `src/shots.js`, then run:
    - Voice and timings:
      - Kokoro: `scripts/voice.py`, then `scripts/words.py`.
      - ElevenLabs: download the MP3, then `words.py --audio file.mp3`.
    - Checks: `node tools/capture.mjs check`, then a contact sheet with `node tools/capture.mjs sheet`. Review it.
    - Sound: `node tools/capture.mjs cues`, then `tools/mix.py`.
    - Final render, run in the background (it takes about 30–50 min): `CHROME=/opt/pw-browsers/chromium SOFTWARE_GL=1 FPS=30 QS='&res=1&aa=2&shadow=2048' node tools/capture.mjs video out.mp4`
  - After rendering, scan every frame for black-block bloom glitches (any 8×8 block under 4 on a 27×48 greyscale downscale). Patch bad frames by duplicating the neighbouring frame, or set bloom to 0 for that time range.
  - Make the upload copy: 720×1280, CRF 28, AAC, ≤4 MB.

## 3. Posting

- **Status: PAUSED on 7 Dec at the user's request.** The daily task is disabled; turn it back on to resume.
- **When (when active):** one Short a day at **8:00 PM IST**.
- **Daily task:** `trig_01CS5cC25gdr3kQLe1rHyd5B`, "Daily Body Glitch Short via Make". It builds at 5:41 PM IST in session `session_01SaLqovFzRFe2kovdk2Ap88`, then sets a one-off reminder for 8 PM that does the upload.
  - The old Zapier task `trig_01KWxefi9aBo4upyLQBHpJTj` is disabled. Its Zapier YouTube connection no longer exists.
- **Upload:** **Make scenario 8773043**, route `channel: "bodyglitchx"`.
  - Call `scenarios_run` with `responsive: true` and `data {channel, video_url (commit-pinned GitHub raw URL), title, description}`. Leave out `privacy`, so the video goes public. Category 27 is set in the route.
  - Run it once per video. Check the public feed before running, so nothing is posted twice.
  - Make returns no video link. The new video appears in the public feed up to about 1 h later.
- **Known issue:** a scheduled reminder once arrived 21 h late, so on 5 Dec nothing was posted. Check the feed each evening.

## 4. Posted so far (latest first)

| Date | Video ID | Views (6 Dec) | Title |
|---|---|---|---|
| 6 Dec | `oX5x-dDKMe0` | – | What a Defibrillator Really Does |
| 4 Dec | `5x3rhJRaCY4` | 1,053 | This Man Hiccuped for 68 Years |
| 3 Dec | `rCiv5cV7p_I` | 992 | 4 More Insane Things… (Part 2) |
| 2 Dec | `aEp2ulJO4Jg` | 1,131 | 4 Insane Things Your Body Is Doing Right Now |
| 1 Dec | `f5Ljl7lEiWk` | 6 | 23,530 Stones Inside One Woman. It never got shown; avoid stone/gallbladder topics. |
| 30 Nov | `ANtCjFP5cSo` | 1,313 | The Biggest Kidney Stone Ever Removed |
| 28 Nov | `PMnX7HBg9es` | 4,344 | How Doctors Smash a Kidney Stone (first ElevenLabs voice; 59% stayed to watch) |
| 27 Nov | `5Zrg2O77JPs` | 5,399 | This Man Didn't Eat for 382 Days (best Short) |

## 5. Code and files

- **Repo and branch:** `helloaizostudio-blip/bodyglich-drops`, branch `ccr-e47ecf6d-5epidi`.
- **Inside `character-kit/`:**
  - `CHANNEL-PLAYBOOK.md`: the analysis and rules.
  - `examples/<name>-shots.js` and `<name>-script.json`: one pair per Short. Best templates:
    - countdown: `count4b`
    - record/case: `hiccup`
    - procedure: `defib` or `clot`
    - stone scene: `bigstone`
  - `preview/<name>.mp4`: the full-quality finals.
  - `preview/upload/<name>.mp4`: the small upload copies.
  - `src/core/shift.js`: Blip's forms.
- **Working copies:** the build projects were in the session scratchpad, which isn't kept. Rebuild one by copying a skill project and dropping in the example `shots.js` and `script.json`.
- **Blocked on Zash:**
  - Nothing urgent.
  - Optional: check YouTube Studio for why `f5Ljl7lEiWk` got no reach.
  - Optional: reconnect @bodyglitchx in Zapier if YouTube Analytics is wanted again.

## 6. Budgets

- **ElevenLabs (free tier, 10k characters a month, shared with other projects):** Body Glitch is capped at 1,800 characters a month. 1,744 are used this cycle, which resets around 28 Dec. Use Kokoro until then.
- **Make (free tier):** 512 MB of transfer a month (resets 24 Dec). Keep upload copies ≤4 MB; each run costs about 2 credits.
- **Rendering:** free, using software GL in the cloud container.

## 7. Next 5 steps

1. **Ready but not posted:** "4 Insane Things Your Body Does While You Sleep (Part 3)", 17 s. Its source is `character-kit/examples/sleep4-*` and the video is at `character-kit/preview/` once committed. Post it first when you resume.
2. **8 Dec:** a record/case, e.g. the longest time without sleep, or the deepest breath-hold record. Keep the 68-years hook style.
3. **9 Dec:** a procedure, e.g. how doctors reattach a severed finger, or how a cochlear implant works. Avoid stones/gallbladder.
4. Use the ElevenLabs voice again from about 28 Dec. Compare stay-to-watch rates between the free and ElevenLabs voices whenever analytics access returns.
5. Weekly: check view counts in the public feed. Make more of whatever beats 3k views within 48 h, and drop formats that stay under 1k.
