# Aiko Studio — 3D anime VTuber app

React + TypeScript + Vite + Three.js + `@pixiv/three-vrm`. Loads a VRM avatar and brings it to life with
breathing, blinking, eye saccades, head motion, 8 blended expressions, audio-driven lip-sync, optional webcam
face tracking, a stream overlay and a WebSocket control bridge.

```bash
npm install
npm run dev        # http://localhost:5173
npm run bridge     # optional: WebSocket/HTTP control bridge on :8787
npm run build      # typecheck + production build into dist/
```

## The avatar: you need a VRM file

**Default avatar:** `public/models/aiko.vrm` is VRoid's *AvatarSample_A* and loads automatically on first run.
It is not CC0: it is free to use under VRoid's sample-model conditions
(https://vroid.pixiv.help/hc/en-us/articles/4402394424089), so read them before streaming commercially.
Uploading another model, or pressing *Use placeholder*, replaces it and is remembered.

If that file is missing the app shows a clearly labelled **procedural
placeholder** (stylised bust, canvas-drawn anime eyes, tapered hair strands, headphones). It exists only so you
can test the animation, expression and lip-sync pipeline. It is not a finished premium avatar.

To get the character you described (adult anime woman, long brown hair, blue eyes):

1. Make one in **VRoid Studio** (free, Windows/macOS) and choose *Export → VRM* (VRM 0.x or 1.0 both work).
   Or commission one, or download one whose licence allows streaming from VRoid Hub / BOOTH.
2. Drag the `.vrm` onto the stage, or use **Model → Upload**. It's cached in IndexedDB for reloads.
3. To auto-load it (needed for OBS), copy it to `public/models/me.vrm` and open `/?model=/models/me.vrm`.

The **Try three-vrm sample** button fetches pixiv's public sample model at runtime (it isn't bundled). Check
its licence (shown in Model info) before you stream with it.

What you get from a VRM: MToon toon shading, spring-bone hair and clothing physics, humanoid bones (natural
A-pose, breathing, head and neck motion), preset expressions and eye look-at. Expressions the model doesn't
define are skipped and listed under *Model info → Missing*.

## Features

| Area | What it does |
|---|---|
| Idle | Breathing, random blinks (with occasional double blinks), noise-based head and torso drift, eye micro-saccades |
| Expressions | Neutral, Happy, Excited, Surprised, Confused, Sad, Angry, Laughing. Smooth cross-fades, intensity, head pose and procedural motion. Keys 1–8. A model's custom clip with the same name (e.g. `excited`) is used if present |
| Voice | Mic input (never played back or uploaded), audio-file playback, analyser-based loudness and formant visemes (`aa ih ou ee oh`), voice activity detection with hysteresis, talking head nods |
| TTS | Browser speechSynthesis. Lip-sync here is **approximate**, because browsers don't expose TTS audio |
| Tracking | Optional MediaPipe Face Landmarker: head rotation, blinks, mouth and smile. Runs locally |
| Camera | Face / bust / waist / full framing, orbit, pan and zoom, FOV, model rotation |
| Graphics | Low / medium / high (pixel ratio, soft shadows), 30 / 60 / unlimited FPS cap, PNG snapshot |
| Stream | Fullscreen stream mode (S / Esc), pop-out window synced over BroadcastChannel, transparent / green / studio backgrounds, LIVE badge and timer, demo viewer and sub counters, mic status, title, chat lines |

## Appearance

*Model → Appearance* recolours the loaded VRM: hair, eyes, skin tint, top, bottoms and shoes, plus optional
headphones and hair buns that follow her head. Colours are repainted onto the model's own textures
(`src/vrm/recolor.ts`), so shading and patterns are kept; parts are found by VRoid's material names. Aiko starts
with the *Blue idol* preset (pale blue hair, blue eyes, white outfit, headphones, buns); *Original* restores the
model's own colours. Shapes (hairstyle, face, outfit, body) and the rendering style come from the VRM file and
can't be changed here.

More in the same panel: a choker, a metallic sheen for clothes, the *Silver suit* and *Streetwear* presets, and a
*Room* background (Camera → Background; `public/backgrounds/room.jpg`, an AI-generated room with no people).

