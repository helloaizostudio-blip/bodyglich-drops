# Blockheads engine

This engine renders Blockheads episodes from code. It builds a three.js scene in headless Chromium (SwiftShader WebGL2) and steps it frame by frame. The frames are encoded as JPEG and piped to ffmpeg, which writes H.264 yuv420p at 1080x1920 and 30 fps. Everything is driven by one timeline JSON file. Rendering is deterministic: every frame is a pure function of `t`, so parallel workers can split up the frames safely.

```
cd blockheads/engine
npm install                      # installs three (only dependency; playwright is preinstalled globally)
export PATH=/opt/node22/bin:$PATH

node render.js timelines/demo.json --sheet                 # full res, 3 workers -> out/demo.mp4 + out/demo_sheet.png
node render.js timelines/demo.json --workers 4             # more parallel browsers (4 CPUs: 3-4 is the sweet spot)
node render.js timelines/demo.json --res half              # render 540x960, lanczos-upscale to 1080x1920 (fast preview)
node render.js timelines/demo.json --stills 0.5,3.5,7.9    # PNG stills -> out/demo_t3.50.png ...
node render.js ep.json --from 10 --to 20 --out out/part.mp4
```

Options: `--out file.mp4`, `--res full|half|WxH`, `--workers N` (default 3), `--from/--to` (seconds),
`--stills t,t,...`, `--sheet` (3x3 contact sheet next to the mp4), `--crf 18`, `--q 0.92` (JPEG quality),
`--msaa 4` (0 disables MSAA for speed), `--shadow 2048` (shadow map size).

Measured speed on 4 CPUs with no GPU, demo street set, 240 frames:

| resolution | workers | steady s/frame (wall) | incl. browser start |
|---|---|---|---|
| 1080x1920 | 1 | 0.33 | 0.42 |
| 1080x1920 | 3 | 0.14 | 0.19 |
| 1080x1920 | 4 | 0.13 | 0.17 |
| 540x960 (upscaled) | 1 | 0.11 | 0.135 |
| 540x960 (upscaled) | 3 | 0.075 | 0.10 |

At full res a 130 s episode (3900 frames) takes about 9-10 minutes with 4 workers.

## Files
- `render.js` is the Node CLI. It runs a static server, launches the Playwright workers, and handles ffmpeg segments, concat and the contact sheet.
- `web/main.js` is the runtime. It exposes `window.renderFrame(t)`, `window.renderAndGrab(t,q)` and `window.grabPNG()`.
- `web/character.js`, `web/looks.js`, `web/face.js`: the blocky humanoid, the cast presets and the canvas-texture faces.
- `web/actions.js`: locomotion and pose evaluation (actions, gestures, talk, blink).
- `web/sets.js`, `web/props.js`, `web/build.js`: sets, props and geometry helpers.
- `web/camera.js`: shot types and shake.
- `web/post.js`: colour-pop composite (desaturate, bloom, vignette, grain, whip blur).
- `timelines/demo.json` is the 8 s demo. `timelines/test_sets.json` exercises every set and most of the cast.

## Colour system
Everything is authored in full colour. Every material writes a "pop" amount into the alpha channel of the HDR render target. The pop amount is the larger of two values:
- the uniform of the object's pop group, and
- a world-space "spread" sphere.

The composite pass then outputs `mix(grey, colour * saturation boost, pop)`. Only popped pixels feed the bloom. Because occlusion and MSAA edges come straight from the real render, colour does not leak between objects.

Pop groups:
- **Actors:** one group per actor id.
- **Props:** one group per prop id.
- **Set parts:** grouped as `street.house3`, `street.houses*`, `street.trees`, `street.road`, `street.sidewalk`, `street.poles`, `street.clouds`, `street.misc`, `street.auto`, `home.sofa`, `home.tv`, `home.walls`, `home.window`, `home.decor`, `home.fan`, `home.plant`, `home.table`, `home.door`, `home.room`, `classroom.board`, `classroom.desks`, `classroom.posters`, `classroom.windows`, `checkpoint.van`, `checkpoint.barrier`, `checkpoint.booth`, `checkpoint.buildings` and so on.
- **`sky`:** wipes colour from the horizon up to the zenith. It also drives the interior window glow.

