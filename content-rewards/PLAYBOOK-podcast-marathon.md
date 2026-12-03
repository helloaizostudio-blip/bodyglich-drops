# Playbook: Social Media Justice podcast clips + Marathon Symbiosis clips

Owner: clip worker. These are the rules every clip has to pass before upload. Zero wasted videos: if any box can't be ticked, don't post.

## 1. What the feed rewards (Shorts, Dec 2026)
- The first test pool decides everything. Each Short goes to a small seed audience, and the share who **watch instead of swipe** plus **average % viewed** decide whether it goes wider. A swipe in the first 1–3 s is the worst signal.
- So: **no intro, no logo, no context-setting.** Frame 1 is the strongest line or the most striking visual, with the hook text already on screen.
- Retention targets: 20–35 s should hold 65%+, 35–60 s should hold 50%+. Shorter usually wins unless the story needs more.
- Loops are a bonus. If the last word sets up the first, cut it so it loops, but never at the cost of a clean ending.

## 2. Editing rules (both campaigns)
1. **Hook (0–1.5 s):** open on the most emotional or surprising sentence (cold open, even if it comes from later in the moment), with the 3–7 word on-screen hook in the top safe zone.
2. **Visual change every 1–2 s:** a jump cut on pauses, a punch-in/out (100% to 112%) on emphasis words, or a B-roll/shot change. Dead air over 0.3 s gets cut.
3. **Captions:** 1–3 words at a time, word-synced, heavy sans font (Montserrat/Anton-style, 80–95 px at 1080 w), white with a thick black outline, and the key word in yellow. Keep them in the safe zone: **y 520–1450 of 1920**, with nothing in the bottom 380 px (title/buttons) or the right 140 px (like/comment rail).
4. **Framing 9:16 (1080x1920):** podcast clips get a face-tracked crop of the active speaker over a blurred, darkened copy of the same frame. Gameplay gets a centred 4:5 or full-height crop of the action.
5. **Audio:** voice at -14 LUFS integrated, music ducked to at least 18 dB under the voice (sidechain). Podcast: royalty-free music only (YouTube Audio Library or own), or none. **Marathon: original audio or Bungie's approved music folder only.**
6. **Ending:** the payoff line, then cut. Marathon must end on the phase CTA card.
7. **Export:** H.264 high, 30 fps, AAC 128k, faststart. For Make uploads the file must be 4 MB or less (two-pass to fit). Zapier: aim for 25 MB or less.

## 3. Titles and captions (Tier 1, English)
- Title: 40–60 characters, a curiosity gap or bold claim taken from the clip, no clickbait the clip doesn't pay off. Patterns: "He sued Big Tech for this…", "The stat nobody tells parents", "Why your teen can't put the phone down".
- 1 emoji at most. Hashtags go at the end of the description, and the campaign hashtag is mandatory.

## 4. Campaign A: Social Media Justice (Content Rewards cc01471a…)
- Source: AJ's podcast (youtube 6uSskUaDL90), or footage about social media addiction in young people.
- Description **must include #SocialMediaJustice**. Channel bio link socialmediajusticereview.com (verified in the @prodcatclipai description on 3 Dec).
- Pick the single most emotional or surprising 20–45 s moment: personal stories, shocking stats, "Big Tech knew" admissions, a parent's or teen's harm.
- Upload: Zapier YouTube **#7** (02e4825b-108f-8e96-a543-dd7d995d9d18) → @prodcatclipai UCgI-eXpt7nVxO4HNiC3t1XQ. Always pass connection_id. Never use #8 (the default, a personal channel).
- 1 upload a day, 23:00–23:05 IST. If throttled: stop, no retry, queue for the next day.
- reachclipping.com rules page: not reachable from the clip container (proxy). Get the text from the manager and add its rules here.

## 5. Campaign B: Marathon Symbiosis (Content Rewards d53f84bb…), Clip Influence rules
- **#BungiePartner in every caption** (never #Ad), plus #marathongame.
- Real gameplay or a recognisable feature in the first 3 s. One feature per clip ("New in Marathon: ___").
- Phase 1 (until Dec 7): CTA **"Try Marathon for free December 8–15."** Never "free now" or "free this week". Phase 2 (Dec 8–15) is a separate campaign: CTA "Download and play Marathon for free until December 15." Never imply it's permanently free.
- Footage: Live Content Library on Drive only (1. Gameplay Trailer, 2. Bishop, 3. Silhouette, 5. Dev Insight). Check embargoes: B-Roll Package Dec 4, Cinematic Trailer Dec 7, Expedition Trailer Dec 8; they lift at 6:00 AM PT = 19:30 IST.
- Music: original audio or the "4. Marathon Soundtracks" folder only. No trending audio.
- Approval needs 0.20%+ engagement and a 30%+ US audience. Theme pages need **2,500+ followers or admin permission**. vicecityhqclip-g3s had 0 subs on 3 Dec, so it was HELD pending permission.
- Upload: Make scenario 8773043, channel "vicecityHQclip" → UCS5ybMYlj1cV4XBlXTRH-cg. One run per video, never re-run on an unclear result (check executions_list and the channel feed first). Never edit, activate or deactivate the scenario. Commit-pinned raw GitHub URL, 4 MB or less.

## 6. Post → submit pipeline
Build early. At HH:00 do only the upload (00–05 past the hour). Once it's live: append `campaign_id | video_url | channel | posted_at_IST | status=pending` to content-rewards/submit-queue.md on branch `content-rewards` (pull --rebase, append only, push, retry), then notify Zash and the manager. Zash's laptop submits at :15.
