# Misprint episode log

Channel: misprint `@misprint.talestv` (`UC8PX7ddu4pYcGESGJAf_6CA`). Zapier YouTube connection `0258718b-a7e0-861d-96d4-fc8e087e9297`. Always pass it explicitly: the default connection is someone else's channel.

| # | Title | Folder | Posted (IST) | Link |
|---|---|---|---|---|
| 1 | Grandpa has held this door since 1961 🚪 | `grandpa-door/` | 2 Dec 2026, 11:03 PM (posted outside this session) | https://youtube.com/shorts/ceqJmZ-FJl4 |
| 2 | Nobody in my family will eat the last slice 🍰 | `last-slice/` | 3 Dec 2026, 9:08 PM | https://youtube.com/shorts/ii2T13i_aS4 |
| S1 | SPONSORED (Stylit, Content Rewards 27373fdf-e0f4-436e-a420-1102914639f4): Grandpa has nothing to wear 👔 | `stylit-nothing-to-wear/` | 4 Dec 2026, 9:00 PM IST (AI label + paid promotion on; queued for Content Rewards) | https://youtube.com/shorts/0F0BloycujA |
| 3 | Grandpa has been waving at a stranger since 1979 👋 | `the-wave/` | READY, not posted (built 4 Dec). Sat 5 Dec slot went to Stylit #2 at the user's request: Sun 6 Dec slot also went to Stylit #2 (posted late): upload this in the Mon 7 Dec daily run instead of building a new one. | |
| S2 | SPONSORED (Stylit, Content Rewards 27373fdf-e0f4-436e-a420-1102914639f4): I texted Grandma a photo of Grandpa in a tuxedo 💌 | `stylit-texted-grandma/` | Posted Sun 6 Dec 2026, 6:00 PM IST (Sat 9 PM reminder arrived ~21 h late, so Sat had no post). AI label + paid promotion on. Queued; user submits on Content Rewards by hand. | https://youtube.com/shorts/1hT59s_o94c |

## Topic bank (unused)
- Grandma replies "you too" to everything: the waiter, the pilot, the dentist, the priest at her own wedding.
- The grandson said "see you later" and they walked the same way. He moved house to escape.
- Grandma's "quick trip to the shop" is in its fourth year.
- Grandpa said "I'm fine" to a doctor in 1988. They're still checking.
- Nobody in the family will hang up first. The phone call started in 1997.
- Grandma brought a "small" dish to a potluck. It needed planning permission.
- Grandpa still returns every pen he's ever borrowed. By post. With a letter.

## Recipe (keep identical every episode)
- Riso-boil 2D engine: copy `last-slice/project/` as the starting point; cast in `src/core/chars.js` (grandpa, grandma, kid, plus the dog from `src/core/ep2.js`).
- Script: about 80–110 words, ~25–40 s, payoff image in the first 2 s, a number joke, 3 escalation gags, a twist, a 1–4 word last line that calls back to the opening.
- Voice: ElevenLabs `eleven_v4`, voice Rai `Cx1u6YPIa1SPiAbYj3gJ`, one take only, `[deadpan]`. Word times from Scribe (`eleven_scribe_v1`, connect to the speech node), then `tools/tighten.py` (SPEED/HOLDS env vars).
- QA every frame with `node tools/capture.mjs sheet review/all.jpg 0.5 10` before the final render; share copy at 7 Mbps.
- Upload: commit and push the mp4 to branch `ccr-91fe0269-bxs7xl`, then Zapier `youtube_upload_video` with `video` = the raw.githubusercontent.com URL of that file, category 23, public, not made for kids, `connection_id` = the Misprint one above.