## Timeline schema
```jsonc
{
  "duration": 8, "fps": 30,
  "look": { "exposure": 1.05, "grain": 0.03, "vignette": 0.3, "bloom": 0.9, "sat": 1.25,
            "greyContrast": 1.0, "greyLift": 0.03, "greyTint": [1,1,1] },
  "sky": { "top": "#2a7fe0", "mid": "#7cc0ff", "horizon": "#ffe2b0" },
  "fogColor": "#d6dde4", "motionBlur": 0.6,
  "render": { "msaa": 4, "shadowMap": 2048 },

  "sets": [ { "t": 0, "id": "street", "params": { "seed": 7 }, "fog": [45,190], "sky": true },
            { "t": 40, "id": "classroom", "params": { "board": ["RULE 1:", "NO COLOURS"] } } ],

  "actors": [ {
      "id": "zash",                       // matching cast preset is used automatically
      "look": { "preset": "guard", "shirt": "#555" },  // optional: preset + overrides, or {"preset":"bg","seed":3}
      "pos": [x, z] | [x, y, z], "facing": 0,          // degrees; 0 faces +z (towards a default camera)
      "expr": "neutral", "pop": false, "idle": "normal|nervous|proud", "talkGesture": 0.7,
      "show": [t0, t1],
      "actions": [ { "type": "walk", "t0": 0, "t1": 2.8, "to": [-2, 0] }, ... ]
  } ],

  "props": [ { "id": "flower", "type": "flower", "params": { "color": "#ef1a2d" },
      "pos": [x,y,z], "rot": [deg,deg,deg], "scale": 1, "pop": false, "show": [t0,t1],
      "keys": [ { "t": 1, "pos": [..], "rot": [..], "scale": 0 }, { "t": 1.5, "scale": 1, "ease": "outBack" } ],
      "attach": [ { "t0": 0, "t1": 5, "actor": "zash", "hand": "R", "offset": [0,-0.1,0.1],
                    "upright": true, "yaw": 0, "tilt": 0 } ],   // upright:false + rot:[90,0,0] follows the hand rotation
      "spin": 0, "bob": 0, "focusY": 0 } ],

  "faces": [ { "actor": "leo", "t0": 2.9, "t1": 6.6, "expr": "shocked" } ],   // t1 optional = until overridden
  "talk":  [ { "actor": "leo", "t0": 3.3, "t1": 4.2, "rate": 7.5 },           // procedural mouth
             { "actor": "dad", "t0": 5, "t1": 7, "amp": [0.1, 0.8, ...], "ampFps": 30 } ], // or audio envelope

  "colourPop": [ { "target": "flower" | ["zash","street.house3"] | "street" | "set" | "sky",
                   "t0": 0.4, "t1": 1.0, "from": 0, "to": 1, "ease": "inOutSine" } ],
  "spread":    [ { "t0": 5.4, "t1": 7.9, "origin": "prop:flower", "from": 0, "to": 75, "feather": 5 } ],

  "shots": [ { "t0": 0, "t1": 2.8, "type": "follow", ..., "fov": 44, "shift": [0, 0.06],
               "shake": { "amp": 0.05, "freq": 0.7 } | true, "ease": "inOutSine", "roll": 0 } ],
  "shakes":  [ { "t0": 2.95, "t1": 3.4, "amp": 0.12, "freq": 6 } ],    // impact shake on top of any shot
  "flashes": [ { "t0": 4.0, "t1": 4.3, "amount": 0.8 } ]               // white flash
}
```

**References.** Any position or target field can take:
- `[x,y,z]`;
- `"zash"`, which resolves to the actor's head;
- `"zash.face"`, `"zash.eyes"`, `"zash.chest"`, `"zash.handR"`, `"zash.handL"` or `"zash.feet"`;
- `"prop:flower"`;
- `"spot:sofa"`, for named spots of the active set;
- `"camera"`;
- `{ "ref": "zash.face", "offset": [0,0.5,0], "local": false }`. With `"local": true` the offset is rotated into the actor's facing.

**Framing.** `shift: [sx, sy]` moves the image without changing perspective. A positive `sy` moves the subject up, which keeps the lower-middle third clear for captions.

