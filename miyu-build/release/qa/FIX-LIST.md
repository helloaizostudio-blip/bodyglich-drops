# Miyu: QA result and fix list

Checked: `miyu-build/models/Miyu.vrm` and `Miyu-chibi.vrm` at commit 8a7bd03.
Tools: `vtuber/scripts/qa-vrm.mjs` and `render-previews.mjs` on branch `claude/bodyglich-drops-3ja1ak`.
Renders in `renders/` are from a three.js VRM viewer (not VRoid, not VSeeFace), with no recolouring.

## Verdict

- **Technically sellable: yes.** Both files pass every check (reports: `QA-REPORT.md`, `QA-REPORT-chibi.md`).
  Metadata is right (Miyu / Zash, commercial use allowed, redistribution prohibited, no violent or sexual
  use), all 14 expressions exist and move, eye look-at, 54 humanoid bones with fingers, hair and skirt
  physics with colliders, 52k triangles, 17 materials, textures up to 2048 px.
- **Matches the concept sheet: partly.** Face, eyes, hair colour, tights and sneakers are close. The sweater
  and the missing headphones are the big gaps. As she is now she is a decent VRoid model, not the
  character on the sheet. Do not use the concept sheet as a listing image without the fixes below, or
  buyers will feel misled.

## Must fix before selling (in priority order)

VRoid menu and slider names below are from memory and may differ in VRoid Studio 2.3: treat them as
where to look, not exact labels. The colours and the described result are what matter.

1. **Skirt turns purple in shadow.** The skirt's lit colour is navy, but its shade colour is still VRoid's
   default pink (0.97, 0.81, 0.86). In any app or lighting where the skirt is shaded it renders
   purple-magenta (see `renders/05-full-body.jpg`, `04-side-angle.jpg`).
   Fix: Outfit > Bottoms > the skirt > Shader Color > **Shade Color** = dark navy `#2A3350`
   (Base Color stays `#3D4A6B`). Re-export.
2. **Sweater shape is a cape, not a sweater.** Wide open bell sleeves ending at the forearm with white
   frill cuffs, a white high frill collar and a tasselled knot ribbon. The sheet shows an oversized
   pullover with long sleeves and ribbed cuffs, slightly off one shoulder, no collar, no ribbon.
   Fix: change the Tops base item to a long-sleeve knit / oversized sweater or hoodie-without-hood
   template (Tops > "Long-sleeved T-shirt" or "Sweater/Parka" presets), set Sleeve length to max and
   sleeve width medium-large, then re-apply the cable-knit texture. In the texture editor, erase
   (transparent) or paint cream over the collar, the frill cuffs and the knot ribbon layers. If a layer
   cannot be removed, hide the inner blouse: Tops parameters > lower "Collar"/"Frill" sliders to 0.
3. **Moon patch is far too big and half off the body.** It covers the whole side of the chest and wraps
   under the arm, and reads as a purple shell. The sheet has a small crescent (about 4 cm) on her left
   chest. Fix: in the Tops texture, scale the moon layer to about 20 to 25 % of its current size and move
   it up and toward the centre of her left chest (viewer's right), fully on the front panel.
4. **Sweater colour is yellow-beige, not cream.** It reads around `#E8CF9A`; target is `#F5EBC8`. The
   cable texture is also very high-contrast and stretches on the sleeves. Fix: lower the knit layer's
   contrast/opacity to about 50 % over a flat `#F5EBC8` fill, and set the Tops Shade Color to a light
   warm `#E6D9B4` (not pink).
5. **Chibi listing image is an editor screenshot** (`screenshots/04-chibi.jpg` shows the 89.5 cm height
   ruler and the editor floor) and her legs show a blotchy pink texture. Retake it in Photo Booth on a
   plain background, and check the leg/sock texture on the chibi: the socks layer looks partly
   transparent over the skin.

## Should fix (clearly different from the sheet)

6. **Hair gradient is only on the front strands.** From the back, gold shows on a few lower strands and
   the big back panel is flat brown with a hard edge. Sheet: the whole lower third fades to gold.
   Fix: paint the same gradient on the **back hair** texture (the HairBack material uses its own
   texture), soft edge starting about 60 % down.
7. **Fringe is a centre curtain that covers the inner half of both eyes.** Sheet: side-swept fringe with
   both eyes clear. Fix: Hair > Front hair > pick a side-swept preset, or lower fringe length / raise
   "part" so the eyes are not crossed by strands.
8. **Gold starts at cheek level on the side locks**, which looks like blonde highlights next to her face.
   Start it lower (shoulder level) to match the sheet.
9. **No star hair clips, one braid became two.** Either add 2 or 3 small gold stars by painting them on
   the braid texture, or drop the stars from the listing text (already not mentioned, good).
10. **No blush, beauty mark barely visible.** In the renders her cheeks are flat. Face > Cheek > raise
    blush opacity; enlarge the beauty mark slightly (it disappears below about 800 px height).
11. **Hair is poker-straight.** Sheet hair is soft and wavy. If the back-hair preset has a wave/curl
    parameter, raise it a little.
12. **Pink cat-ear headphones are missing** and they are the most recognisable part of the design. VRoid
    has no such part, so this needs Blender or Unity (import a headphone mesh and attach to the neck /
    head bone). Without it, do not show the concept sheet as product art; the current listing note
    ("label it concept art: the model does not have the headphones") is the minimum.

## Checked and fine

- Expressions: happy, sad, angry, surprised, blink, A and O mouth shapes all render without clipping
  (`renders/qa-face-*.jpg`, `02-smile.jpg`, `03-surprised.jpg`).
- Eyes: sky-blue with star highlights, good.
- Tights, sneakers with pink laces, height and proportions: good.
- README and LICENSE in `shop/`: correct, including "VTube Studio does not load VRM".

## Listing notes (`shop/listing.txt`)

- "IMAGES TO ATTACH" names (`01-miyu-fullbody.png` ...) do not match the files in `screenshots/`
  (`01-front-fullbody.png` ...). Rename one side.
- `screenshots/01-front-fullbody.png`: she fills about a quarter of the frame. Retake closer.
- "honey-gold strands" is accurate for the current hair; change to "honey-gold tips" only after fix 6.
- The zips named under FILES TO UPLOAD are not on this branch (fine, but build them only after re-export).
- Still open for the owner: confirm VRoid Studio's terms allow selling exports before publishing.

## Not checked

- Chibi was not rendered here, only its file was checked. Lip-sync by ear, VSeeFace tracking and the
  OBS scene were not tested from the cloud.
- A 20 s preview video (`Miyu-preview.mp4`) is rendered from the current model for review only. Re-render
  after the fixes; do not upload this one.
