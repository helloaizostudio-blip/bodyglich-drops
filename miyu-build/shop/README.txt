MIYU - Original Anime VTuber Model (VRM) - Setup Guide
======================================================

Thank you for picking up Miyu!

WHAT'S INSIDE
  Miyu.vrm          the model (VRM 0.x)
  Miyu-chibi.vrm    chibi version (Plus pack only)
  studio\           stream background + overlay in Miyu's colours (Plus pack only)
  LICENSE.txt       what you may and may not do with her

WHICH APPS WORK
  Miyu is a VRM 0.x model. She works in VSeeFace, Warudo, VNyan, VMagicMirror, 3tene
  and other VRM apps.
  Note: VTube Studio does NOT load VRM models (it uses Live2D), so use one of the apps above.

WHICH APP SHOULD I PICK?
  - Face only (head, eyes, blinks, mouth) with a normal webcam  -> VSeeFace (lightest).
  - Face AND hands/arms with a normal webcam                    -> Warudo or VNyan.
    VSeeFace only moves the hands if you own a Leap Motion sensor.

QUICK START - VSeeFace (free, Windows, vseeface.icu)
  1. Download VSeeFace from vseeface.icu and unzip it to a folder.
  2. Run VSeeFace.exe.
  3. Click "Add avatar" and choose Miyu.vrm, then click her in the list.
  4. Camera: pick your webcam. Camera settings: 640x480 30fps is plenty.
  5. Microphone: pick your mic (this drives lip-sync).
  6. Click Start. Miyu follows your head, blinks and moves her mouth.
  7. Mouse wheel = zoom, right-drag = rotate, middle-drag = move the camera.

  If she looks choppy: Settings > General settings > set Anti-aliasing to 2x and
  untick "Improve anti-aliasing (SMAA)". Older laptops go from ~10 to ~35 FPS.
  If her mouth barely moves: raise "Lip sync audio overdrive gain" in General settings
  and speak at a normal volume close to the mic.
  Chibi version: VSeeFace's camera starts close, so scroll the mouse wheel to zoom out.

QUICK START - Warudo (free on Steam) - face + hand tracking
  1. Install Warudo from Steam and open it.
  2. Go to Characters, click Import and choose Miyu.vrm.
  3. Use the "Webcam tracking" onboarding, and turn on hand tracking (MediaPipe).
  4. Add Warudo to OBS with a Game Capture or the built-in virtual camera / Spout output.

STREAM STUDIO (Plus pack) - OBS Studio
  1. In OBS, add an "Image" source with studio\background.png (bottom layer).
  2. Add a "Game Capture" source: Mode "Capture specific window", pick VSeeFace,
     and tick "Allow transparency".
  3. In VSeeFace: Settings > General settings > tick "Transparent background"
     (or the green-screen option, then add a Chroma Key filter in OBS).
  4. Add another "Image" source with studio\overlay.png on top (LIVE tag, name plate,
     chat panel). Drop your chat widget into the chat panel area.
  5. Canvas size: 1920x1080.

TIPS
  - Good, even lighting on your face (light in front of you, not behind) makes
    tracking much smoother.
  - Sit about an arm's length from the webcam, face it straight on.

Please read LICENSE.txt before using Miyu. Enjoy your streams!
Model: Miyu by Zash
