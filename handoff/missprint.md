# Misprint handoff

This file is for the new "Animated Shorts" chat that takes over Misprint. All figures are as of Sun 6 Dec 2026, 8:05 PM IST.
The repo is public, so this file holds no keys, passwords, emails or phone numbers.

## 1. Channel

| Platform | Name | Handle / id | Stats |
|---|---|---|---|
| YouTube | misprint | `@misprint.talestv`, channel id `UC8PX7ddu4pYcGESGJAf_6CA`, uploads playlist `UU8PX7ddu4pYcGESGJAf_6CA` | 2 subs, 3,627 total views, 4 public videos (channel created 28 Nov 2026) |
| Instagram | Misprint (planned) | `@misprint.tales` was the planned handle | No Reels posted from this chat. A setup kit exists, but this chat never confirmed that the account exists or is connected to a posting tool. Ask Zash. |

**Concept:** deadpan family stories with a twist, drawn in a risograph-print cartoon style. The grandson narrates, and the cast is the same every episode: Grandpa Arthur (giant moustache), Grandma Mabel (beehive) and the kid, plus a dog from episode 2.
**Tagline:** "my family is a little misprinted".
**Brand kit:** `misprint-brand/` holds the profile picture, banner, watermark and SETUP.md.

## 2. Format and style

| | |
|---|---|
| Length | 22 to 40 s vertical 1080x1920, script about 80 to 110 words |
| Structure | Payoff image in the first 2 s, a number joke, 3 escalation gags, a twist, a 1 to 4 word last line that calls back to the opening |
| Voice | ElevenLabs `eleven_v4`, voice "Rai" `Cx1u6YPIa1SPiAbYj3gJ`, deadpan, **one take only** (generations_count 1). Word times come back inline from the run status (or use Scribe `eleven_scribe_v1`). Fallback: the free local Kokoro voice (tell Zash that the narrator differs). |
| Look | Riso-boil canvas engine: pink, blue and yellow inks plus a line ink, multiply blend, boiling outlines, animated on twos |
| Captions | Word-synced, burned in by the engine (cues in `data/cues.json`) |
| Music/SFX | Mixed by `tools/mix.py` (stamps like SENT, BZZT, heartbeat) |

