---
name: pro-motion-editor
description: Pro video editing and motion graphics, built in code and rendered with ffmpeg. Use when asked to make a motion graphics video, reel, short, promo, explainer, kinetic typography, animated captions, logo sting or title sequence; to recreate or match the style of a reference video or reel; to analyse a video's editing, pacing and transitions; or to edit footage (cuts, speed ramps, captions, grade, sound design, export for Reels/Shorts/TikTok).
---

# Pro Motion Editor

Three jobs, one toolchain: **analyse** a reference, **animate** an original film in the same language, **edit and finish** it with sound. Everything is drawn by code (HTML painted one frame at a time, captured with Playwright, encoded with ffmpeg), so renders cost nothing and every frame is repeatable.

Scripts live in `scripts/` next to this file. Call them by full path; they need `node`, `ffmpeg`, and Playwright's Chromium.

| Script | What it does |
|---|---|
| `analyze.mjs <video> [out]` | Reference breakdown: cut list, shot lengths, palette, tempo, onsets, plus labelled still sheets |
| `render.mjs <project>` | Renders `<project>/index.html` to `out/film.mp4`. `--contact`, `--at`, `--strip a,b` for stills |
| `sound.mjs <project>` | Builds `sounds/audio.wav` from `sounds/cues.json` (synthesized SFX + the user's music) |
| `lib/motion.js` | Easing, tween, keys, spring, stagger, split (mask reveals), seeded rng, noise, beat helpers |
| `lib/kit.js` | Bigger moves: `whip` camera + `mountBlur`, `zoomTo` screen-in-screen, `typeOn`, `drawVoxels`/`buildOrder`/`island`, `mountCode` wall, `mountGrain`; soft style: `softWords`/`focusIn`, `scatter`, `orbit`, `mountPixels` |
| `template/` | A working 9s vertical film with sound. Copy it to start; render it first if anything breaks |
| `examples/prompt-to-world/` | 7s landscape: typed prompt over a code wall, voxel island build, pull-out through a monitor |
| `references/reel-playbook.md` | The fast captioned explainer-reel format (hook, dive, set pieces, collapse, inversion, ask): structure, style spec, move-to-helper map. **Read it when the user wants "that kind of video" or a tool/idea explainer** |
| `references/soft-promo-playbook.md` | The calm, light product-promo format (small type that focuses in, chat bubbles, scattered cards, glow logo). **Read it for an app, service or brand launch that should feel premium rather than loud** |
| `examples/soft-promo/` | 9s landscape in that style: chat bubble, card scatter, glow lockup |

## User rules (these override everything else in this skill)

- **Never use Higgsfield** (any `mcp__higgsfield__*` tool) for images, video or anything else, unless the user asks for it by name in that request. Set by the user after a session spent Higgsfield credits on generated people without asking first.
- Before spending credits on any paid generator, say which service and roughly what it costs, and get a yes first. Prefer drawing it in code or using the user's own files.

## 1. Get the reference onto disk first

You cannot match a video you have not watched. Never describe or imitate a reference from its URL, caption or guesswork.

1. Try `yt-dlp -o ref.mp4 <url>` (pip install yt-dlp). Instagram, TikTok and YouTube are usually **blocked in cloud sessions**.
2. If blocked: a connected analysis tool that accepts the page URL (vidIQ `vidiq_watch_shortform_content`, 10 credits) gives a written walkthrough. Tools that take a media file (Higgsfield, Picsart) do not accept an Instagram page link.
3. If neither works, say so in one line and ask the user to upload the video file to the chat. Carry on with whatever does not depend on it.

Put a downloaded file in its own empty directory. Then:

```
node scripts/analyze.mjs ref/ref.mp4 ref/analysis
```

**Read every sheet with the Read tool**: `shots.jpg`, `dense.jpg`, then each `cut-NN.jpg`. The report gives timing; the look only comes from the images. Seamless morphs do not register as cuts, so find them in `dense.jpg` and pull a strip of that window with ffmpeg.

Write the analysis as a **style spec**, not a description:

- Frame, length, shot count, average shot length, the rhythm (does it cut on the beat? every beat or every two?)
- Palette as hex: background, ink, the one accent
- Type: serif or sans, weight, case, tracking, size as a share of frame width, alignment
- The motion vocabulary: list each distinct move with its duration in frames and its easing feel (snap, glide, overshoot, bounce). There are usually only five to eight
- Transitions: what carries from one shot into the next
- Texture: grain, glow, blur, shadows, gradients, 3D, footage or pure graphics
- Sound: tempo, where whooshes and hits land relative to the moves

Match the **language** (pacing, type scale, move set, palette logic), never the content. Do not copy the reference's words, logo, characters, footage or music.

### Pick the style before the storyboard

Two house styles are documented from analysed references. Choose one (or analyse a new reference) and say which:

| | Explainer reel (`reel-playbook.md`) | Soft promo (`soft-promo-playbook.md`) |
|---|---|---|
| For | an idea, a tool, a how-it-works, a hot take | an app, a service, a brand |
| Ground | dark, warm, spotlit, grain | light, empty, clean |
| Type | huge condensed caps, boxed punch word, mono labels | small sentence-case grotesk |
| Arrival | mask reveals, stamps, springs | words focusing in |
| Transition | whip-pan with blur | hard cut between grounds |
| Sound | whooshes, hits, beat-cut | soft bed, ticks |

The craft rules below are written for the first; the soft playbook lists where it deliberately differs.

## 2. Brief and storyboard

Brief in six lines: subject, audience, frame, length, tone, and what the viewer should do at the end. Build backwards from that final frame.

Storyboard as numbered shots, four lines each: time range, Action, On screen (the exact words), Becomes (how it turns into the next shot). 8 to 15 seconds is 5 to 9 shots. Reading ceiling: about three words per second.

If the user asked you to just make it, pick sensible answers, state them in the brief, and build. If they are available and the choices are theirs (their brand, their message), show the storyboard and take notes by shot number before rendering.

## 3. Build the film

```
cp -r template <project>      # index.html, sounds/cues.json
```

**The one rule: a film is a pure function of time.** The page defines

```js
window.FILM = { duration, fps, width, height, shots: [{ still: 0.9 }, ...] }  // one mid-shot time per shot
window.seek = t => { /* paint the whole frame for time t, from scratch */ }
```

- No CSS transitions or animations, no timers, no `requestAnimationFrame`, no `Math.random` (the renderer makes it throw; use `rng(seed)`). Nothing carried between frames.
- Design at 1080 wide and scale the stage, so 4K is `SCALE = 2`, not an upscale.
- Anything that moves must be `display:block` or `inline-block`. Transforms are ignored on inline elements.
- Under a blanket `.scene * { position:absolute }` rule, add `.scene span { position:static }`, or `split()` reveals collapse and the text vanishes.
- Measure nothing by guesswork: condensed display faces run wider than expected, so lay words out with flexbox and a `gap` instead of hard-coded `left` values.
- Put every shot boundary in one `T = {...}` object, so retiming is one edit and the cue sheet can reference the same numbers.

### The move set (all in `lib/motion.js`)

| Move | How |
|---|---|
| Mask reveal (text rises out of nothing) | `split(el, 'lines'|'words'|'chars')`, then `translateY(tween(t, start, .55, 115, 0))%` |
| Staggered arrival | `stagger(start, i, 0.06)` as each item's start |
| Snap in, settle | `ease.outExpo` over 0.4 to 0.6s |
| Anticipate then leave | `ease.inExpo` or `ease.inBack` over 0.3 to 0.4s |
| Pop, bounce | `spring(t, start, { freq: 3, damp: 0.5 })` as a scale |
| Shape becomes the next thing | `lerp` left/top/width/height/radius with one `ease.inOutExpo` progress |
| Counter | `count(t, start, dur, to)` with `tabular-nums` |
| Multi-step path | `keys(t, [[0, a], [0.4, b, ease.outBack], [1.2, c]])` |
| Camera push or drift | scale or translate the whole stage; `noise(t * 0.6, seed)` for handheld |
| Motion blur | `speedBlur(fn, t)` as a `filter: blur()` on fast moves |
| Pulse on the beat | `pulse(t, bpm, offset)`; `beat(bpm, n, offset)` for cut times |

### Bigger moves (`lib/kit.js`)

- **Whip-pan between scenes.** Lay scenes side by side at `i * 1920`. `const cam = whip([0, 2.4, 4.8])` takes the time the camera arrives at each; move the world by `-cam.x(t)`, feed `cam.blur(t)` to the setter from `mountBlur(stage)`, hide scenes where `!cam.near(t, i)`. Put the arrival times on beats.
- **Screen-in-screen.** `outer.style.transform = zoomTo(rect, p)` where `rect` is the inner screen's box in the outer scene. p 0 to 1 pulls out to reveal the frame around it; 1 to 0 dives in. Render the inner scene at full size inside the rect with a `scale()`.
- **Typed text.** `el.textContent = typeOn('make it pop', t, start, 15)`. Pair with a `click` cue every few characters.
- **Voxels.** `const build = buildOrder(island(3), { start: 2 })`, then per frame `drawVoxels(ctx, build(t), { ox, oy, size })` on a cleared canvas. Any `[{x, y, z, color}]` list works.
- **Grain** roughly doubles render time. Leave `mountGrain` out for drafts and stills.

### Craft rules

- **Everything eases.** Fast out, slow in. Most moves land in 0.3 to 0.6s; under 0.15s reads as a cut.
- **Transform, never dissolve.** Each shot reuses something from the last: a bar grows into a card, a card shrinks into a row, a dot becomes the logo's full stop. No cross-fades, no everything-fades-in.
- **Overlap.** Stagger arrivals 40 to 90ms. Exits start before the next entrance finishes.
- **One accent colour**, neutrals for the rest. Dark fields suit phones and hide compression.
- **One display face, big.** Headline about 4x the body size, tracking tightened (-0.03 to -0.05em), line height about 0.92 to 1.1. Body never under 3% of frame height. Lines under 30 characters.
- **Vertical safe area:** keep type out of the top 12% and bottom 20% (platform UI), and 8% in from the sides.
- **Movement in frame one.** Open on the most interesting thing, not a logo. Something new every 2 to 4 seconds.
- **Hold the last frame a full second or more.** It carries the call to action.
- Never: centred title on a gradient, particles or confetti, drop shadows for depth, three typefaces, a new colour each shot, constant-speed motion.

## 4. Review stills before any full render

```
node scripts/render.mjs <project> --contact          # one still per shot
node scripts/render.mjs <project> --strip 1.7,2.5    # every frame across a transition
node scripts/render.mjs <project> --at 0.1,0.3,0.5   # chosen moments
```

Read the images. A contact sheet shows where each shot settles and hides what happens on the way, so **strip every transition** and look for: elements that pop instead of move, text crossed by a passing shape, two things fighting for the eye, jumps in position or colour, dead stretches where nothing moves.

Score out of 10: hook in the first two seconds, readability at phone size, motion quality, variety, brand accuracy, each shot transforming into the next. Fix the lowest three and repeat until all are 8 or above. When matching a reference, put your contact sheet beside its `shots.jpg` and compare type scale, density and palette directly.

## 5. Sound

Lock the picture first; any retime moves every sound. Write `sounds/cues.json`:

```json
{ "duration": 9,
  "music": { "file": "track.mp3", "gain": -8, "fadeOut": 0.8 },
  "cues": [ { "t": 2.10, "sfx": "whoosh", "gain": -6 }, { "t": 2.35, "sfx": "sub", "gain": -4 } ] }
```

`t` is where the sound **peaks**, so set it to the moment the move lands. Built-in SFX are synthesized (no licences): `whoosh` and `whooshUp` on travel, `hit` and `sub` on landings and reveals, `pop`, `tick`, `click` on small arrivals (stagger them with the visuals), `riser` into the final reveal, `shimmer` on the end frame. A `file` cue plays the user's own sound.

Mix: music around -8 dB under the effects, small sounds -8 to -12, one big hit per film at -3. Not every move gets a sound; score the three or four that matter.

**Music is the user's to supply.** Do not download or rip a track, and never lift the reference's audio. With no music, ship SFX only and say so. If they give a track, run `analyze.mjs` on it for tempo and onsets, then set shot times with `beat(bpm, n, offset)` so cuts land on beats.

```
node scripts/sound.mjs <project>     # writes sounds/audio.wav
node scripts/render.mjs <project>    # muxes it, normalised toward -14 LUFS
```

## 6. Render and check

```
node scripts/render.mjs <project>                 # out/film.mp4 at FILM size
node scripts/render.mjs <project> --scale 0.5     # quick half-size look
```

1080x1920 at 30fps is the working default (about 15s per 9s of film in a cloud container). For 4K set `SCALE = 2` in the page; 60fps only on request. Output is H.264, yuv420p, CRF 16, BT.709 tagged, faststart: correct for Reels, Shorts and TikTok as is.

Before handing over: `ffprobe` the file (size, duration, colour tags, audio stream), pull stills from the first and last second of the mp4 itself, and confirm the end frame holds. Report path, resolution, frame rate, duration, size, render time, and whether it has audio. Say where it was rendered (cloud container or their machine).

Deliver with the file-sending tool. In a cloud session the container is temporary: keep project source in the repo, and do not commit large renders unless the user asks.

## 7. Editing footage

When the job includes real footage rather than pure graphics. Probe first (`ffprobe`), work on copies, always re-encode cuts for frame accuracy.

```bash
# frame-accurate cut
ffmpeg -ss 12.40 -to 18.95 -i in.mp4 -c:v libx264 -crf 16 -c:a aac out.mp4
# jump cuts: keep several ranges, joined
ffmpeg -i in.mp4 -filter_complex "[0:v]trim=2:5,setpts=PTS-STARTPTS[v0];[0:a]atrim=2:5,asetpts=PTS-STARTPTS[a0];[0:v]trim=9:12,setpts=PTS-STARTPTS[v1];[0:a]atrim=9:12,asetpts=PTS-STARTPTS[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1" out.mp4
# reframe landscape to 9:16 (centre crop; change the x term to follow the subject)
ffmpeg -i in.mp4 -vf "crop=ih*9/16:ih:(iw-ih*9/16)/2:0,scale=1080:1920" out.mp4
# speed ramp: 2x then 0.5x slow-mo (interpolated)
ffmpeg -i in.mp4 -filter_complex "[0:v]trim=0:2,setpts=(PTS-STARTPTS)/2[a];[0:v]trim=2:3,setpts=(PTS-STARTPTS)*2,minterpolate=fps=60[b];[a][b]concat=n=2:v=1" -an out.mp4
# punch-in zoom on a beat (1.0 -> 1.15 from 3.0s over 0.2s)
ffmpeg -i in.mp4 -vf "scale=iw*min(1.15\,1+0.15*clip((t-3)/0.2\,0\,1)):-2:eval=frame,crop=1080:1920" out.mp4
# grade: contrast, saturation, gentle teal/orange, grain
ffmpeg -i in.mp4 -vf "eq=contrast=1.08:saturation=1.12,colorbalance=rs=.04:bs=-.04:rh=.03:bh=-.03,noise=alls=6:allf=t" out.mp4
# silence removal for talking heads: find the gaps, then cut them with the trim/concat pattern
ffmpeg -i in.mp4 -af silencedetect=n=-35dB:d=0.35 -f null - 2>&1 | grep silence_
```

**Graphics over footage.** The renderer outputs opaque mp4, not a transparent overlay, so composite the other way round: put the footage *in the page*. Extract frames (`ffmpeg -i clip.mp4 -vf fps=30 frames/%05d.jpg`) and have `seek(t)` set an `<img>` to `frames/${String(Math.floor(t * 30) + 1).padStart(5, '0')}.jpg`, awaiting `img.decode()` (make `seek` async; the renderer awaits it). Titles, captions, masks and transitions then sit on top with the full move set.

**Captions.** Get word timings (a transcription tool, or the user's script with timings), then render them in the page: two to four words on screen, the spoken word in the accent colour, each word arriving with a 0.12s `spring` scale from 0.85. Bottom third, above the platform UI line.

## Honest limits

- Code-drawn graphics: shapes, type, the user's images and footage. No generated photographic footage or actors; that needs a video model, which costs credits and is the user's call.
- A reference that cannot be downloaded or watched cannot be matched. Say so; do not improvise a "similar" film.
- Renders in a cloud session happen in the cloud container, not on the user's machine.