### Actions (`actors[].actions[]`, each `{type, t0, t1, ...}`, optional `fade`)
| type | params |
|---|---|
| `walk` / `run` | `to: [x,z]` or `path: [[x,z],...]`, `face` (end facing in degrees). Speed comes from the duration; there are no foot slides because the gait phase follows the distance travelled. |
| `turn` | `to: deg` or `target: ref` |
| `place` | `t`, `pos`, `facing` (instant teleport, e.g. at a cut) |
| `lookAt` | `target: ref` (head plus torso plus eye gaze) |
| `point` | `target`, `hand: "R"\|"L"` |
| `wave` | `hand` |
| `hold` | `pose: low\|front\|chest\|show\|up\|offer`, `hand` (pair it with a prop `attach`) |
| `jump` | `height` (crouch, air, land) |
| `sit` | `seatY` (world seat height, e.g. home sofa 1.9, classroom bench 1.55), `stay: true` keeps sitting after t1 |
| `fall` | `dir: back\|forward`, `getUp: true`, `stay: true` |
| `flinch` | quick recoil with guard arms |
| `nod` / `shake` | head nod or shake |
| `gesture` | `style: explain, shrug, cheer, handsUp, crossArms, hips, facepalm, recoil, think, cover, beckon, stop` |

Talking (`talk`) automatically adds subtle head and hand gestures. Blinks are automatic and seeded per actor, and are suppressed for shocked, scared and laugh. Easing names for any `ease` field: `linear`, `inQuad`, `outQuad`, `inOutQuad`, `inCubic`, `outCubic`, `inOutCubic`, `inQuart`, `outQuart`, `inOutQuart`, `inOutQuint`, `inSine`, `outSine`, `inOutSine`, `outExpo`, `inOutExpo`, `outBack`, `inOutBack`, `outElastic`, `outBounce`, `step`.

### Expressions
`neutral, happy, sad, angry, shocked, scared, smirk, crying` (animated tears), `talking, determined, worried, laugh, sleepy, suspicious`. The mouth opens from `talk` events on top of any expression.

### Cast presets (`look.preset`)
| preset | look |
|---|---|
| `zash` | kid hero: mustard hoodie, denim pants, spiky black hair, blush |
| `leo` | kid friend: green striped tee, blue cap, khakis, freckles |
| `mom` | magenta kurta, yellow dupatta, bun, bindi, lashes |
| `dad` | stocky build, light shirt with collar, moustache, glasses, belt |
| `guard` | colour police: grey uniform, peaked cap with badge, shades, armband |
| `teacher` | adult in a kurta, long hair, glasses |
| `bg` | seeded random background person (`seed`) |

Look fields you can override: `build` (`kid`, `adult`, `stocky`), `scale`, `skin`, `shirt`, `pants`, `shoes`, `sole`, `hair`, `hairStyle` (`spiky`, `short`, `bun`, `long`, `ponytail`, `cap`, `guardcap`, `bald`), `cap`, `sleeves` (`short`, `long`), `hoodie`, `stripe`, `collar`, `kurta`, `dupatta`, `belt`, `badge`, `armband`, `blush`, `freckles`, `lashes`, `bindi`, `moustache`, `glasses`, `shades`, `eyeColor`, `lip`.

### Sets
| set | contents | spots |
|---|---|---|
| `street` | Indian neighbourhood: road with yellow dashes, black and yellow painted kerbs, pastel 1-3 storey houses with balconies, awnings, water tanks and shop signs, trees, electric poles with wires, an auto-rickshaw, a scooter, blocky clouds | `road`, `sidewalkL`, `sidewalkR`; sidewalks are y = 0.35 at \|x\| 6-10 |
| `home` | Indian living room: tiled floor, sofa, coffee table with rug, TV unit on the left wall, window with grill and curtains, door, clock, photo, calendar, ceiling fan, tubelight, plant | `sofa`, `sofaL`, `sofaR`, `door`, `window`, `tv`, `table`, `center` |
| `classroom` | blackboard (`params.board` text), teacher desk, 3x3 bench desks, windows, posters, fans, door | `board`, `teacher`, `door`, `desk1..desk9` |
| `checkpoint` | colour police zone: grey ministry blocks, guard booth with "COLOUR-FREE ZONE" banner, boom barrier, red siren poles, "COLOUR CONTROL" van with light bar, cones, "COLOURS BANNED" sign | `gate`, `booth`, `van` |
| `void` | neutral grey floor | none |

The home and classroom walls and ceiling cast no shadows, so the sun still acts as a soft key light. Keep the camera inside interiors; the front wall is open.

### Props (`type`, `params`)
`flower (color, center), balloon (color), crayonBox, crayon (color), paintCan (color), paintBrush (color), rainbow (radius, band), siren (height, color; rotating beam), van, barrier (length, open), cone, sign (text[], bg, fg, width, height), megaphone, ball, book, bucket, kite, autoRickshaw (color, top)`.

### Shot types (`shots[]`)
The active shot is the last one whose `t0 <= t`, so a new shot is a hard cut. Every move uses the shot's `ease`.