**Wardrobe** (*Model → Wardrobe*): real outfit changes, not just colours. The cardigan, shorts and shoes are
separate pieces that can be taken off, and tight garments are painted onto her body by position
(`src/vrm/wardrobe.ts`): tank top, crop top, long sleeve, halter bodysuit; fitted shorts, leggings, thigh-highs,
bare legs. This works because a VRoid body mesh is complete under its clothes. Loose garments (hoodies, skirts,
cargo trousers) need their own meshes and can't be generated this way.

**Skirts and dresses:** the Wardrobe also has mini, pleated and long skirts. These are real meshes generated to
fit her measured waist and hips and hung from the hip bone (`buildSkirt` in `src/vrm/accessories.ts`); pair one with
a painted top in the same colour for a dress (see the *Sundress* and *Party dress* presets).

**Hoodie:** *Wear hoodie* grows a loose garment from her own body mesh (`buildHoodieShell` in
`src/vrm/wardrobe.ts`): the covered skin is copied, pushed out, draped and bound to the same skeleton, so it bends
with her. It hides the cardigan while on. Painted garments, the skirt and the hoodie each have
their own colour picker, and painted garments get a darker hem line so pale colours still read against skin.

**Realistic rendering (experimental):** swaps the toon materials for physically-based ones with a studio light
rig and room reflections (`setRealistic` in `VRMAvatar`). Same textures and shapes, so she becomes a smooth 3D
figure rather than a lifelike person.

**Body & face sliders** (*Model → Body & face*): height, head size, shoulder and hip width, chest, leg length,
limb thickness, eye size and spacing, cheeks, chin length, face width, and *Soft shading* (smooths the toon
shadows and removes outlines). Body sliders scale bones; face sliders drive the same vertex-shader reshaping the
chibi form uses, so everything combines.

**Tell her what to do** (*Motion*, top card): plain words such as "wave and say hi, then turn chibi and blow a
kiss" are matched to her gestures, expressions, camera moves and forms (`src/animation/describe.ts`). It is a
keyword matcher, not an AI.

