# Miyu: prompt for normal Claude (desktop app chat)

**Before you paste:**
1. Install **VRoid Studio** (free, vroid.com or Steam) and open it once.
2. In the Claude desktop app, open **Settings** and turn on **Computer use**, if you see it. With it on, Claude clicks for you. Without it, Claude guides you step by step and you click.
3. Make the folder `C:\MiyuStudio\release`.
4. Start a new chat and paste everything below the line.

---

Help me build and package **Miyu**, an original 3D anime VTuber avatar that I'll sell on Booth.pm and Gumroad. I'm on a Windows laptop with VRoid Studio installed. If you have Computer use, operate VRoid and Windows yourself and show me progress. If you don't, guide me one small step at a time and wait for my screenshot after each step. Don't buy, upload or publish anything.

## Who Miyu is
**Reference sheets:** `miyu/miyu-sheet-b.png` (main, with hex colours) and `miyu/miyu-sheet-a.png` (hair and outfit details), on GitHub branch `ccr-e2de9435-nq47ub`. Match them as closely as VRoid allows.
- An adult anime woman, 22, 160 cm. Calm, cosy streamer vibe.
- **Hair:** long, soft and layered, to mid-back, with a side-swept fringe and a small ahoge. Chestnut brown (#6B4E4B) fading to honey-gold tips (#E8C07A) in the lower third. One thin braid on the left side with 2–3 small gold star clips.
- **Eyes and face:** big sky-blue eyes with star-shaped highlights, a small beauty mark under the left eye, light skin and a soft blush.
- **Outfit:**
  - an oversized cream cable-knit sweater (#F5EBC8), slightly off one shoulder, with a lavender crescent moon on the chest (#B7B0D8)
  - a pleated navy mini skirt (#3D4A6B), modest length
  - black opaque tights
  - chunky white sneakers with pink laces
- **Accessory:** pastel-pink (#F7D9DF) cat-ear headphones worn around the neck, with glowing ears. Make a second version with the headphones on her head, as an extra in the Plus tier.
- Modest, nothing NSFW.
- **Original only:** use VRoid Studio's built-in presets and my own edits. Don't copy any existing anime, game or VTuber character. Don't import anyone else's model, texture or hair from Booth, VRoid Hub or anywhere else. The reference sheets are our own AI concept art and are used only as a guide.

## Steps
1. **Build her in VRoid Studio:** New model, female base. Do the face, then the eyes, the hair, the body and the outfit. After each part, show me a screenshot and wait for my OK. Save often as `C:\MiyuStudio\Miyu.vroid`.
2. **Check expressions:** in the Face tab, make sure these look good: neutral, joy, angry, sorrow, fun, surprised, blink, blink left, blink right, and the mouth shapes A, I, U, E, O. Fix anything that clips or looks broken.
3. **Export:**
   - File, then Export as VRM. Use VRM 1.0, or VRM 0.x if 1.0 fails. Keep VRoid's default reduction settings.
   - Metadata:
     - Title: Miyu
     - Author: Zash
     - Allowed users: Everyone
     - Violence: not allowed
     - Sexual: not allowed
     - Commercial use: allowed
     - Redistribution or modification: not allowed
   - Save as `C:\MiyuStudio\release\Miyu.vrm`.
4. **Screenshots:** use VRoid's **Photo Booth** for 5 PNGs: front bust, smiling, surprised, side angle, full body. Use a plain soft-colour background, and save them in `release\screenshots\`.
5. **Preview video, 20–30 s:**
   - In Photo Booth, play poses and animations and switch between expressions.
   - Record the VRoid window with the Windows **Game Bar** (Win + Alt + R to start and stop).
   - Move the video into `release\` as `Miyu-preview.mp4`.
6. **Quick test (optional):** load `Miyu.vrm` in VSeeFace, which is free from vseeface.icu. Check that she loads, blinks and moves her mouth with the mic. If VSeeFace isn't installed, ask me first.
7. **Package:**
   - Create `release\LICENSE.txt` with the licence text below.
   - Zip `Miyu.vrm` and `LICENSE.txt` together into `release\Miyu-VRM-v1.zip`.
   - Create `release\README.txt` explaining how to use her in VSeeFace or Warudo: load the VRM, then use webcam tracking.
8. **Listing:** polish the listing draft below into final Booth and Gumroad text, and save it as `release\listing.txt`.
9. **Report:**
   - Show me what's in `release\`.
   - Remind me to check on vroid.com that selling VRoid exports is allowed before I publish.

## Licence text (for LICENSE.txt)
```
Miyu VRM Model v1 by Zash
You MAY: use Miyu for streaming, YouTube, TikTok and other videos, including monetised and commercial content; adjust settings for your own use.
You MAY NOT: resell, share or redistribute the model files (edited or not); claim you made Miyu; use Miyu for NSFW, hateful or political content; use the model or its images to train AI/ML.
Credit "Model: Miyu by Zash" is appreciated but not required.
```

## Listing draft
**Title:** Miyu – Original Anime VTuber Model (VRM) | Ready to Stream

**Description:**
Meet Miyu, a cosy, friendly anime VTuber with long brown hair and big blue eyes, ready for your stream. She's built fully original in VRoid and works with VSeeFace, Warudo, VNyan, VMagicMirror, 3tene and any VRM app.

**Features:**
- Full expressions: happy, angry, sad, relaxed, surprised, blinks
- Lip-sync mouth shapes (A, I, U, E, O)
- Hair and skirt physics
- Webcam tracking ready

**Includes:**
- Miyu.vrm
- Licence
- Setup guide

**Prices:**
- Basic, non-exclusive: $19
- One-owner exclusive: DM me, from $199. If someone buys the exclusive, I stop selling her.

**Tags:** vtuber, vrm, vroid, anime avatar, streaming, vtuber model, vseeface