| type | params | use it for |
|---|---|---|
| `static` | `pos`, `target` | locked-off shot |
| `dolly` / `crane` | `from`, `to` (camera positions), `target` or `targetFrom`/`targetTo` | dolly in or out, crane up or down |
| `pan` / `tilt` | `pos`, `from`, `to` (targets) | pan or tilt from a fixed position |
| `pushIn` / `pullOut` | `actor`, `part`, `yaw`, `pitch` (degrees relative to the actor's front), `from`/`to` (distances), `fovFrom`/`fovTo`, `aim` (target offset) | push-in on a face; dolly-zoom via `fovFrom`/`fovTo` |
| `orbit` | `target`, `radius` (or `radiusFrom`/`radiusTo`), `height` (or `heightFrom`/`heightTo`), `from`/`to` (degrees), optional `actor` (angles become relative to that actor's facing) | orbit |
| `whip` | `pos` (optional `posTo`), `from`, `to` (targets); default ease is `inOutQuart` | whip pan; the composite adds directional motion blur from the camera's angular speed |
| `overShoulder` | `actor`, `look`, `side`, `dist`, `offset`, `height` | over-the-shoulder |
| `follow` | `actor`, `offset`, `look`, `local` | tracking shot |
| `keys` | `keys: [{t, pos, target, fov, roll, ease}]` | free keyframed move |

Any shot can add `shake` for a handheld look.

## Episode additions (colors_banned)

**Run it.**
```
python3 timelines/colors_banned.gen.py      # writes timelines/colors_banned.json
node render.js timelines/colors_banned.json --workers 4 --out out/colors_banned_video.mp4
```
The generator reads `../ep_colors/schedule.json` and `../ep_colors/talk.json`. Shot cuts sit on the line `t0`/`t1`, and the mouths are driven by the talk amplitudes.

**New timeline keys**
| key | fields |
|---|---|
| `fx[]` | Additive glow layer, depth-tested and kept out of the desaturation. Three types:<br>`zap`: `from`, `to`, `color`, `core`, `width`, `intensity`, `flicker`<br>`cone`: `from`, `to`, `angle`, `lengthMul`<br>`glow`: `at`, `size`, `grow`, `pulse`, `mode`<br>Every type also takes `t0`, `t1`, `fadeIn`, `fadeOut`. |
| `bursts[]` | Instanced particle bursts: `t0`, `origin`, `count`, `speed`, `speedVar`, `dir`, `spread`, `colors` (array or `"rainbow"`), `size`, `life`, `gravity`, `drag`, `floor`, `stagger`, `radius`, `emissive`, `shape` (`"shard"`), `pop` |
| `lights[]` | `spot` (`from`, `to`, `angle`, `penumbra`) or `point` (`pos`). Also: `intensity`, `keys: [{t, i}]`, `flicker`, `color`, `distance`, `show` |
| `tints[]` | Colour grade over a time window: `t0`, `t1`, `color`, `amount`, `pulse`, `fadeIn`, `fadeOut` (used for the red alarm and the warm lamp) |
| `flashes[]` | Adds a `color` field |
| `warp` | Piecewise `[[outT, sceneT], ...]` time remap for speed ramps |
| `noSpread` | On actors or props, or top level: ignore world colour spreads (keeps Zash grey) |
| `popAlways` | On props or set params: always in colour |

`sets[]` entries can override `light`, `skyColors`, `look`, `fog` and `fogColor`.

**New pieces**
- **Sets:**
  - `bedroom`: night room with a window, a bed you can see under, a desk and a wardrobe.
  - `towerHall`: grey tower interior with about 3,700 instanced colour jars, a catwalk, an alcove and a lever spot. `params.shatterT` hides the jars.
- **Props:** `drone` (red eye, scanner beam, `aimAt`, `beamShow`), `tower`, `muralWall`, `splat`, `photo`, `lever`, `flashlight`, `lamp`, `dustyBox`, `crayonStub`, `alarmLight`, `drawnFlower` (`grow`), `empty` (an aim target).
- **Looks:**
  - `mayor`: tall build, suit, tie, top hat, thin moustache.
  - `scarfman`
  - `kid`
- **Expressions:** `grin`, `blank`, `wonder`, `teary`, `sadsmile`.
- **Actions:** `crouch` (`depth`) and `tremble` (`amount`).
- **Gestures:** `lookHands`, `fists`, `armsBehind`.
- **Hold pose:** `show`.
