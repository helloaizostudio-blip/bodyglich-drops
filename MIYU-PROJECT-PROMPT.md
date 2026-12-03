# Paste this into a new Claude Code session on your laptop

Open the Claude desktop app, go to **Code**, start a new session in `C:\MiyuStudio`, turn **Computer use** on, then paste everything below the line.

---

You are building and packaging **Miyu**, an original 3D anime VTuber avatar that I will sell online. Work on this Windows laptop: you can use the terminal and you can see and click the screen with Computer use. Ask me before you install anything, buy anything or upload anything.

## Goal
Make a sellable `Miyu.vrm` model in VRoid Studio, test it in my VTuber app, record preview material, and put the finished sale package in `C:\MiyuStudio\release\`.

## Who Miyu is
- An adult anime woman (clearly adult, around 22), friendly and cosy streamer vibe.
- Long brown hair, soft layered, with a side fringe. Light brown with warm highlights.
- Big blue eyes with a soft highlight. Light, natural skin.
- Outfit: an oversized cream knit sweater over a pleated dark-blue skirt, black tights and white sneakers. Optional extra: cat-ear headphones in pastel pink.
- Height around 160 cm. Modest outfit, no NSFW elements.
- Original design: do not copy any existing anime, game or VTuber character. Use only VRoid Studio's built-in presets and edits you make; never import someone else's model, texture or hair preset from Booth, VRoid Hub or elsewhere.

## Steps

1. **Set up**
   - Check if VRoid Studio is installed. If not, tell me and wait. It's free from vroid.com or Steam; I'll install it.
   - Check Git and Node.js. If they're missing, ask me before installing them.
   - Clone `https://github.com/helloaizostudio-blip/bodyglich-drops`, branch `ccr-37fd77a3-zzwzsk`, into `C:\MiyuStudio\repo`. If GitHub asks me to sign in, wait for me.
   - Read `repo/vtuber/README.md`. If the folder `repo/vtuber/sales/` exists, read all of it, especially `vroid-build-guide.md`, and follow it where it's more detailed than this prompt.

2. **Build Miyu in VRoid Studio** (Computer use)
   - New model, female base. Shape the face, eyes, hair, body and outfit to match the description above.
   - Save the project often as `C:\MiyuStudio\Miyu.vroid`.
   - Take a screenshot after each major part (face, hair, outfit) and show me. Wait for my OK or my changes before moving on.

3. **Export as VRM**
   - Export as **VRM 1.0** to `C:\MiyuStudio\release\Miyu.vrm`. If VRM 1.0 fails, use VRM 0.x.
   - Keep polygons and materials reasonable for streaming, around VRoid's default reduction.
   - Metadata: Name "Miyu", Author "Zash", "Allowed user: Everyone", violence and sexual use not allowed, commercial use allowed, redistribution not allowed.
   - Make sure these expressions export: neutral, happy (joy), angry, sad (sorrow), relaxed (fun), surprised, blink, blink left, blink right, plus mouth shapes **aa, ih, ou, ee, oh** for lip-sync.

4. **Test it in my app**
   - In `repo/vtuber`, run `npm install`, then `npm run dev`, and open http://localhost:5173 in Chrome.
   - Drag `Miyu.vrm` onto the stage. Check Model info for a "Missing" list, and fix anything missing in VRoid, then re-export.
   - Test keys 1–8 for expressions, the mic lip-sync and face tracking. Tell me what works and what doesn't.

5. **Preview material**
   - Using the app (studio background), take 5 PNG screenshots: front bust, smiling, surprised, side angle, full body. Save them in `release\screenshots\`.
   - Use the **Record reel** button to record a 20–30 s preview: idle and blinking, then cycle through the expressions, then talk using a short audio clip or text-to-speech. Save it as `release\Miyu-preview.webm`, plus an MP4 copy if ffmpeg is available.

6. **Package**
   - Copy `repo/vtuber/sales/LICENSE-Miyu.txt` into `release\`. If it isn't there, write a simple one: streaming, YouTube and VTuber use OK, including commercial; no resale or redistribution; no AI or ML training; no NSFW use.
   - Zip `Miyu.vrm` and the licence into `release\Miyu-VRM-v1.zip`.
   - Write `release\README.txt` with how to use the model in VSeeFace, VTube Studio (VRM) or my app.
   - Copy the listing text from `repo/vtuber/sales/listing.md` into `release\listing.txt`, ready for me to paste.

7. **Stop and report**
   - List the files in `release\`, show me the screenshots, and give me a short checklist of what I must do myself:
     - Confirm on vroid.com that VRoid's terms allow selling exported models.
     - Create the Booth.pm or Gumroad listing.
     - Upload the zip, preview video and screenshots.
   - Don't publish or upload anything yourself.

## Rules
- Free only: don't spend money or paid credits.
- If something is stuck for more than 10 minutes (a VRoid crash, a blocked install), stop and tell me what happened and what you need.
