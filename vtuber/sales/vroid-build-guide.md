# Build Miyu in VRoid Studio (and export a sellable VRM)

**Target look:** adult anime woman (clearly 20s), **long brown hair**, **blue eyes**, soft, cute and friendly.
**Rule:** 100% original. Use only VRoid Studio's built-in parts and textures **you** paint or edit.
No Booth or VRoid Hub base models, hair presets or textures from other creators.

Time: about 2–4 hours the first time.

---

## 0. Before you start: check you're allowed to sell it
Do this first, so you don't waste work. Read the **current** pages on vroid.com yourself; terms can change.

- [ ] **VRoid Studio terms of use / guidelines** (vroid.com → VRoid Studio → terms or FAQ): confirm that models you create, **including built-in preset parts and textures**, may be used **commercially and sold**.
- [ ] Note any **attribution or credit** requirement for VRoid Studio and add it to the listing if needed.
- [ ] Confirm there's no rule against selling models that use **default preset hairstyles or outfits unchanged**. If unsure, customise every preset (colours, shapes, textures) so the result is clearly your own work.
- [ ] Every texture is either **VRoid built-in** or **painted or edited by you**. Write down which, so you can answer buyers' questions.
- [ ] **No** imported third-party items (no Booth hair, eyes, clothes or accessories).
- [ ] Save screenshots of the terms page with the date, as proof of what you agreed to.

If anything is unclear, ask pixiv/VRoid support **before** listing.

---

## 1. New model
1. VRoid Studio → **New** → choose the **female** base.
2. **Save right away** as `Miyu.vroid` (File → Save). Save often.

## 2. Body
- **Height and proportions:** adult proportions. Keep head size moderate (not chibi), normal adult height.
- Slim or average build. Avoid anything that reads as childlike or as sexualised; buyers and platforms care.

## 3. Face
- **Face shape:** soft, slightly rounded jaw, small chin.
- **Eyes:** a little larger than default, slightly droopy outer corners (gentle look).
- **Iris:** **blue**, around `#3F8FE0`, with a lighter bottom gradient and 1–2 white highlights.
  Paint your own iris texture in the texture editor (Eyes → Iris → Edit) so it's unique.
- **Eyebrows:** thin, soft brown, matching the hair.
- **Eyelashes:** medium, darker brown.
- **Mouth:** small. Optionally a tiny fang for character.
- **Blush:** light pink on cheeks (Face skin texture).

## 4. Hair: long brown
1. **Hairstyle → Base hair:** brown, `#5A3A2E`.
2. **Front hair:** soft bangs, slightly parted, ending at eyebrow level so the eyes stay visible.
3. **Side hair:** long locks framing the face down to the chest.
4. **Back hair:** long, to mid-back, with gentle waves.
5. Add 2–3 **thin highlight strands** in a lighter brown (`#8A5D45`).
6. Edit the **hair texture** (Hair → Edit texture) with your own shine streaks, so it's not the stock texture.
7. **Hair physics (Bone tab):** add bones to the back hair and side locks with moderate stiffness, so they swing but don't flop. Test with the **Pose & Animation** preview.

## 5. Outfit
- **Main outfit:** a cute but streamable top (e.g. oversized knit sweater or blouse) and skirt or pants. Recolour **and** edit the texture: add your own pattern, trim or logo so it's clearly original.
- **Optional for Plus tier:** a second outfit (e.g. cosy hoodie with a star choker), exported as a **separate** `.vrm`.

## 6. Accessories (optional)
- Hair clip, choker, headphones. Make them with built-in accessory shapes and your own colours.

---

## 7. Expressions and lip-sync (what buyers and Aiko Studio expect)
VRoid Studio includes these automatically on export. **Check each one** in VRoid's **Expression** preview and fix any that look broken (e.g. teeth clipping, eyes not closing fully):

| Purpose | VRM name (1.0) | VRM 0.x name | Used by Aiko Studio for |
|---|---|---|---|
| Neutral | `neutral` | Neutral | resting face |
| Happy | `happy` | Joy | Happy, Excited, Laughing |
| Angry | `angry` | Angry | Angry |
| Sad | `sad` | Sorrow | Sad, Confused |
| Relaxed | `relaxed` | Fun | gentle smile, fallback |
| Surprised | `surprised` | Surprised | Surprised, Excited |
| Lip-sync A | `aa` | A | mouth open, loud vowels |
| Lip-sync I | `ih` | I | "ee" sounds |
| Lip-sync U | `ou` | U | "oo" sounds |
| Lip-sync E | `ee` | E | "eh" sounds |
| Lip-sync O | `oh` | O | "oh" sounds |
| Blink | `blink` | Blink | auto-blink |
| Blink left / right | `blinkLeft` / `blinkRight` | Blink_L / Blink_R | winks, face tracking |
| Look up/down/left/right | `lookUp` … | LookUp … | eye movement (if eye bones aren't used) |

**Extra custom expressions (optional, Plus tier):**
Aiko Studio automatically uses custom clips named exactly `excited`, `confused` and `laughing` if the model has them.
VRoid Studio itself can't add new expression clips. You'd do it after export in **Blender** (free) with the free **VRM Add-on for Blender**:
make a new expression that mixes existing shape keys (e.g. `laughing` = Joy 100% + A 50% + eyes closed), then re-export.
**Only promise these in the listing if you've actually added and tested them.**

**ARKit 52 blendshapes (perfect-sync, iPhone tracking):** VRoid doesn't create these. Don't advertise "perfect sync" unless you add them later.

---

## 8. Export the VRM
1. **Camera/Export** (top right) → **Export → Export as VRM**.
2. Choose **VRM 1.0** (best for new apps). Optionally also export **VRM 0.0** for older apps like some VSeeFace versions, and include both in the ZIP.
3. **Polygon / material reduction:** keep hair reduction low; set texture atlas to 2048 px. Aim for a file under ~30 MB.
4. **Fill in the metadata (important for selling):**
   - **Title:** Miyu · **Version:** 1.0 · **Author:** your name
   - **Avatar permission:** allow *everyone* (buyers must be able to use her)
   - **Violent / sexual usage:** **not allowed**
   - **Commercial usage:** **allowed** (buyers stream commercially)
   - **Redistribution:** **not allowed**
   - **Modification:** allowed for personal use, redistribution of modified versions **not allowed**
   - **License URL / other:** link to your `LICENSE-Miyu.txt` (e.g. on your Booth page)
5. Save as `Miyu.vrm`.

## 9. Test before selling
1. Open **Aiko Studio** → drag `Miyu.vrm` onto the stage.
2. **Model tab → Model info:** the **"Missing"** list should be empty, or only contain things you chose to skip. Name, author and licence should show your metadata.
3. Click all 8 expressions (keys 1–8). Each should change her face smoothly.
4. **Voice tab → Start microphone** and talk: the mouth should open and close with your voice.
5. **Track tab → Start face tracking:** head and blinks follow you.
6. Check hair physics: shake your head; hair should swing and settle without clipping through her body.
7. Also test in at least one other free VRM app (e.g. VSeeFace on Windows). List the apps you tested in the listing.

## 10. Package
```
Miyu_v1.0_Basic.zip
├─ Miyu.vrm
├─ LICENSE-Miyu.txt
├─ README.txt         (how to load her in Aiko Studio / VSeeFace)
└─ AikoStudio/        (built app; see main README)

Miyu_v1.0_Plus.zip
├─ everything above
├─ Miyu_Outfit2.vrm
└─ Miyu_AltHair.vrm
```
Keep `Miyu.vroid` **private** unless you sell an exclusive or deliberately include it in Plus.
