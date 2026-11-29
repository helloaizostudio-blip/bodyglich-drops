# The "director" explainer reel: playbook

Distilled from two reference reels by the same creator (49s and 23s, both 16:9 at 30fps, both about an AI skill that directs motion graphics). Use this when asked for "that kind of video": a fast, captioned, tool-or-idea explainer that moves between little worlds. It is a structure and a move set. Write new words, build new scenes.

## What both references share

| | Reference A (49s) | Reference B (23s) |
|---|---|---|
| Hook, 0 to 3s | "What If..." over a sky, then a desk by the sea | "Imagine..." over a forest, then a desk in it |
| Words | float around the monitor in 3D, last word in red script | same, last word "THIS" in red brush |
| Dive | pushes into the monitor | pushes into the dock, a cursor clicks an app |
| Middle | corkboard of comments, stamp, "slop" example, five crew cards, a skill file | code wall, a prompt pill, a voxel island building itself |
| Turn | "Same AI, different director" | pulls back out through nested screens |
| End | inverts to cream: a split bar, "that's YOUR IDEA" | inverts to white: phone mockup, three bullets, a typed comment, "It's yours." |
| Ask | implicit (watermark handle throughout) | comment a keyword to get the file |

## Structure, in beats

1. **Hook (0 to 3s).** A calm real-world plate (photo or generated still), slow push-in, and a two-word tease ("What if...", "Imagine..."). Then the promise, one word at a time, placed around the subject in depth, the last word in the accent colour and a different typeface.
2. **Dive (3 to 6s).** Go *into* something: a screen, an app icon, a prompt bar. A cursor or a keystroke makes it feel operated.
3. **Tension (optional, 6 to 15s).** Show the wrong way in its own ugly style, then stamp a verdict on it.
4. **Mechanism (the middle third).** The answer as a sequence of small, labelled set pieces, 1 to 1.3s each: `01 / SCRIPT`, `02 / STORYBOARD`... Each is a tiny animation that demonstrates itself (a curve that eases, a waveform that pulses).
5. **Collapse.** The pieces merge into one object: a file, a card, a cartridge.
6. **Proof or scale.** A wall of thumbnails, a counter, a build happening live.
7. **Inversion.** Cut or whip to a light background for the final 5 to 7s. The change of ground says "new chapter" without a word.
8. **Ask.** One big line, one small line, held at least a second. A typed comment or keyword makes the action concrete.

Length: 20 to 50 seconds. A new visual event every 1 to 2.5 seconds, and never more than about 3.5s on one composition without something entering.

## Style spec

- **Grounds:** warm near-black with a soft spotlight from the top (`#120A08` under `#5A3520`), or cool near-black for code scenes (`#120D12`). End on cream (`#EDE3D2`) or white.
- **Colour:** cream ink, one coral red (`#E9544B`) for the word that matters, teal (`#2DB7B2`) as the only second accent. Amber appears once, as a third bar colour.
- **Type:** three voices, each with one job. Heavy condensed caps (Anton) for verdicts and end lines, 25 to 30% of frame height. A clean grotesk (Inter) at semibold for running captions. Monospace, coral, tracked out, for labels and file names. The punch word sits in a filled coral box, or switches to a brush or script face.
- **Paper and objects:** cream cards with a folded corner, storyboard panels with ink outlines, clapperboards, cartridges. Soft long shadows, no outlines on dark.
- **Texture:** film grain, vignette, slight handheld drift on every held shot.
- **UI as scenery:** dock, prompt pill, timeline, chat field, phone with a comment sheet and keyboard. Simplified, but with real proportions.
- **Watermark:** handle plus platform icon, moving to a new corner each scene so it never sits on the subject.

## Move set, with what to call

| Move | When | Kit |
|---|---|---|
| Whip-pan with motion blur | between set pieces; the default transition | `whip()` + `mountBlur()` |
| Push in / pull out through a screen | hook, and the turn | `zoomTo(rect, p)` |
| Typed text with caret | prompts, comments, search | `typeOn()` |
| Stamp slam (scale 2.6 to 1 in 0.2s, rotated, camera shake after) | the verdict | `tween` + `noise` shake |
| Word-by-word caption, punch word boxed | every spoken line | `split`, `spring`, a `scaleX` box |
| Staggered card pop | grids, boards, lists | `stagger` + `spring` |
| Self-demonstrating widget | curve draws, waveform pulses, bar fills | `stroke-dashoffset`, `getPointAtLength`, `count` |
| Many become one | the collapse | `lerp` rect to rect with `inOutExpo` |
| Voxel build | "it makes worlds" | `drawVoxels` + `buildOrder` + `island` |
| Code wall drift | under any "made in code" scene | `mountCode()` |
| Thumbnail wall with slow zoom | proof, scale | grid of seeded tiles |
| Ground inversion | into the ending | whip into a cream scene |
| Beat pulse on the last object | so the hold is not dead | `pulse(t, bpm)` |

`examples/prompt-to-world/` shows typed prompt, voxel build and pull-out together. `template/` shows text reveals and shape morphs. `motion/crew-film/` in this repo is a full 21.6s film in this playbook with whip camera, stamp, set pieces, collapse, inversion and sound.

## Sound

Voiceover leads in both references and the captions land on its words. Under it: a mid-tempo bed (roughly 75 to 120 BPM), a whoosh cresting on every whip, a low hit on stamps and big type, small pops or ticks on staggered arrivals, keyboard clicks under typing, a riser into the inversion. Without a voiceover, put cuts on beats and let the captions carry the line.

## What code cannot give you

The references open on photographic plates (forest, sea, desk) and cut to rendered 3D rooms and a voxel character. Those are generated or rendered footage. Options, in order of cost: build the scene as flat or isometric graphics (free); have the user supply a photo or clip and composite type over it in the page (free); generate a plate with an image or video model (credits, ask first). Say which one you used.

## Do not copy

No reuse of a reference's script lines, handle, characters, footage, UI screenshots of real people, or audio. Match pacing, palette logic, type roles and the move set.