**Per-episode pipeline.** Copy `last-slice/project/` (or the latest episode's `project/`) into `~/faceless-shorts/<slug>/`, then run:

```
SK=<faceless-shorts skill dir>
node tools/capture.mjs check
SPEED=1.1 HOLDS='{"word.":0.3}' $SK/scripts/py tools/tighten.py .   # needs data/el_raw.mp3 + data/el_words.json
$SK/scripts/py tools/mix.py .
node tools/capture.mjs sheet review/all.jpg 0.5 10     # QA contact sheet: look at every frame
node tools/capture.mjs video renders/<slug>-master.mp4
ffmpeg -i renders/<slug>-master.mp4 -c:v libx264 -preset slow -b:v 7M -maxrate 9M -bufsize 14M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart renders/<slug>.mp4
```

- Cast code lives in `src/core/chars.js`. `grandma()` supports `outfit: 'wedding'`.
- The chat/phone UI lives in `src/core/chat.js` (from the Stylit #2 episode).
- Shots live in `src/shots.js`.

## 3. Posting

- **Slot:** one upload per day, about **9:00 PM IST**. Never two in a day.
- **Route:** push the mp4 to branch `ccr-91fe0269-bxs7xl`, then run Zapier `youtube_upload_video` with `video` set to the raw.githubusercontent.com URL. Settings: category 23, public, not made for kids, language en.
- **Zapier connection:** always pass `connection_id 0258718b-a7e0-861d-96d4-fc8e087e9297` (Misprint) explicitly. The **default YouTube connection is Zash's personal channel (@zashfalls)**. Other connections are GTA channels and Lied To Daily.
- **Before every upload**, read the uploads playlist so nothing posts twice.
- **Throttling:** if Zapier throttles, do not retry that day; try once around 7:30 AM IST the next day.
- **Make:** not used for Misprint.

**Scheduled tasks:**

| Id | What | State |
|---|---|---|
| `trig_011hyENqWMqnY5n2vd6akJCZ` | Daily Misprint run, about 7:13 PM IST, fires into the old chat (`session_01SaLqotbStrn5SgwP5R5xMD`) | **Active.** Repoint it to the new chat (`update_trigger`) or disable it once the new chat owns Misprint, or both chats will act. |
| `trig_01PBjFReS5E4tQECFejgePhm` | One-shot: Stylit #2 upload reminder | Fired (21 h late), done |
| `trig_014FmE3z6YyEF7ZoU5RNEops` | One-shot: Stylit #1 reminder | Fired, done |

Warning: one-shot reminders into this chat arrived up to 21 h late. Don't rely on them for time-critical posts; stay awake with a background wait loop instead.

## 4. Posted so far (all videos, newest first)

| # | Video id | Title | Posted (IST) | Views |
|---|---|---|---|---|
| S2 | `1hT59s_o94c` | I texted Grandma a photo of Grandpa in a tuxedo 💌 (SPONSORED, Stylit) | Sun 6 Dec, 6:00 PM | 435 |
| S1 | `0F0BloycujA` | Grandpa owns 41 identical cardigans 🧥 (SPONSORED, Stylit) | Fri 4 Dec, 9:00 PM | 985 |
| 2 | `ii2T13i_aS4` | Nobody in my family will eat the last slice 🍰 | Thu 3 Dec, 9:08 PM | 1,231 |
| 1 | `ceqJmZ-FJl4` | Grandpa has held this door since 1961 🚪 | Wed 2 Dec, 11:03 PM | 1,434 |

Only 4 videos exist, so there is no fifth. Sat 5 Dec had no post. Full log: `misprint-brand/EPISODES.md`.

## 5. In progress, files and blockers

**Files:**
- Branch: `ccr-91fe0269-bxs7xl`.
- One folder per episode at the repo root: `grandpa-door/`, `last-slice/`, `stylit-nothing-to-wear/`, `stylit-texted-grandma/`, `the-wave/`. Each holds the mp4, cover and `project/` (source without wavs).
- Brand kit and log: `misprint-brand/`.

**Ready, not posted:**
- Ep 3 **"Grandpa has been waving at a stranger since 1979 👋"** (`the-wave/the-wave.mp4`). It is due in the **Mon 7 Dec** daily run at 9 PM. Don't build a new episode until it is up.

**Stylit sponsorship (Content Rewards):**
- Campaign `27373fdf-e0f4-436e-a420-1102914639f4`. Rules:
  - hook in the first 2 s
  - "Stylit" said or shown in the video and written in the caption
  - #ad in the description
  - YouTube AI-content label on (`status.containsSyntheticMedia=true`)
  - paid promotion on (`paidProductPlacementDetails.hasPaidProductPlacement=true`)
  - original content only, no competitor apps
  - it replaces one daily episode
  - it must go live between :00 and :05 past an hour
- The submit queue is `content-rewards/submit-queue.md` on branch `content-rewards`: append only, one line per video, `campaign | url | channel | posted_at_IST | status=pending`.
- **Zash's laptop submit task is not processing the queue.** Every line is still pending.

**Blocked on Zash:**
1. **Stylit submissions.** Zash must submit on the campaign page by hand. S1 and S2 were likely submitted too late; Zash said "got late again" for S2. They need to confirm what the page said.
2. **Open question: the time for Stylit #3 tomorrow (Mon 7 Dec).** It must be on the hour, at a time Zash is online to submit within about 15 minutes of going live. 9 PM is The Wave's slot, so choose a daytime hour or push The Wave back a day. Stylit #3 is **not built yet**, and it must be a new video, not a re-upload.
3. Instagram: does the account exist, and should Reels be cross-posted?
4. Fix or replace the laptop Content Rewards submit task.

## 6. Credits

- **ElevenLabs:** free tier, about **1,765 characters left** (as of Sat 5 Dec), resets around 30 Dec. One episode uses about 400 to 600 characters, so roughly 3 more episodes. After that, use Kokoro.
- **ElevenLabs connector:** it showed as needing re-authorisation late on 5 Dec. Check that it connects before relying on it.
- **Zapier:** uploads and YouTube API calls use plan tasks. No limit has been hit so far.
- **Rendering:** local and free.

## 7. Next 5 steps

1. Get Zash's answer on the Stylit #3 time. Build Stylit #3 in Misprint style, using a new format (for example "Dream Closet IRL", since the iMessage prank and "Nothing to Wear" are already used). Post it at that hour, message Zash the link within a minute, and log it on the content-rewards queue.
2. Post **The Wave** in the Mon 7 Dec 9 PM slot (or the slot Zash picks). Then update EPISODES.md.
3. Repoint or disable the daily task `trig_011hyENqWMqnY5n2vd6akJCZ` so only the new chat runs Misprint.
4. Build Ep 4 from the topic bank in EPISODES.md (next: Grandma replies "you too" to everything). Watch ElevenLabs credits.
5. Ask Zash about Instagram cross-posting and the broken laptop submit task. Keep Stylit to at most about 1 in 3 posts so the channel isn't mostly ads.
