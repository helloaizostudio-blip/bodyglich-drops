# Blockheads Blender rig v2

Quality upgrade over `blender-test/` (box characters, no faces, flat light).

- `bh2.py`: jointed block characters (elbows, knees, neck, spine), anime faces with
  eight expressions, blink, gaze, walk and run cycles, squash-and-stretch, snappy
  pose-to-pose keys, camera push-ins and shakes with depth of field, dressed
  living-room set with window light. Cast so far: `zash`, `mom` (official looks).
- `clip.py`: 9.6 s test clip, five shots (`s1`..`s5`).
- `post.py`: frames to 1080x1920 with captions, code-made SFX and the music track.

Run: `pip install bpy numpy`, then `./render_all.sh`, then
`python3 post.py out music.mp3 test.mp4`.

Speed on 4 CPU cores: about 18 s a frame at 720x1280, 8 samples plus denoise.