**Chibi form:** *Motion → Transform* (or the *Chibi form* switch, `engine.transform()`, or `[chibi]` / `[tall]` /
`[transform]` in a script) morphs her into a small, big-headed body and back, with larger eyes, puffier cheeks and a shorter chin
(reshaped in the face's vertex shader). It scales bones rather than swapping models, so every gesture keeps working and it applies to any humanoid VRM.

## Motion, gestures and scripted reels

**Gestures** (*Motion → Gestures*): wave, flying kiss, peace, thumbs up, point, thinking, giggle, shy, cheer, clap,
shrug, hands on hips, dance, nod, shake head, bow, cute tilt. They are defined by *where the hands go*
(`src/animation/gestures.ts`), and the arms are solved live with two-bone IK in `VRMAvatar`, so they work on any
humanoid VRM rather than only the bundled one. Add a gesture by adding an entry to that file.

**Body life:** idle motion shifts weight through the hips, counter-rotates the torso and swings the arms, not just
the head. Hair and clothing spring bones get a light breeze and a push whenever the view swings round her.

**Scripts** (*Motion → Script*, or `engine.perform(...)`): write what she says and put stage directions in
brackets. Each fires when the speech reaches it.

```
[upper][wave] Hi everyone! [bust][happy] Thank you for watching, I love you all! [kiss] Mwah!
```

| Tag | Does |
|---|---|
| a gesture name (`[wave]`, `[kiss]`, `[peace]`, `[think]`…) | plays that gesture; aliases such as `[flying kiss]`, `[hello]`, `[yay]` work too |
| `[happy]` `[sad]` `[angry]` `[surprised]` `[excited]` `[confused]` `[laughing]` `[neutral]` | changes expression |
| `[face]` `[bust]` `[upper]` `[full]` | moves the camera |
| `[pause 0.6]` | waits |
| `[kiss@3.2]` | pins any tag to an exact second |

Over the bridge: `{"type":"gesture","name":"wave"}` and `{"type":"perform","script":"[wave] Hi!","seconds":2.5}`
(`seconds` = length of audio you are already playing; omit it to use the browser voice).

**Rendering a reel from a script** (smooth and in sync on any machine, because frames are stepped with a fixed clock):

```bash
npm run dev                      # terminal 1
node scripts/render-reel.mjs \
  --script "[wave] Hi everyone! [kiss] Mwah!" --audio voice.mp3 --out reel.mp4
```

Her mouth follows the loudness of `voice.mp3`. Needs `playwright` (with Chromium) and `ffmpeg` installed; neither is
a dependency of the app. Options are listed at the top of the script. Tag timing is spread across the speech by
position in the text, so pin a tag with `@seconds` when it must land on an exact word.

## OBS

- **Browser source:** `http://localhost:5173/?mode=stream&transparent=1&model=/models/me.vrm`, 1920×1080.
  OBS has its own browser storage, so use `&model=`. Mic lip-sync inside OBS needs OBS launched with
  `--use-fake-ui-for-media-stream`. Otherwise drive speech through the bridge.
- **Window capture:** use *Stream → Pop-out window*, set the green background and add a Chroma Key filter. Start
  the mic inside the pop-out.

## Live bridge and AI voice (`server/bridge.mjs`)

The browser never holds API keys. Your server does, and it pushes JSON to the avatar over WebSocket:

```bash
curl -X POST localhost:8787/command -d '{"type":"expression","name":"happy"}'
curl -X POST localhost:8787/command -d '{"type":"speak","text":"Hello chat!"}'        # browser TTS
curl -X POST localhost:8787/command -d '{"type":"speak","url":"https://…/line.mp3"}'  # real audio → accurate lip-sync
curl -X POST localhost:8787/command -d '{"type":"stats","viewers":42,"subscribers":1300}'
curl -X POST localhost:8787/command -d '{"type":"chat","user":"mika","text":"hi!"}'
```

Other messages: `{"type":"speak","audio":"<base64 wav/mp3>"}`, `stop`, `title`, `camera`.

To add an AI assistant, implement `generateReply()` in the bridge: call your LLM and TTS provider with keys
from environment variables, then broadcast `expression` and `speak` (base64 audio). Set `BRIDGE_TOKEN` to require
`Authorization: Bearer …` on the HTTP API, and `BRIDGE_ORIGINS` to restrict WebSocket origins.

**Twitch / YouTube aren't connected.** The counters are demo values. Real numbers and chat need your own
credentials, used server-side in the bridge. For Twitch that means a registered app (Client ID + secret), an OAuth
user token with the right scopes, and EventSub / Helix for viewers, followers and subs, or IRC/EventSub for chat.
Forward the results as `stats` / `chat` messages.

## Face tracking assets

The MediaPipe WASM runtime is copied into `public/mediapipe/wasm` automatically (`predev` / `prebuild`). The
`face_landmarker.task` model (~3.7 MB) downloads from Google's CDN on first use. For offline use, put it in
`public/mediapipe/`.

## Project structure

```
src/
  character/    AvatarEngine (frame loop), Stage, CameraRig, PlaceholderAvatar, FaceCanvas, hairGeometry
  vrm/          loadVRM, VRMAvatar (AvatarRig adapter), modelLibrary (upload/URL/cache)
  animation/    IdleAnimator, BlinkController, TalkAnimator
  expressions/  presets, ExpressionController (blending + fallbacks)
  audio/        AudioEngine (Web Audio graph), LipSync, BrowserTTS, VoiceProvider contract
  tracking/     FaceTracker (MediaPipe)
  livestream/   LiveClient (WebSocket), bridge message handling, WindowSync
  components/   UI (top bar, viewport, overlay, panels)
  hooks/ state/ utils/ styles/
server/bridge.mjs   reference WebSocket + HTTP relay
```

Performance: one rAF loop outside React. UI subscribes to store slices (`useSyncExternalStore`) that change only
on transitions, and meters write to the DOM directly. Skinned meshes are optimised with
`removeUnnecessaryVertices` / `combineSkeletons`.
