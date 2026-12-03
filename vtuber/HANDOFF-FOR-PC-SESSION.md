# Handoff from the Aiko / VTuber-studio session

## 1. Branch, PR, files
- Repo: helloaizostudio-blip/bodyglich-drops. Branch: `claude/bodyglich-drops-3ja1ak`.
  Draft PR #2 into `ccr-37fd77a3-zzwzsk`: https://github.com/helloaizostudio-blip/bodyglich-drops/pull/2
- App: everything under `vtuber/` (React + Vite + three.js + @pixiv/three-vrm). Live copy: https://aiko-vtuber-studio.netlify.app
- Model file: `vtuber/public/models/aiko.vrm` (15 MB).
- Docs: `vtuber/README.md`. Reel renderer: `vtuber/scripts/render-reel.mjs`.

## 2. There is no sellable .vrm in this work
- `aiko.vrm` is pixiv's VRoid sample avatar (AvatarSample_A), unmodified. It is not an original
  model and was recorded as not CC0. Do NOT sell or repackage it. It is only a stand-in for the app.
- Everything built on her (blue hair recolour, buns, headphones, wardrobe, hoodie, skirts,
  body/face sliders, chibi form, realistic mode) is runtime code in the web app. None of it is
  baked into a .vrm, and the app has no VRM export. Nothing from this branch can be zipped and sold.
- So the sellable model must be built fresh in VRoid Studio from its built-in presets, as
  MIYU-PROJECT-PROMPT.md says. This work does not replace that plan.

What the app is useful for on the PC (all free):

```
git clone https://github.com/helloaizostudio-blip/bodyglich-drops.git
cd bodyglich-drops
git checkout claude/bodyglich-drops-3ja1ak
cd vtuber
npm install
npm run dev        # then open http://localhost:5173
```

- Test the exported model: drag `Miyu.vrm` onto the stage, or copy it to `vtuber/public/models/`
  and open `http://localhost:5173/?model=/models/Miyu.vrm`. Check blink, mouth, expressions,
  hair physics, gestures.
- Preview video for the listing (optional; needs `npm i -D playwright`,
  `npx playwright install chromium`, and ffmpeg on PATH):
  `node scripts/render-reel.mjs --model /models/Miyu.vrm --script "[wave] Hi! [happy] I'm Miyu! [kiss]" --seconds 12 --out Miyu-preview.mp4`
- Caveats: only ever tested with the VRM 0.x sample. The library supports VRM 1.0 but that path
  is untested here. Wardrobe / hoodie / recolour match the sample's mesh and material names and
  may not work on a new VRoid export; gestures, expressions, camera and reels should. Leave
  Appearance on "Original" for a truthful preview of the product.
- Do not deploy to Netlify from the PC: each deploy costs 15 credits (about 135 of 300 used).

Still missing for a sellable .vrm: the VRoid build itself, expression check, export with
metadata, screenshots, preview video, LICENSE/README, zip, listing (steps 1–8 of the prompt).

## 3. Conflicts with MIYU-PROJECT-PROMPT.md
- Name: the character was renamed from Miyu to Aiko in this session; the site and app say Aiko.
  Pick one for the product.
- Look: later references here were a pale-blue bob with two buns, white headphones, blue eyes,
  with silver-suit and black streetwear-hoodie outfits. The prompt says long brown hair, cream
  sweater, pleated skirt. Decide which look is the product.
- "More realistic / human-like" was requested several times. VRoid is anime only.
- Listing error: "works with VTube Studio (VRM)" is wrong. VTube Studio is Live2D only and
  cannot load VRM. Use VSeeFace, Warudo, VNyan, VMagicMirror, 3tene. Fix README.txt too.
- "Built fully original in VRoid" is only true if nothing from the sample avatar or third-party
  assets is used. Don't start from `aiko.vrm`.
- Keep the prompt's reminder to check VRoid Studio's terms on selling exports before publishing.
