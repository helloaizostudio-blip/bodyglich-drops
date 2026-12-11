# Task for Blocky (Claude on Zash's PC): COLORS Are Banned

Build the next Blockheads episode in Roblox Studio on this PC. The script is already APPROVED, so don't wait for script approval.

1. Read `C:\Users\Acer\Downloads\code control\BLOCKHEADS_colors_banned_PROMPT.md` ("In This World, COLORS Are Banned", ~2:10, full script + build rules). Follow it; it wins over anything below if they conflict.
2. Clone/pull github.com/helloaizostudio-blip/bodyglich-drops, branch `ccr-c14580b5-byfcok`. Read `blockheads/ROBLOX_STUDIO_PROMPT.md`. Copy `.claude/skills/roblox-story-shorts/` into `~/.claude/skills/`, read its `SKILL.md` and `references/gotchas.md`, and follow that pipeline: Kokoro voice → assets (ForgeGUI Route A; free Route B for anything Forge can't do) → build world + cast in Studio via the Roblox Studio MCP → timeline cinematic → choppy MCP previews, 2-3 fix passes.
3. Mandatory music: `blockheads/music/numbers_temporex.mp3` under the ENTIRE video (loop, ~-14 dB under the voice, fade over the last 1.5 s). Kokoro voices: narrator/Leo am_echo 0.9, Zash am_echo 1.14, Mom af_heart 1.0, Dad bm_george 1.0, unless the prompt file says otherwise. Ask Zash before installing anything big beyond the Kokoro venv/model.
4. Tell Zash the moment you need him: (a) Studio Properties → Lighting → Technology → Future; (b) press Play and start OBS at 60 fps during the countdown, then hand over the recording.
5. Finish: a 1080x1920 30 fps final with voice + music + captions; a 720x1280 YouTube copy around 8-10 MB (~2:10, so about `-b:v 450k -maxrate 600k -b:a 96k`); and `blockheads/<slug>.md` with the YouTube title (ending " #shorts"), description + hashtags, and a pinned-comment idea. Show Zash a contact sheet + the mp4 for approval, then commit `blockheads/blockheads_<slug>.mp4` + `blockheads/yt/blockheads_<slug>_yt.mp4` + the .md and push to `ccr-c14580b5-byfcok` (never main, no PR, no AI model names in commit messages).
6. Do NOT post anywhere. The cloud session uploads it in the daily 8:15 PM IST YouTube slot (after Shadow on 4 Dec).

Done = a pushed commit with those 3 files; tell Zash the commit sha.
